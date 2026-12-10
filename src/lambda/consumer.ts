import crypto from 'node:crypto'
import type { SQSBatchResponse, SQSEvent } from 'aws-lambda'
import { processAudioGenerateJob } from '@/controller/audio-generate-job'
import { processPrayerPublishJob } from '@/controller/prayer-publish-job'
import { processPaymentSyncJob } from '@/controller/payment-sync-job'
import { processVoiceRegisterJob } from '@/controller/voice-register-job'
import { processMailSendJob } from '@/controller/mail-send-job'
import { processNotificationSendJob } from '@/controller/notification-send-job'
import { processGeneralPrayerAudioJob } from '@/controller/general-prayer-audio-job'
import { processDonationReminderSendJob } from '@/controller/donation-reminder-send-job'
import { processGeneralPrayerSendJob } from '@/controller/general-prayer-send-job'
import { processPrivacyDeleteJob } from '@/controller/privacy-delete-job'
import { REQUEUE_OR_FAIL_JOB } from '@/providers/outbox-job'
import { logger } from '@/utils/logger'

/*
 * Consumer Lambda (SQS trigger).
 *
 * Entry point, like the poll loops in workers/: it maps a message to the job
 * controller that owns that kind. Every processXJob re-reads the outbox row and
 * requires state RUNNING, so SQS's at-least-once delivery is safe: a duplicate
 * returns 'skipped' and is NOT a failure.
 *
 * Only real infrastructure failures are reported as batch item failures, so SQS
 * retries (and eventually the DLQ) see genuine problems, not business outcomes —
 * business retry/backoff already lives in the outbox row (attempts/available_at).
 * A processor that throws is recovered in that row too (`REQUEUE_OR_FAIL_JOB`:
 * PENDING + 30 s backoff, FAILED after 3 attempts), so the SQS message is dropped
 * instead of waiting 900 s for the visibility timeout to expire.
 *
 * Never call process.exit here: it truncates logs and can drop the partial batch
 * response.
 */

export type JobOutcome = 'succeeded' | 'failed' | 'requeued' | 'skipped'

/**
 * The code a failure carries, in the same shape the job controllers use:
 * a GeneralError's `error_code`, else the driver's `code`, else a generic code.
 */
const errorCodeOf = (error: unknown): string => {
  if (error && typeof error === 'object' && 'error_code' in error) {
    const code = (error as { error_code?: unknown }).error_code
    if (typeof code === 'string' && code) return code
  }
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code
    if (typeof code === 'string' && code) return code
  }
  return 'CONSUMER_ERROR'
}

const errorMessageOf = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).slice(0, 300)

/** kind -> processor. Adding a worker kind adds one line here. */
export const HANDLERS: Record<string, (jobId: string, requestId: string) => Promise<JobOutcome>> = {
  'audio.generate': processAudioGenerateJob,
  'prayer.publish': processPrayerPublishJob,
  'payment.sync': processPaymentSyncJob,
  'voice.register': processVoiceRegisterJob,
  'mail.send': processMailSendJob,
  'notification.send': processNotificationSendJob,
  'general_prayer.audio': processGeneralPrayerAudioJob,
  'general_prayer.send': processGeneralPrayerSendJob,
  'donation_reminder.send': processDonationReminderSendJob,
  'privacy.delete': processPrivacyDeleteJob,
}

export const handler = async (event: SQSEvent): Promise<SQSBatchResponse> => {
  const batchItemFailures: { itemIdentifier: string }[] = []

  for (const record of event.Records) {
    let kind = 'unknown'
    let jobId = ''

    try {
      const body = JSON.parse(record.body) as { kind?: string; jobId?: string }
      kind = body.kind ?? 'unknown'
      jobId = body.jobId ?? ''

      const process = HANDLERS[kind]
      if (!process || !jobId) {
        logger.error('job_message_invalid', { job_kind: kind, message_id: record.messageId })
        batchItemFailures.push({ itemIdentifier: record.messageId })
        continue
      }

      const outcome = await process(jobId, crypto.randomUUID())
      logger.info('job_processed', { job_kind: kind, job_id: jobId, outcome })
    } catch (error) {
      const errorCode = errorCodeOf(error)
      /*
       * The old line carried the code only, so a failed job could not be
       * diagnosed from CloudWatch (10 Dec 2026: two paid-donation jobs failed and
       * nothing in the group said why). Name, message and driver code are safe to
       * log — no payload, no secret.
       */
      logger.error('job_processing_failed', {
        job_kind: kind,
        job_id: jobId,
        error_code: 'CONSUMER_ERROR',
        error_name: error instanceof Error ? error.name : typeof error,
        error_message: errorMessageOf(error),
        job_error_code: errorCode,
      })

      /*
       * A body we could not parse, or a message without a job id, cannot be
       * recovered in the outbox: report it so SQS retries and the DLQ keeps it.
       */
      if (!jobId) {
        batchItemFailures.push({ itemIdentifier: record.messageId })
        continue
      }

      /*
       * Put the job back ourselves: the SQS visibility timeout is 900 s, which is
       * 15 minutes of a paid gift showing no amount. A throw here means the
       * database is unreachable, and only then is the message reported so SQS
       * redelivers it.
       */
      try {
        const recovered = await REQUEUE_OR_FAIL_JOB({ jobId, errorCode })
        logger.info('job_failure_recovered', {
          job_kind: kind,
          job_id: jobId,
          job_error_code: errorCode,
          outcome: recovered,
        })
      } catch {
        batchItemFailures.push({ itemIdentifier: record.messageId })
      }
    }
  }

  return { batchItemFailures }
}
