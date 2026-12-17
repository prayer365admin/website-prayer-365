import { Prisma } from '@prisma/client'
import { db } from '@/utils/db-connection'

/*
 * Outbox job adapter (PR-07). Minimal claim/mark surface reused by every
 * worker (audio.generate now; prayer.publish, voice.register later). The
 * controller decides business rules; this file only moves job rows.
 *
 * Claiming: rows become claimable when PENDING and available_at passed, or
 * when RUNNING past lease_until (crashed worker recovery — without the
 * lease-expiry branch a claimed-then-crashed row stays RUNNING forever and
 * its resource hangs in the in-flight state). A conditional updateMany is the
 * claim: losing the race (count 0) skips the row.
 */

export interface ClaimedJob {
  id: string
  attempts: number
  resource_id: string | null
  payload: unknown
}

export const CLAIM_PENDING_JOBS = async ({
  kind,
  limit = 5,
  now = new Date(),
  leaseSeconds = 300,
}: {
  kind: string
  limit?: number
  now?: Date
  leaseSeconds?: number
}): Promise<ClaimedJob[]> => {
  const rows = await db.outboxJob.findMany({
    where: {
      kind,
      available_at: { lte: now },
      OR: [{ state: 'PENDING' }, { state: 'RUNNING', lease_until: { lt: now } }],
    },
    orderBy: { available_at: 'asc' },
    take: limit,
  })
  const claimed: ClaimedJob[] = []
  for (const row of rows) {
    const lease = await db.outboxJob.updateMany({
      where: { id: row.id, state: row.state },
      data: {
        state: 'RUNNING',
        attempts: { increment: 1 },
        lease_until: new Date(now.getTime() + leaseSeconds * 1000),
      },
    })
    if (lease.count === 1) {
      claimed.push({
        id: row.id,
        attempts: row.attempts + 1,
        resource_id: row.resource_id,
        payload: row.payload,
      })
    }
  }
  return claimed
}

export const GET_JOB = ({ jobId }: { jobId: string }) =>
  db.outboxJob.findUnique({ where: { id: jobId } })

export type OutboxTerminalState = 'SUCCEEDED' | 'FAILED' | 'PENDING'

/** Attempts a job may consume before it is parked as FAILED. */
export const MAX_JOB_ATTEMPTS = 3

/**
 * Backoff for the next attempt. `attempts` is already incremented by the claim,
 * so the first failure waits 30 s, the second 60 s.
 */
export const requeueBackoffMs = (attempts: number) => 30_000 * 2 ** Math.max(attempts - 1, 0)

/**
 * Terminal/requeue transition. Success clears a stale error code from earlier
 * attempts. `payload` is only written by a resumable fan-out (general prayer
 * send), which advances its cursor when it hands the rest to the next attempt.
 */
export const MARK_JOB_STATE = ({
  jobId,
  state,
  errorCode,
  availableAt,
  payload,
}: {
  jobId: string
  state: OutboxTerminalState
  errorCode?: string
  availableAt?: Date
  payload?: Prisma.InputJsonValue
}) =>
  db.outboxJob.update({
    where: { id: jobId },
    data: {
      state,
      ...(errorCode ? { last_error_code: errorCode } : {}),
      ...(state === 'PENDING' && availableAt ? { available_at: availableAt } : {}),
      ...(payload === undefined ? {} : { payload }),
      // Never called with RUNNING (claiming sets the lease via updateMany):
      // terminal + requeue states own no lease.
      lease_until: null,
      ...(state === 'SUCCEEDED' && !errorCode ? { last_error_code: null } : {}),
    },
  })

/**
 * Recovery for a job whose processor threw: the consumer calls this so the retry
 * is 30 s away instead of waiting for the 900 s SQS visibility timeout (a paid
 * donation sat blank for 15 min on 2026-12-10 for exactly this reason).
 *
 * Returns the transition it made. `skipped` means the row was not ours to touch —
 * already terminal, or another attempt re-claimed it — and the caller must NOT
 * loop on it. A throw here means the database is unreachable, so the caller keeps
 * the SQS message for redelivery.
 */
export const REQUEUE_OR_FAIL_JOB = async ({
  jobId,
  errorCode,
}: {
  jobId: string
  errorCode: string
}): Promise<'requeued' | 'failed' | 'skipped'> => {
  const job = await GET_JOB({ jobId })
  if (!job || job.state !== 'RUNNING') return 'skipped'

  if (job.attempts >= MAX_JOB_ATTEMPTS) {
    await MARK_JOB_STATE({ jobId, state: 'FAILED', errorCode })
    return 'failed'
  }

  await MARK_JOB_STATE({
    jobId,
    state: 'PENDING',
    errorCode,
    availableAt: new Date(Date.now() + requeueBackoffMs(job.attempts)),
  })
  return 'requeued'
}
