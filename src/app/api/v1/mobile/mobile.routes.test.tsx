// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/utils/required-auth', () => ({ default: vi.fn() }))
vi.mock('@/controller/mobile', () => ({
  checkIn: vi.fn(),
  getCheckInToday: vi.fn(),
  getHome: vi.fn(),
  getMe: vi.fn(),
  getPublicChurch: vi.fn(),
  getPublishedPrayer: vi.fn(),
  listPublicChurches: vi.fn(),
  listPublicChurchPins: vi.fn(),
  patchMe: vi.fn(),
  recordAnalyticsEvents: vi.fn(),
  setFollow: vi.fn(),
  submitRequest: vi.fn(),
}))
vi.mock('@/controller/mobile-avatar', () => ({ createMobileAvatar: vi.fn() }))
vi.mock('@/controller/general-prayer', () => ({
  getMobileGeneralPrayer: vi.fn(),
  getMobileGeneralPrayerBySlug: vi.fn(),
}))

import requiredAuth from '@/utils/required-auth'
import {
  checkIn,
  getCheckInToday,
  getHome,
  getMe,
  getPublicChurch,
  listPublicChurchPins,
  patchMe,
  recordAnalyticsEvents,
  setFollow,
  submitRequest,
} from '@/controller/mobile'
import { createMobileAvatar } from '@/controller/mobile-avatar'
import { getMobileGeneralPrayer, getMobileGeneralPrayerBySlug } from '@/controller/general-prayer'
import { GeneralError } from '@/utils/general-error'
import { GET as GET_CHURCHES } from './churches/route'
import { GET as GET_PINS } from './churches/pins/route'
import { GET as GET_CHURCH_PROFILE } from './churches/[churchId]/route'
import { GET as GET_ME, PATCH as PATCH_ME } from './me/route'
import { POST as POST_AVATAR } from './me/avatar/route'
import { PUT as PUT_FOLLOW } from './me/follows/[churchId]/route'
import { POST as POST_REQUEST } from './churches/[churchId]/requests/route'
import { POST as POST_CHECKIN } from './churches/[churchId]/check-ins/route'
import { GET as GET_CHECKIN_TODAY } from './churches/[churchId]/check-ins/today/route'
import { POST as POST_ANALYTICS } from './analytics-events/route'
import { GET as GET_HOME } from './home/route'
import { GET as GET_GP_TODAY } from './general-prayers/today/route'
import { GET as GET_GP_SLUG } from './general-prayers/[slug]/route'

const authUser = (userId: string) => () => ({ session: { user: { user_id: userId } } })

const churchParams = { params: Promise.resolve({ churchId: 'c1' }) }

const UNAUTH = new GeneralError({
  code: 401,
  error: 'Not Authenticated!',
  error_code: 'UNAUTHORIZED',
  details: 'Please login and try again!',
})

beforeEach(() => vi.clearAllMocks())

describe('discovery & live gating', () => {
  it('GET /mobile/churches requires authentication (401)', async () => {
    vi.mocked(requiredAuth).mockRejectedValue(UNAUTH)
    const res = (await GET_CHURCHES(new NextRequest('http://x/churches')))!
    expect(res.status).toBe(401)
  })

  it('cross-user is structurally blocked: me uses ONLY the session user', async () => {
    // A forged caller identity (user "attacker") cannot steer the subject.
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(getMe).mockResolvedValue({ id: 'u1' } as never)
    const res = (await GET_ME(new NextRequest('http://x/me')))!
    expect(res.status).toBe(200)
    expect(getMe).toHaveBeenCalledWith({ userId: 'u1' })
    expect(getMe).not.toHaveBeenCalledWith({ userId: 'attacker' })
  })

  it('PATCH /me sets the main church (single-row via controller)', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(patchMe).mockResolvedValue({
      id: 'u1',
      email: 'a@b.c',
      name: 'A',
      locale: null,
      profilePicture: null,
      mainChurchId: 'c2',
    } as never)
    const req = new NextRequest('http://x/me', {
      method: 'PATCH',
      body: JSON.stringify({ mainChurchId: '00000000-0000-4000-8000-000000000002' }),
    })
    const res = (await PATCH_ME(req))!
    expect(res.status).toBe(200)
    expect(patchMe).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u1',
        data: { mainChurchId: '00000000-0000-4000-8000-000000000002' },
      }),
    )
  })

  it('PATCH /me passes a nullable profilePicture through to the controller', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(patchMe).mockResolvedValue({
      id: 'u1',
      email: 'a@b.c',
      name: 'A',
      locale: null,
      profilePicture: 'https://cdn.example.com/a.png',
      mainChurchId: null,
    } as never)
    const req = new NextRequest('http://x/me', {
      method: 'PATCH',
      body: JSON.stringify({ profilePicture: 'https://cdn.example.com/a.png' }),
    })
    const res = (await PATCH_ME(req))!
    expect(res.status).toBe(200)
    expect(patchMe).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u1',
        data: { profilePicture: 'https://cdn.example.com/a.png' },
      }),
    )
  })

  it('PATCH /me rejects a non-URL profilePicture as 422 (never reaches the controller)', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    const req = new NextRequest('http://x/me', {
      method: 'PATCH',
      body: JSON.stringify({ profilePicture: 'not-a-url' }),
    })
    const res = (await PATCH_ME(req))!
    expect(res.status).toBe(422)
    expect(patchMe).not.toHaveBeenCalled()
  })

  it('PUT /me/follows/:churchId follows via the session user', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(setFollow).mockResolvedValue({ churchId: 'c1', isFollowed: true } as never)
    const res = (await PUT_FOLLOW(new NextRequest('http://x/follows/c1'), churchParams as never))!
    expect(res.status).toBe(200)
    expect(setFollow).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u1', churchId: 'c1', isFollowed: true }),
    )
  })

  it('PUT /me/follows/:churchId hides a non-approved church as 404', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(setFollow).mockRejectedValue(
      new GeneralError({
        code: 404,
        error: 'NOT_FOUND',
        error_code: 'RESOURCE_NOT_FOUND',
        details: 'Church not found or not available.',
      }),
    )
    const res = (await PUT_FOLLOW(new NextRequest('http://x/follows/c-sus'), {
      params: Promise.resolve({ churchId: 'c-sus' }),
    } as never))!
    expect(res.status).toBe(404)
  })
})

describe('GET /mobile/churches/pins', () => {
  const pins = [{ id: 'c1', name: 'Grace', city: 'Tallinn', latitude: 59.4, longitude: 24.7 }]

  it('requires authentication (401) and never reaches the controller', async () => {
    vi.mocked(requiredAuth).mockRejectedValue(UNAUTH)
    const res = (await GET_PINS(new NextRequest('http://x/churches/pins')))!
    expect(res.status).toBe(401)
    expect(listPublicChurchPins).not.toHaveBeenCalled()
  })

  it('passes the parsed filters (no paging) and answers with cache headers + ETag', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(listPublicChurchPins).mockResolvedValue({
      result: pins,
      total: 1,
      truncated: false,
    } as never)
    const res = (await GET_PINS(
      new NextRequest(
        'http://x/churches/pins?language=et&latitude=59.4&longitude=24.7&radius_km=10',
      ),
    ))!
    expect(res.status).toBe(200)
    expect(listPublicChurchPins).toHaveBeenCalledWith({
      query: { language: 'et', latitude: 59.4, longitude: 24.7, radius_km: 10 },
    })
    const body = await res.json()
    expect(body).toMatchObject({ success: true, result: pins, total: 1, truncated: false })
    expect(res.headers.get('Cache-Control')).toBe('private, max-age=300, stale-while-revalidate=60')
    expect(res.headers.get('ETag')).toMatch(/^W\/"/)
  })

  it('answers 304 with no body when If-None-Match matches', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(listPublicChurchPins).mockResolvedValue({
      result: pins,
      total: 1,
      truncated: false,
    } as never)
    const first = (await GET_PINS(new NextRequest('http://x/churches/pins')))!
    const etag = first.headers.get('ETag')!
    const res = (await GET_PINS(
      new NextRequest('http://x/churches/pins', { headers: { 'if-none-match': etag } }),
    ))!
    expect(res.status).toBe(304)
    expect(await res.text()).toBe('')
  })

  it('rejects an invalid latitude as 422', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    const res = (await GET_PINS(new NextRequest('http://x/churches/pins?latitude=91')))!
    expect(res.status).toBe(422)
    expect(listPublicChurchPins).not.toHaveBeenCalled()
  })
})

describe('avatar — user-scoped signed upload, image-only', () => {
  it('signs the upload for the SESSION user (subject-only)', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(createMobileAvatar).mockResolvedValue({
      uploadUrl: 'https://s3/upload',
      fields: { key: 'k' },
      objectKey: 'user-avatars/u1/x.png',
      expiresIn: 900,
    } as never)
    const req = new NextRequest('http://x/me/avatar', {
      method: 'POST',
      body: JSON.stringify({ mimeType: 'image/png', byteSize: 2048 }),
    })
    const res = (await POST_AVATAR(req))!
    expect(res.status).toBe(200)
    expect(createMobileAvatar).toHaveBeenCalledWith({
      userId: 'u1',
      input: { mimeType: 'image/png', byteSize: 2048 },
    })
  })

  it('rejects a non-image MIME as 422 (never reaches the controller)', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    const req = new NextRequest('http://x/me/avatar', {
      method: 'POST',
      body: JSON.stringify({ mimeType: 'application/pdf', byteSize: 10 }),
    })
    const res = (await POST_AVATAR(req))!
    expect(res.status).toBe(422)
    expect(createMobileAvatar).not.toHaveBeenCalled()
  })

  it('rejects an oversize image as 422', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    const req = new NextRequest('http://x/me/avatar', {
      method: 'POST',
      body: JSON.stringify({ mimeType: 'image/png', byteSize: 9 * 1024 * 1024 }),
    })
    const res = (await POST_AVATAR(req))!
    expect(res.status).toBe(422)
    expect(createMobileAvatar).not.toHaveBeenCalled()
  })

  it('ignores a forged userId in the body (strict schema)', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    const req = new NextRequest('http://x/me/avatar', {
      method: 'POST',
      body: JSON.stringify({ mimeType: 'image/png', byteSize: 10, userId: 'attacker' }),
    })
    const res = (await POST_AVATAR(req))!
    expect(res.status).toBe(422)
    expect(createMobileAvatar).not.toHaveBeenCalled()
  })

  it('requires authentication (401)', async () => {
    vi.mocked(requiredAuth).mockRejectedValue(UNAUTH)
    const req = new NextRequest('http://x/me/avatar', {
      method: 'POST',
      body: JSON.stringify({ mimeType: 'image/png', byteSize: 10 }),
    })
    const res = (await POST_AVATAR(req))!
    expect(res.status).toBe(401)
  })
})

describe('requests — subject requirement + idempotent ack', () => {
  it('rejects a non-allowlisted request kind as 422', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    const req = new NextRequest('http://x/requests', {
      method: 'POST',
      body: JSON.stringify({ kind: 'sneaky', message: 'hi', contactMethod: 'in_app' }),
    })
    const res = (await POST_REQUEST(req, churchParams as never))!
    expect(res.status).toBe(422)
    expect(submitRequest).not.toHaveBeenCalled()
  })

  it('acknowledges a valid request and passes the Idempotency-Key through', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(submitRequest).mockResolvedValue({
      id: 'req-1',
      kind: 'pastoral',
      createdAt: '2026-01-01T00:00:00Z',
    } as never)
    const req = new NextRequest('http://x/requests', {
      method: 'POST',
      headers: { 'idempotency-key': 'k1' },
      body: JSON.stringify({ kind: 'pastoral', message: 'hi', contactMethod: 'in_app' }),
    })
    const res = (await POST_REQUEST(req, churchParams as never))!
    expect(res.status).toBe(200)
    expect(submitRequest).toHaveBeenCalledWith(expect.objectContaining({ idempotencyKey: 'k1' }))
  })
})

describe('check-ins', () => {
  it('records a check-in for the session user', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(checkIn).mockResolvedValue({
      id: 'ck-1',
      churchId: 'c1',
      occurredAt: '2026-01-01T00:00:00Z',
      localDate: '2026-01-01',
    } as never)
    const req = new NextRequest('http://x/check-ins', { method: 'POST', body: JSON.stringify({}) })
    const res = (await POST_CHECKIN(req, churchParams as never))!
    expect(res.status).toBe(200)
    expect(checkIn).toHaveBeenCalledWith(expect.objectContaining({ churchId: 'c1', userId: 'u1' }))
  })
})

describe('check-ins today (status)', () => {
  it('requires authentication (401)', async () => {
    vi.mocked(requiredAuth).mockRejectedValue(UNAUTH)
    const res = (await GET_CHECKIN_TODAY(
      new NextRequest('http://x/check-ins/today'),
      churchParams as never,
    ))!
    expect(res.status).toBe(401)
    expect(getCheckInToday).not.toHaveBeenCalled()
  })

  it('answers for the SESSION user only, and is never cached', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(getCheckInToday).mockResolvedValue({
      checkedIn: true,
      localDate: '2026-01-01',
      occurredAt: '2026-01-01T08:00:00.000Z',
    })
    const res = (await GET_CHECKIN_TODAY(
      new NextRequest('http://x/check-ins/today?userId=attacker'),
      churchParams as never,
    ))!
    expect(res.status).toBe(200)
    expect(getCheckInToday).toHaveBeenCalledWith({ userId: 'u1', churchId: 'c1' })
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const body = await res.json()
    expect(body.result).toEqual({
      checkedIn: true,
      localDate: '2026-01-01',
      occurredAt: '2026-01-01T08:00:00.000Z',
    })
  })
})

describe('analytics — allowlist enforced at the route boundary', () => {
  it('rejects a non-allowlisted event type with 422 (never reaches the controller)', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    const req = new NextRequest('http://x/analytics-events', {
      method: 'POST',
      body: JSON.stringify({
        events: [{ eventType: 'steal-data', occurredAt: '2026-01-01T00:00:00Z' }],
      }),
    })
    const res = (await POST_ANALYTICS(req))!
    expect(res.status).toBe(422)
    expect(recordAnalyticsEvents).not.toHaveBeenCalled()
  })

  it('accepts an allowlisted batch', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(recordAnalyticsEvents).mockResolvedValue({ accepted: 1 } as never)
    const req = new NextRequest('http://x/analytics-events', {
      method: 'POST',
      body: JSON.stringify({
        events: [{ eventType: 'app_open', occurredAt: '2026-01-01T00:00:00Z' }],
      }),
    })
    const res = (await POST_ANALYTICS(req))!
    expect(res.status).toBe(200)
    expect(recordAnalyticsEvents).toHaveBeenCalled()
  })
})

describe('home — MB-10 typed projection', () => {
  it('GET /mobile/home requires authentication (401)', async () => {
    vi.mocked(requiredAuth).mockRejectedValue(UNAUTH)
    const res = (await GET_HOME(new NextRequest('http://x/home')))!
    expect(res.status).toBe(401)
  })

  it('returns mainChurch/followedChurches + the three typed arrays', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(getHome).mockResolvedValue({
      mainChurch: { id: 'c1' },
      followedChurches: [{ id: 'c2' }],
      latestPrayers: [],
      latestEvents: [],
      latestAnnouncements: [],
      featuredPrayer: { type: 'general', prayer: { slug: 'paivapalve-2' } },
    } as never)

    const res = (await GET_HOME(new NextRequest('http://x/home')))!
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.result.mainChurch.id).toBe('c1')
    expect(body.result.followedChurches).toHaveLength(1)
    expect(body.result.latestPrayers).toEqual([])
    expect(body.result.latestEvents).toEqual([])
    expect(body.result.latestAnnouncements).toEqual([])
    expect(body.result.featuredPrayer.type).toBe('general')
    expect(body.result).not.toHaveProperty('main')
    expect(getHome).toHaveBeenCalledWith({ userId: 'u1' })
  })
})

describe('church profile — identifier passthrough (the app sends a UUID, links send a slug)', () => {
  it('GET /mobile/churches/:churchId requires authentication (401)', async () => {
    vi.mocked(requiredAuth).mockRejectedValue(UNAUTH)
    const res = (await GET_CHURCH_PROFILE(new NextRequest('http://x/churches/c1'), churchParams))!
    expect(res.status).toBe(401)
  })

  it('passes the route segment through as the church id — never rewritten or slugified', async () => {
    const uuid = '01a0f73b-7860-75cc-a58d-febcab0ac0f7'
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(getPublicChurch).mockResolvedValue({ id: uuid, name: 'Tallinn Demo Church' } as never)

    const res = (await GET_CHURCH_PROFILE(new NextRequest(`http://x/churches/${uuid}`), {
      params: Promise.resolve({ churchId: uuid }),
    }))!
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.result.id).toBe(uuid)
    expect(getPublicChurch).toHaveBeenCalledWith({ churchId: uuid, query: { page: 1, limit: 25 } })
  })

  it('answers 404 when the church is not resolvable (the pre-fix behaviour for every UUID)', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(getPublicChurch).mockRejectedValue(
      new GeneralError({
        code: 404,
        error: 'NOT_FOUND',
        error_code: 'RESOURCE_NOT_FOUND',
        details: 'Church not found or not available.',
      }),
    )

    const res = (await GET_CHURCH_PROFILE(new NextRequest('http://x/churches/missing'), {
      params: Promise.resolve({ churchId: 'missing' }),
    }))!

    expect(res.status).toBe(404)
  })
})

describe('general prayers — platform 365-day daily prayer (MB-19)', () => {
  const gpPayload = {
    date: '2026-11-13',
    sequence: 2,
    slug: 'paivapalve-2',
    title: 'Päevapalve',
    introduction: 'Sissejuhatus',
    verse: 'Issand on minu karjane',
    verseReference: 'Psalm 23',
    liturgicalNote: null,
    body: '<p>Palve tekst</p>',
    references: null,
    languageCode: 'et',
    audioUrl: null,
    durationSeconds: null,
    nextResetAt: '2026-11-14T05:00:00.000Z',
  }

  it('GET /mobile/general-prayers/today is readable without a session (guest home leads with it)', async () => {
    // Guests have no token; the daily prayer is platform content (client note, 13 Nov 2026).
    vi.mocked(requiredAuth).mockRejectedValue(UNAUTH)
    vi.mocked(getMobileGeneralPrayer).mockResolvedValue(gpPayload as never)
    const res = (await GET_GP_TODAY(new NextRequest('http://x/general-prayers/today')))!
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.result.slug).toBe('paivapalve-2')
    expect(requiredAuth).not.toHaveBeenCalled()
  })

  it('GET /mobile/general-prayers/today returns the full typed payload + no-store', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(getMobileGeneralPrayer).mockResolvedValue(gpPayload as never)
    const res = (await GET_GP_TODAY(new NextRequest('http://x/general-prayers/today')))!
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toContain('no-store')
    expect(Object.keys(body.result).sort()).toEqual(
      [
        'audioUrl',
        'body',
        'date',
        'durationSeconds',
        'introduction',
        'languageCode',
        'liturgicalNote',
        'nextResetAt',
        'references',
        'sequence',
        'slug',
        'title',
        'verse',
        'verseReference',
      ].sort(),
    )
    expect(getMobileGeneralPrayer).toHaveBeenCalledWith({
      dateISO: expect.any(String),
      // No `?lang=`: older app builds keep getting the Estonian row.
      languageCode: 'et',
    })
  })

  it('GET /mobile/general-prayers/today passes the requested language', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(getMobileGeneralPrayer).mockResolvedValue(gpPayload as never)
    const res = (await GET_GP_TODAY(new NextRequest('http://x/general-prayers/today?lang=fi')))!
    expect(res.status).toBe(200)
    expect(getMobileGeneralPrayer).toHaveBeenCalledWith({
      dateISO: expect.any(String),
      languageCode: 'fi',
    })
  })

  it('GET /mobile/general-prayers/today answers 404 when there is no active content', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(getMobileGeneralPrayer).mockResolvedValue(null as never)
    const res = (await GET_GP_TODAY(new NextRequest('http://x/general-prayers/today')))!
    expect(res.status).toBe(404)
  })

  it('GET /mobile/general-prayers/:slug is readable without a session (email/push deep link)', async () => {
    vi.mocked(requiredAuth).mockRejectedValue(UNAUTH)
    vi.mocked(getMobileGeneralPrayerBySlug).mockResolvedValue(gpPayload as never)
    const res = (await GET_GP_SLUG(new NextRequest('http://x/general-prayers/paivapalve-2'), {
      params: Promise.resolve({ slug: 'paivapalve-2' }),
    } as never))!
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.result.slug).toBe('paivapalve-2')
    expect(requiredAuth).not.toHaveBeenCalled()
  })

  it('GET /mobile/general-prayers/:slug passes the segment through and returns the payload', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(getMobileGeneralPrayerBySlug).mockResolvedValue(gpPayload as never)
    const res = (await GET_GP_SLUG(new NextRequest('http://x/general-prayers/paivapalve-2'), {
      params: Promise.resolve({ slug: 'paivapalve-2' }),
    } as never))!
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toContain('no-store')
    expect(body.result.slug).toBe('paivapalve-2')
    expect(body.result.nextResetAt).toBe('2026-11-14T05:00:00.000Z')
    expect(getMobileGeneralPrayerBySlug).toHaveBeenCalledWith({
      slug: 'paivapalve-2',
      languageCode: 'et',
    })
  })

  it('GET /mobile/general-prayers/:slug answers 404 for an unknown/inactive slug', async () => {
    vi.mocked(requiredAuth).mockResolvedValue(authUser('u1')() as never)
    vi.mocked(getMobileGeneralPrayerBySlug).mockResolvedValue(null as never)
    const res = (await GET_GP_SLUG(new NextRequest('http://x/general-prayers/missing'), {
      params: Promise.resolve({ slug: 'missing' }),
    } as never))!
    expect(res.status).toBe(404)
  })
})
