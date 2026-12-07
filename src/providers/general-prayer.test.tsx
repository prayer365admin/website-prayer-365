import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  outboxJob: { updateMany: vi.fn(), createMany: vi.fn() },
}))

vi.mock('@/utils/db-connection', () => ({ db }))

import { ENQUEUE_GENERAL_PRAYER_AUDIO_JOB } from './general-prayer'

const dedupeKey = 'general_prayer.audio:gp-1:3'

describe('ENQUEUE_GENERAL_PRAYER_AUDIO_JOB', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('resets a FAILED job for the same version instead of being absorbed by the dedupe key', async () => {
    db.outboxJob.updateMany.mockResolvedValue({ count: 1 })

    const result = await ENQUEUE_GENERAL_PRAYER_AUDIO_JOB({ generalPrayerId: 'gp-1', version: 3 })

    expect(result).toEqual({ count: 1 })
    expect(db.outboxJob.updateMany).toHaveBeenCalledWith({
      where: { dedupe_key: dedupeKey, state: 'FAILED' },
      data: {
        state: 'PENDING',
        attempts: 0,
        available_at: expect.any(Date),
        lease_until: null,
        last_error_code: null,
      },
    })
    expect(db.outboxJob.createMany).not.toHaveBeenCalled()
  })

  it('creates the job when no failed row exists for the version', async () => {
    db.outboxJob.updateMany.mockResolvedValue({ count: 0 })
    db.outboxJob.createMany.mockResolvedValue({ count: 1 })

    const result = await ENQUEUE_GENERAL_PRAYER_AUDIO_JOB({ generalPrayerId: 'gp-1', version: 3 })

    expect(result).toEqual({ count: 1 })
    expect(db.outboxJob.createMany).toHaveBeenCalledWith({
      data: [
        {
          kind: 'general_prayer.audio',
          dedupe_key: dedupeKey,
          resource_id: 'gp-1',
          payload: { version: 3 },
          available_at: expect.any(Date),
        },
      ],
      skipDuplicates: true,
    })
  })
})
