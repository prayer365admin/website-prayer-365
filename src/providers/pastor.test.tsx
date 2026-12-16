// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  GET_ASSIGNABLE_PASTOR_IMAGE,
  GET_CHURCH_PASTORS,
  UPDATE_PASTOR,
  UPSERT_CHURCH_PASTOR,
} from './pastor'

const { db } = vi.hoisted(() => {
  return {
    db: {
      churchPastor: { findMany: vi.fn() },
      mediaAsset: { findFirst: vi.fn() },
    },
  }
})

vi.mock('@/utils/db-connection', () => ({ db }))

const tx = {
  pastor: {
    updateMany: vi.fn(),
    findUnique: vi.fn(),
  },
  churchPastor: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
  },
  voiceProfile: {
    findFirst: vi.fn(),
  },
}

describe('Pastor Provider', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('GET_CHURCH_PASTORS', () => {
    it('maps voiceReady: true and activeVoiceProfileId when fully ready', async () => {
      db.churchPastor.findMany.mockResolvedValueOnce([
        {
          pastor_id: 'p1',
          pastoral_role: 'Lead',
          image_asset_id: null,
          active_voice_profile_id: 'vo1',
          pastor: { name: 'Bob', introduction: null },
          active_voice_profile: {
            review_state: 'APPROVED',
            registration_state: 'READY',
            consent: null,
          },
        },
      ])

      const res = await GET_CHURCH_PASTORS({ churchIds: new Set(['c1']) })
      expect(res).toHaveLength(1)
      expect(res[0].voiceReady).toBe(true)
      expect(res[0].activeVoiceProfileId).toBe('vo1')

      expect(db.churchPastor.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            active_voice_profile: {
              select: {
                review_state: true,
                registration_state: true,
                consent: { select: { revoked_at: true } },
              },
            },
          }),
        }),
      )
    })

    it('maps voiceReady: false when registration is PENDING', async () => {
      db.churchPastor.findMany.mockResolvedValueOnce([
        {
          pastor_id: 'p1',
          pastoral_role: 'Lead',
          image_asset_id: null,
          active_voice_profile_id: 'vo1',
          pastor: { name: 'Bob', introduction: null },
          active_voice_profile: {
            review_state: 'APPROVED',
            registration_state: 'PENDING',
            consent: null,
          },
        },
      ])

      const res = await GET_CHURCH_PASTORS({ churchIds: new Set(['c1']) })
      expect(res[0].voiceReady).toBe(false)
    })

    it('maps voiceReady: false when consent is revoked', async () => {
      db.churchPastor.findMany.mockResolvedValueOnce([
        {
          pastor_id: 'p1',
          pastoral_role: 'Lead',
          image_asset_id: null,
          active_voice_profile_id: 'vo1',
          pastor: { name: 'Bob', introduction: null },
          active_voice_profile: {
            review_state: 'APPROVED',
            registration_state: 'READY',
            consent: { revoked_at: new Date() },
          },
        },
      ])

      const res = await GET_CHURCH_PASTORS({ churchIds: new Set(['c1']) })
      expect(res[0].voiceReady).toBe(false)
    })

    it('returns empty array when churchIds is empty, skips fetch', async () => {
      const res = await GET_CHURCH_PASTORS({ churchIds: new Set() })
      expect(res).toEqual([])
      expect(db.churchPastor.findMany).not.toHaveBeenCalled()
    })
  })

  it('rejects a stale central profile update', async () => {
    tx.pastor.updateMany.mockResolvedValueOnce({ count: 0 })

    await expect(
      UPDATE_PASTOR(
        { pastorId: 'p1', expectedVersion: 2, payload: { name: 'Updated' } },
        tx as never,
      ),
    ).rejects.toMatchObject({ code: 409, error_code: 'STALE_VERSION' })
    expect(tx.pastor.findUnique).not.toHaveBeenCalled()
  })

  it('atomically increments and returns the central profile version', async () => {
    tx.pastor.updateMany.mockResolvedValueOnce({ count: 1 })
    tx.pastor.findUnique.mockResolvedValueOnce({
      id: 'p1',
      version: 3,
      user_id: null,
      name: 'Updated',
      introduction: null,
      user: null,
      churchPastors: [],
    })

    const result = await UPDATE_PASTOR(
      { pastorId: 'p1', expectedVersion: 2, payload: { name: 'Updated' } },
      tx as never,
    )

    expect(tx.pastor.updateMany).toHaveBeenCalledWith({
      where: { id: 'p1', deleted_at: null, version: 2 },
      data: { name: 'Updated', version: { increment: 1 } },
    })
    expect(result.version).toBe(3)
  })
})

describe('UPSERT_CHURCH_PASTOR', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps the active voice when a save omits it', async () => {
    tx.churchPastor.findUnique.mockResolvedValueOnce({ church_id: 'c1' })
    tx.churchPastor.upsert.mockResolvedValueOnce({})

    await UPSERT_CHURCH_PASTOR({ churchId: 'c1', pastorId: 'p1' }, tx as never)

    const args = tx.churchPastor.upsert.mock.calls[0][0]
    expect(args.update).toEqual({})
  })

  it('auto-picks the newest ready voice for a new assignment row', async () => {
    tx.churchPastor.findUnique.mockResolvedValueOnce(null)
    tx.voiceProfile.findFirst.mockResolvedValueOnce({ id: 'vo2' })
    tx.churchPastor.upsert.mockResolvedValueOnce({})

    await UPSERT_CHURCH_PASTOR({ churchId: 'c1', pastorId: 'p1' }, tx as never)

    expect(tx.voiceProfile.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          church_id: 'c1',
          pastor_id: 'p1',
          review_state: 'APPROVED',
          registration_state: 'READY',
        }),
      }),
    )
    expect(tx.churchPastor.upsert.mock.calls[0][0].create.active_voice_profile_id).toBe('vo2')
  })

  it('keeps the link when an update does not send a voice id', async () => {
    tx.churchPastor.findUnique.mockResolvedValueOnce({ church_id: 'c1' })
    tx.churchPastor.upsert.mockResolvedValueOnce({})

    await UPSERT_CHURCH_PASTOR(
      { churchId: 'c1', pastorId: 'p1', pastoralRole: 'Lead' },
      tx as never,
    )

    const args = tx.churchPastor.upsert.mock.calls[0][0]
    expect(args.update).toEqual({ pastoral_role: 'Lead' })
  })
})

describe('GET_ASSIGNABLE_PASTOR_IMAGE', () => {
  it('accepts a General (church-less) ready image', async () => {
    db.mediaAsset.findFirst.mockResolvedValue({ id: 'a1' } as never)

    await GET_ASSIGNABLE_PASTOR_IMAGE({ churchId: 'c1', assetId: 'a1' })

    expect(db.mediaAsset.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([{ church_id: null }]),
        }),
      }),
    )
  })
})
