// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const calls = vi.hoisted(() => ({
  active: vi.fn(),
  positions: vi.fn(),
  bySequence: vi.fn(),
  getMe: vi.fn(),
}))

vi.mock('@/utils/required-auth', () => ({ default: vi.fn() }))
vi.mock('@/controller/mobile', () => ({ getMe: calls.getMe }))
vi.mock('@/providers/general-prayer', () => ({
  LIST_ACTIVE_GENERAL_PRAYERS: calls.active,
  LIST_ACTIVE_CYCLE_POSITIONS: calls.positions,
  COUNT_ACTIVE_CYCLE_POSITIONS: calls.count,
  LIST_GENERAL_PRAYERS_AT_SEQUENCE: calls.bySequence,
}))
vi.mock('@/providers/church', () => ({ GET_AVAILABLE_LANGUAGE_CODES: vi.fn() }))
vi.mock('@/utils/db-connection', () => ({ db: {} }))

import requiredAuth from '@/utils/required-auth'
import { GeneralError } from '@/utils/general-error'
import { GET } from './route'

const row = (sequence: number, languageCode = 'et') => ({
  slug: `paivapalve-${sequence}`,
  sequence,
  title: `Prayer ${sequence}`,
  introduction: '<p>Esimene</p><p>Teine</p>',
  body: '<p>Armas <em>Jumal</em></p><p>Aamen</p>',
  verse: null,
  verse_reference: null,
  liturgical_note: null,
  references: null,
  language_code: `${languageCode}   `,
  audio_status: 'QUEUED',
  audio_asset: null,
})

const rows = Array.from({ length: 12 }, (_, i) => row(i + 1))

const get = async (query = '') => {
  const res = (await GET(new NextRequest(`http://x/me/general-prayers${query}`)))!
  return { status: res.status, body: await res.json() }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(requiredAuth).mockResolvedValue({ session: { user: { user_id: 'u1' } } } as never)
  calls.active.mockResolvedValue(rows)
  calls.positions.mockResolvedValue(rows.map((r) => r.sequence))
  calls.count.mockResolvedValue(rows.length)
  calls.bySequence.mockResolvedValue([rows[0]])
  calls.getMe.mockResolvedValue({ locale: 'et   ' })
})

describe('GET /mobile/me/general-prayers', () => {
  it('answers 401 without a session', async () => {
    vi.mocked(requiredAuth).mockRejectedValue(
      new GeneralError({ code: 401, error: 'x', error_code: 'UNAUTHORIZED', details: 'x' }),
    )
    expect((await get('?lang=et')).status).toBe(401)
  })

  it('returns the first 10 in the saved language, with today and plain text', async () => {
    const { result } = (await get()).body
    expect(result).toMatchObject({ language: 'et', total: 12, cycleLength: 12, page: 1, limit: 10 })
    expect(result.items).toHaveLength(10)
    expect(result.items[0]).toMatchObject({ excerpt: 'Armas Jumal Aamen', minutes: 1 })
    expect(result.today.bodyText).toBe('Armas Jumal\nAamen')
    expect(result.today.introductionText).toBe('Esimene\nTeine')
    expect(result.today).toMatchObject({ position: 1, cycleLength: 12 })
    expect(calls.getMe).toHaveBeenCalledWith({ userId: 'u1' })
  })

  it('serves the next page and keeps today on it', async () => {
    const { result } = (await get('?lang=et&page=2')).body
    expect(result.items.map((item: { sequence: number }) => item.sequence)).toEqual([11, 12])
    expect(result.today).not.toBeNull()
  })

  it('is empty past the last page', async () => {
    expect((await get('?lang=et&page=3')).body.result.items).toEqual([])
  })

  it('shows nothing in a language without prayers, never a fallback', async () => {
    const { result } = (await get('?lang=en')).body
    expect(result).toMatchObject({ total: 0, today: null, items: [], cycleLength: 12 })
  })

  it('rejects a page below 1', async () => {
    expect((await get('?page=0')).status).toBe(422)
  })
})
