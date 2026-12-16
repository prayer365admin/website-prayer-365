import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest'
import {
  MobilePublicChurchSchema,
  MobilePublishedAudioSchema,
  MobilePublishedPrayerSchema,
} from '@/models/mobile'

const db = vi.hoisted(() => ({
  $transaction: vi.fn(),
  church: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn() },
  user: { findUnique: vi.fn(), update: vi.fn() },
  userChurch: { findMany: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn(), upsert: vi.fn() },
  prayer: { count: vi.fn(), findMany: vi.fn(), findFirst: vi.fn() },
  prayerVersion: { findMany: vi.fn(), findFirst: vi.fn() },
  event: { count: vi.fn(), findMany: vi.fn() },
  announcement: { count: vi.fn(), findMany: vi.fn() },
  checkIn: { createMany: vi.fn(), findFirst: vi.fn() },
  mediaAsset: { findFirst: vi.fn(), findMany: vi.fn() },
  analyticsEvent: { createMany: vi.fn() },
  request: { count: vi.fn(), findFirst: vi.fn() },
  auditLog: { create: vi.fn() },
}))

vi.mock('@/utils/db-connection', () => ({ db }))

// Bucket is public-read for now (SPEC §10.4.1 / D13): covers come from S3_PUBLIC_URL.
const s3 = vi.hoisted(() => ({ S3_PUBLIC_URL: vi.fn() }))
vi.mock('@/providers/s3', () => ({ S3_PUBLIC_URL: s3.S3_PUBLIC_URL }))

import {
  churchLocalDate,
  CREATE_CHECKIN,
  GET_CHECK_IN_TODAY,
  UPDATE_ME_PROFILE,
  GET_HOME,
  GET_PUBLIC_CHURCH,
  GET_PUBLISHED_PRAYER,
  LIST_MY_CHURCHES,
  LIST_PUBLIC_CHURCHES,
  LIST_PUBLIC_CHURCH_PINS,
  LIST_PUBLIC_ANNOUNCEMENTS,
  LIST_PUBLIC_EVENTS,
  LIST_PUBLISHED_PRAYERS,
  COUNT_RECENT_USER_REQUESTS,
  CREATE_USER_REQUEST,
  GET_USER_REQUEST_ACK,
  GET_NOTIFICATION_RECIPIENTS,
} from './mobile'
import { NOT_TEST_EMAIL } from '@/utils/mail-audience'

beforeEach(() => {
  vi.clearAllMocks()
  s3.S3_PUBLIC_URL.mockImplementation(({ key }: { key: string }) => `https://cdn.test/${key}`)
  db.mediaAsset.findFirst.mockResolvedValue(null)
  db.mediaAsset.findMany.mockResolvedValue([])
})

describe('churchLocalDate (D7 local-day foundation)', () => {
  it('returns a UTC calendar date for a UTC church', () => {
    expect(churchLocalDate(new Date('2026-01-02T23:30:00.000Z'), 'UTC')).toBe('2026-01-02')
  })

  it('returns a different local date for a non-UTC timezone', () => {
    // 2026-01-02T23:30Z in Asia/Makassar (+08) is 2026-01-03
    expect(churchLocalDate(new Date('2026-01-02T23:30:00.000Z'), 'Asia/Makassar')).toBe(
      '2026-01-03',
    )
  })

  it('falls back to UTC on an invalid timezone', () => {
    expect(churchLocalDate(new Date('2026-01-02T10:00:00.000Z'), 'Not/AZone')).toBe('2026-01-02')
  })
})

describe('CREATE_CHECKIN — D7 dedupe (one user/church/local-day)', () => {
  it('builds a deterministic dedupe_key and reuses an existing row on duplicate', async () => {
    db.church.findFirst.mockResolvedValue({ id: 'c1', timezone: 'UTC' })
    db.checkIn.createMany.mockResolvedValue({ count: 0 })
    db.checkIn.findFirst.mockResolvedValue({
      id: 'existing-ck',
      church_id: 'c1',
      user_id: 'u1',
      occurred_at: new Date('2026-01-01T00:00:00Z'),
      local_date: new Date('2026-01-01'),
    })
    vi.setSystemTime(new Date('2026-01-01T12:00:00.000Z'))

    const res = await CREATE_CHECKIN({ churchId: 'c1', userId: 'u1', requestId: 'r' })

    // Dedupe key is user/church/local-date; duplicate returns the existing row => idempotent
    expect(db.checkIn.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skipDuplicates: true,
        data: expect.objectContaining({ dedupe_key: 'u1:c1:2026-01-01' }),
      }),
    )
    expect(res.id).toBe('existing-ck')
    expect(res.localDate).toBe('2026-01-01')
    // A same-day repeat creates nothing: no second "created" audit entry, and the answer is the ORIGINAL check-in.
    expect(db.auditLog.create).not.toHaveBeenCalled()
    expect(res.occurredAt).toBe('2026-01-01T00:00:00.000Z')
    vi.useRealTimers()
  })

  it('a first check-in writes ONE audit entry; the same-day repeat writes none (no duplicate record of any kind)', async () => {
    db.auditLog.create.mockClear()
    db.church.findFirst.mockResolvedValue({ id: 'c1', timezone: 'UTC' })
    const row = {
      id: 'ck',
      church_id: 'c1',
      user_id: 'u1',
      occurred_at: new Date('2026-01-01T12:00:00Z'),
      local_date: new Date('2026-01-01'),
    }
    db.checkIn.findFirst.mockResolvedValue(row)
    db.checkIn.createMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 })
    await CREATE_CHECKIN({ churchId: 'c1', userId: 'u1', requestId: 'r1' })
    await CREATE_CHECKIN({ churchId: 'c1', userId: 'u1', requestId: 'r2' })
    expect(db.checkIn.createMany).toHaveBeenCalledTimes(2)
    // both attempts target the SAME unique dedupe_key, so the database can hold only one row
    const keys = db.checkIn.createMany.mock.calls.map(
      (c: unknown[]) => (c[0] as { data: { dedupe_key: string } }).data.dedupe_key,
    )
    expect(new Set(keys).size).toBe(1)
    expect(db.auditLog.create).toHaveBeenCalledTimes(1)
  })

  it('returns the freshly inserted row when this is a first check-in', async () => {
    db.church.findFirst.mockResolvedValue({ id: 'c1', timezone: 'UTC' })
    db.checkIn.createMany.mockResolvedValue({ count: 1 })
    db.checkIn.findFirst.mockResolvedValue({
      id: 'new-ck',
      church_id: 'c1',
      user_id: 'u1',
      occurred_at: new Date('2026-01-01T12:00:00Z'),
      local_date: new Date('2026-01-01'),
    })
    const res = await CREATE_CHECKIN({ churchId: 'c1', userId: 'u1', requestId: 'r' })
    expect(res.id).toBe('new-ck')
  })

  it('uses the given transaction for EVERY query and never touches the global client (pool of 1)', async () => {
    const tx = {
      church: { findFirst: vi.fn().mockResolvedValue({ id: 'c1', timezone: 'UTC' }) },
      checkIn: {
        createMany: vi.fn().mockResolvedValue({ count: 1 }),
        findFirst: vi.fn().mockResolvedValue({
          id: 'tx-ck',
          church_id: 'c1',
          user_id: 'u1',
          occurred_at: new Date('2026-01-01T12:00:00Z'),
          local_date: new Date('2026-01-01'),
        }),
      },
      auditLog: { create: vi.fn() },
    }
    for (const fn of [
      db.church.findFirst,
      db.checkIn.createMany,
      db.checkIn.findFirst,
      db.auditLog.create,
    ])
      fn.mockClear()
    const res = await CREATE_CHECKIN({
      churchId: 'c1',
      userId: 'u1',
      requestId: 'r',
      tx: tx as never,
    })
    expect(res.id).toBe('tx-ck')
    expect(tx.church.findFirst).toHaveBeenCalled()
    expect(tx.checkIn.createMany).toHaveBeenCalled()
    expect(tx.checkIn.findFirst).toHaveBeenCalled()
    expect(tx.auditLog.create).toHaveBeenCalled()
    expect(db.church.findFirst).not.toHaveBeenCalled()
    expect(db.checkIn.createMany).not.toHaveBeenCalled()
    expect(db.checkIn.findFirst).not.toHaveBeenCalled()
    expect(db.auditLog.create).not.toHaveBeenCalled()
  })

  it('throws 404 for a non-approved church', async () => {
    db.church.findFirst.mockResolvedValue(null)
    await expect(
      CREATE_CHECKIN({ churchId: 'c-suspended', userId: 'u1', requestId: 'r' }),
    ).rejects.toMatchObject({ code: 404 })
  })
})

describe('UPDATE_ME_PROFILE — main-church is exactly one row', () => {
  const tx = {
    user: { update: vi.fn(), updateMany: vi.fn() },
    church: { findFirst: vi.fn() },
    userChurch: { updateMany: vi.fn(), upsert: vi.fn() },
  }

  it('records the onboarding parish step once when a church is chosen', async () => {
    vi.clearAllMocks()
    db.$transaction.mockImplementation(async (fn) => fn(tx))
    tx.church.findFirst.mockResolvedValue({ id: 'c2' })

    await UPDATE_ME_PROFILE({ userId: 'u1', mainChurchId: 'c2' })

    expect(tx.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'u1', church_setup_completed_at: null },
      data: { church_setup_completed_at: expect.any(Date) },
    })
  })

  it('a skipped parish (null) leaves the parish step unfilled', async () => {
    vi.clearAllMocks()
    db.$transaction.mockImplementation(async (fn) => fn(tx))

    await UPDATE_ME_PROFILE({ userId: 'u1', mainChurchId: null })

    expect(tx.user.updateMany).not.toHaveBeenCalledWith(
      expect.objectContaining({ data: { church_setup_completed_at: expect.any(Date) } }),
    )
  })

  it('records the language step once when a locale is chosen, not when skipped', async () => {
    vi.clearAllMocks()
    db.$transaction.mockImplementation(async (fn) => fn(tx))

    await UPDATE_ME_PROFILE({ userId: 'u1', locale: 'fi' })
    expect(tx.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'u1', locale_setup_completed_at: null },
      data: { locale_setup_completed_at: expect.any(Date) },
    })

    vi.clearAllMocks()
    db.$transaction.mockImplementation(async (fn) => fn(tx))
    await UPDATE_ME_PROFILE({ userId: 'u1', locale: 'en', localeChosen: false })
    expect(tx.user.updateMany).not.toHaveBeenCalled()
  })

  it('does not touch the parish step when the main church is not in the patch', async () => {
    vi.clearAllMocks()
    db.$transaction.mockImplementation(async (fn) => fn(tx))

    await UPDATE_ME_PROFILE({ userId: 'u1', name: 'Maria' })

    expect(tx.user.updateMany).not.toHaveBeenCalled()
  })

  it('clears prior is_main flags then sets the new main church inside one transaction', async () => {
    db.$transaction.mockImplementation(async (fn) => fn(tx))
    tx.church.findFirst.mockResolvedValue({ id: 'c2' })

    await UPDATE_ME_PROFILE({ userId: 'u1', mainChurchId: 'c2' })

    expect(tx.userChurch.updateMany).toHaveBeenCalledWith({
      where: { user_id: 'u1' },
      data: { is_main: false },
    })
    expect(tx.userChurch.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { user_id_church_id: { user_id: 'u1', church_id: 'c2' } },
        create: expect.objectContaining({ is_main: true }),
        update: expect.objectContaining({ is_main: true }),
      }),
    )
  })

  it('throws 404 when the new main church is not approved', async () => {
    db.$transaction.mockImplementation(async (fn) => fn(tx))
    tx.church.findFirst.mockResolvedValue(null)
    await expect(
      UPDATE_ME_PROFILE({ userId: 'u1', mainChurchId: 'c-pending' }),
    ).rejects.toMatchObject({ code: 404 })
    expect(tx.userChurch.upsert).not.toHaveBeenCalled()
  })

  it('refuses the platform beneficiary as a main church', async () => {
    db.$transaction.mockImplementation(async (fn) => fn(tx))
    tx.church.findFirst.mockResolvedValue(null)

    await expect(
      UPDATE_ME_PROFILE({ userId: 'u1', mainChurchId: 'c-platform' }),
    ).rejects.toMatchObject({ code: 404 })

    // The row itself is APPROVED; the flag is what keeps it out of the profile.
    expect(tx.church.findFirst).toHaveBeenCalledWith({
      where: { id: 'c-platform', status: 'APPROVED', is_platform: false },
      select: { id: true },
    })
    expect(tx.userChurch.upsert).not.toHaveBeenCalled()
  })

  it('writes profile_picture; explicit null clears it', async () => {
    db.$transaction.mockImplementation(async (fn) => fn(tx))
    await UPDATE_ME_PROFILE({ userId: 'u1', profilePicture: 'https://cdn.example.com/a.png' })
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: expect.objectContaining({ profile_picture: 'https://cdn.example.com/a.png' }),
    })

    await UPDATE_ME_PROFILE({ userId: 'u1', profilePicture: null })
    expect(tx.user.update).toHaveBeenLastCalledWith({
      where: { id: 'u1' },
      data: expect.objectContaining({ profile_picture: null }),
    })
  })

  it('leaves profile_picture untouched when the field is absent', async () => {
    db.$transaction.mockImplementation(async (fn) => fn(tx))
    await UPDATE_ME_PROFILE({ userId: 'u1', name: 'A' })
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: expect.objectContaining({ profile_picture: undefined }),
    })
  })
})

describe('GET_PUBLIC_CHURCH — admin profile reflected in mobile contract', () => {
  it('reflects every admin-edited profile field on the public DTO', async () => {
    db.church.findFirst.mockResolvedValueOnce({
      id: 'c1',
      name: 'Grace Renamed',
      denomination: 'Lutheran',
      description: 'Updated description',
      timezone: 'Europe/Tallinn',
      address: {
        line1: '1 St',
        line2: 'B',
        city: 'Tallinn',
        postalCode: '10111',
        countryCode: 'EE',
      },
      latitude: 59.437,
      longitude: 24.754,
      contacts: { email: 'office@grace.ee', phone: '+372 555' },
      website: 'https://grace.ee',
      social_links: [{ label: 'site', url: 'https://grace.ee' }],
      cover_asset_id: 'm1',
      churchLanguages: [{ language_code: 'et' }, { language_code: 'en' }],
      serviceTimes: [
        { weekday: 1, local_time: new Date(Date.UTC(1970, 0, 1, 9, 0)), language_code: 'et' },
      ],
    })

    const result = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(result).not.toBeNull()
    expect(result?.id).toBe('c1')
    expect(result?.name).toBe('Grace Renamed')
    expect(result?.denomination).toBe('Lutheran')
    expect(result?.description).toBe('Updated description')
    expect(result?.timezone).toBe('Europe/Tallinn')
    expect(result?.address).toEqual({
      line1: '1 St',
      line2: 'B',
      city: 'Tallinn',
      postalCode: '10111',
      countryCode: 'EE',
    })
    expect(result?.coordinates).toEqual({ latitude: 59.437, longitude: 24.754 })
    expect(result?.contacts).toEqual({ email: 'office@grace.ee', phone: '+372 555' })
    expect(result?.website).toBe('https://grace.ee')
    expect(result?.coverAssetId).toBe('m1')
    expect(result?.languageCodes).toEqual(['et', 'en'])
    expect(result?.serviceTimes[0].weekday).toBe(1)
    // MB-10: HH:MM church wall clock, not an ISO instant
    expect(result?.serviceTimes[0].localTime).toBe('09:00')
    expect(result?.serviceTimes[0].localTime).toMatch(/^\d{2}:\d{2}$/)
    expect(result?.serviceTimes[0].languageCode).toBe('et')
    // cover_asset_id present but the asset is not READY -> no URL
    expect(result?.coverUrl).toBeNull()
  })

  it('never exposes private/server-owned fields', async () => {
    db.church.findFirst.mockResolvedValueOnce({
      id: 'c1',
      name: 'Grace',
      timezone: 'UTC',
      status: 'APPROVED',
      approved_by: 'u1',
      approved_at: new Date(),
      version: 4,
      churchLanguages: [],
      serviceTimes: [],
    })

    const result = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(result).not.toBeNull()
    expect(result).not.toHaveProperty('status')
    expect(result).not.toHaveProperty('approved_by')
    expect(result).not.toHaveProperty('approved_at')
    expect(result).not.toHaveProperty('version')
  })

  it('returns null when the church is not APPROVED', async () => {
    db.church.findFirst.mockResolvedValueOnce(null)
    const result = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(result).toBeNull()
  })

  it('queries by id OR slug with status APPROVED, so both identifiers resolve', async () => {
    db.church.findFirst.mockResolvedValueOnce(null)
    await GET_PUBLIC_CHURCH({ slug: 'grace-church' })
    expect(db.church.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'APPROVED',
          is_platform: false,
          OR: [{ id: 'grace-church' }, { slug: 'grace-church' }],
        },
      }),
    )
  })

  it('resolves a church UUID — the only identifier the mobile clients send', async () => {
    const uuid = '01a0f73b-7860-75cc-a58d-febcab0ac0f7'
    db.church.findFirst.mockResolvedValueOnce({
      id: uuid,
      name: 'Tallinn Demo Church',
      timezone: 'Europe/Tallinn',
      churchLanguages: [],
      serviceTimes: [],
    })

    const result = await GET_PUBLIC_CHURCH({ churchId: uuid })

    expect(result?.id).toBe(uuid)
    expect(db.church.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'APPROVED', is_platform: false, OR: [{ id: uuid }, { slug: uuid }] },
      }),
    )
  })

  it('reflects gallery items ordered, with image urls and null when asset is missing', async () => {
    db.church.findFirst.mockResolvedValueOnce({
      id: 'c1',
      name: 'Grace',
      timezone: 'UTC',
      churchLanguages: [],
      serviceTimes: [],
      galleryItems: [
        {
          caption: 'Altar',
          order_index: 0,
          media_asset: { id: 'm1', object_key: 'churches/c1/altar.jpg' },
        },
        {
          caption: 'Nave',
          order_index: 1,
          media_asset: null,
        },
      ],
    })

    const result = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(result?.gallery).toEqual([
      {
        assetId: 'm1',
        url: 'https://cdn.test/churches/c1/altar.jpg',
        caption: 'Altar',
        orderIndex: 0,
      },
      {
        assetId: '',
        url: null,
        caption: 'Nave',
        orderIndex: 1,
      },
    ])
  })

  it('reflects staff items with church override image first, canonical pastor fallback, and null when neither', async () => {
    db.church.findFirst.mockResolvedValueOnce({
      id: 'c1',
      name: 'Grace',
      timezone: 'UTC',
      churchLanguages: [],
      serviceTimes: [],
      pastors: [
        {
          pastoral_role: 'Senior Pastor',
          image_asset: { object_key: 'churches/c1/override.jpg' },
          pastor: {
            name: 'Pastor John',
            image_asset: { object_key: 'pastors/p1/canonical.jpg' },
          },
        },
        {
          pastoral_role: 'Associate Pastor',
          image_asset: null,
          pastor: {
            name: 'Pastor Jane',
            image_asset: { object_key: 'pastors/p2/canonical.jpg' },
          },
        },
        {
          pastoral_role: 'Youth Leader',
          image_asset: null,
          pastor: {
            name: 'Leader Sam',
            image_asset: null,
          },
        },
      ],
    })

    const result = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(result?.staff).toEqual([
      {
        name: 'Pastor John',
        pastoralRole: 'Senior Pastor',
        imageUrl: 'https://cdn.test/churches/c1/override.jpg',
      },
      {
        name: 'Pastor Jane',
        pastoralRole: 'Associate Pastor',
        imageUrl: 'https://cdn.test/pastors/p2/canonical.jpg',
      },
      {
        name: 'Leader Sam',
        pastoralRole: 'Youth Leader',
        imageUrl: null,
      },
    ])
    expect(result?.pastorImageUrl).toBe('https://cdn.test/churches/c1/override.jpg')
    for (const member of result?.staff ?? []) {
      expect(member).not.toHaveProperty('email')
      expect(member).not.toHaveProperty('phone')
      expect(member).not.toHaveProperty('contacts')
    }
  })

  it('resolves deaneryName when parent kind is DEANERY', async () => {
    db.church.findFirst.mockResolvedValueOnce({
      id: 'c1',
      name: 'Grace',
      timezone: 'UTC',
      churchLanguages: [],
      serviceTimes: [],
      org_node: {
        parent: {
          kind: 'DEANERY',
          name: 'Tallinn Deanery',
        },
      },
    })

    const result = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(result?.deaneryName).toBe('Tallinn Deanery')
  })

  it('emits churchStyle from church.church_style and null when unset', async () => {
    const row = {
      id: 'c1',
      name: 'Grace',
      denomination: 'Lutheran (EELK)',
      church_style: 'Contemporary Ecumenical',
      description: null,
      timezone: 'UTC',
      latitude: null,
      longitude: null,
      address: { line1: '1 St', line2: null, city: 'Tallinn', postalCode: null, countryCode: 'EE' },
      contacts: { email: null, phone: null },
      website: null,
      social_links: [],
      cover_asset_id: null,
      churchLanguages: [],
      serviceTimes: [],
      galleryItems: [],
      pastors: [],
    }
    db.church.findFirst.mockResolvedValueOnce(row)

    const withStyle = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(withStyle?.churchStyle).toBe('Contemporary Ecumenical')

    db.church.findFirst.mockResolvedValueOnce({ ...row, church_style: null })
    const withoutStyle = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(withoutStyle?.churchStyle).toBeNull()
  })

  it('emits null for deaneryName when absent or parent is not DEANERY', async () => {
    db.church.findFirst.mockResolvedValueOnce({
      id: 'c1',
      name: 'Grace',
      timezone: 'UTC',
      churchLanguages: [],
      serviceTimes: [],
      org_node: {
        parent: {
          kind: 'DIOCESE',
          name: 'North Diocese',
        },
      },
    })

    const result = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(result?.deaneryName).toBeNull()
  })

  it('GET_PUBLIC_CHURCH result conforms to MobilePublicChurchSchema', async () => {
    db.church.findFirst.mockResolvedValueOnce({
      id: 'c1',
      name: 'Grace',
      denomination: null,
      description: null,
      timezone: 'UTC',
      latitude: null,
      longitude: null,
      address: { line1: '1 St', line2: null, city: 'Tallinn', postalCode: null, countryCode: 'EE' },
      contacts: { email: null, phone: null },
      website: null,
      social_links: [],
      cover_asset_id: null,
      churchLanguages: [],
      serviceTimes: [],
      galleryItems: [],
      pastors: [],
    })

    const result = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    const parsed = MobilePublicChurchSchema.safeParse(result)
    expect(parsed.success).toBe(true)
  })

  it('projects MB-03 donation options and degrades an unusable blob to absent', async () => {
    const base = {
      id: 'c1',
      name: 'Grace',
      timezone: 'UTC',
      churchLanguages: [],
      serviceTimes: [],
    }

    db.church.findFirst.mockResolvedValueOnce({
      ...base,
      donation_options: { currency: 'EUR', presetsMinor: [1000, 2500], monthlyEnabled: true },
    })
    const configured = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(configured?.donationOptions).toEqual({
      currency: 'EUR',
      presetsMinor: [1000, 2500],
      monthlyEnabled: true,
    })

    db.church.findFirst.mockResolvedValueOnce({
      ...base,
      // Legacy/hand-edited JSON: the website must fall back to its defaults, not crash.
      donation_options: { currency: 'EURO', presetsMinor: ['ten'] },
    })
    const corrupt = await GET_PUBLIC_CHURCH({ churchId: 'c1' })
    expect(corrupt?.donationOptions).toBeUndefined()
  })

  it('includes only fields and relations that exist in generated Prisma.dmmf', () => {
    const churchModel = Prisma.dmmf.datamodel.models.find((m) => m.name === 'Church')
    expect(churchModel).toBeDefined()
    const fieldNames = (churchModel?.fields ?? []).map((f) => f.name)

    expect(fieldNames.includes('donation_options')).toBe(true)
    expect(fieldNames.includes('galleryItems')).toBe(true)
    expect(fieldNames.includes('pastors')).toBe(true)
    expect(fieldNames.includes('serviceTimes')).toBe(true)
    expect(fieldNames.includes('churchLanguages')).toBe(true)
    expect(fieldNames.includes('org_node')).toBe(true)

    const galleryModel = Prisma.dmmf.datamodel.models.find((m) => m.name === 'ChurchGalleryItem')
    expect(galleryModel).toBeDefined()
    const galleryFields = (galleryModel?.fields ?? []).map((f) => f.name)
    expect(galleryFields.includes('caption')).toBe(true)
    expect(galleryFields.includes('order_index')).toBe(true)
    expect(galleryFields.includes('media_asset')).toBe(true)
  })
})
describe('LIST_PUBLIC_CHURCH_PINS — map pins', () => {
  const row = (id: string, lat: number, lng: number, city = 'Tallinn') => ({
    id,
    name: `Church ${id}`,
    address: { line1: 'Main St', city },
    latitude: lat,
    longitude: lng,
  })

  it('serves approved, non-platform churches with coordinates, as a minimal projection', async () => {
    db.church.findMany.mockResolvedValueOnce([row('a', 59.43, 24.75)])
    const res = await LIST_PUBLIC_CHURCH_PINS({ query: {} })
    expect(db.church.findMany).toHaveBeenCalledWith({
      where: {
        status: 'APPROVED',
        is_platform: false,
        latitude: { not: null },
        longitude: { not: null },
      },
      select: { id: true, name: true, address: true, latitude: true, longitude: true },
      orderBy: { id: 'asc' },
      take: 50_001,
    })
    expect(res).toEqual({
      result: [{ id: 'a', name: 'Church a', city: 'Tallinn', latitude: 59.43, longitude: 24.75 }],
      total: 1,
      truncated: false,
    })
  })

  it('applies the shared language filter', async () => {
    db.church.findMany.mockResolvedValueOnce([])
    await LIST_PUBLIC_CHURCH_PINS({ query: { language: 'et' } })
    expect(db.church.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ churchLanguages: { some: { language_code: 'et' } } }),
      }),
    )
  })

  it('prunes by box in the DB, then drops points outside the exact circle', async () => {
    db.church.findMany.mockResolvedValueOnce([
      row('near', 59.44, 24.75),
      row('corner', 59.51, 24.99),
    ])
    const res = await LIST_PUBLIC_CHURCH_PINS({
      query: { latitude: 59.43, longitude: 24.75, radius_km: 10 },
    })
    expect(db.church.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          latitude: { gte: expect.any(Number), lte: expect.any(Number) },
        }),
      }),
    )
    expect(res.result.map((p) => p.id)).toEqual(['near'])
  })

  it('flags truncation at the ceiling and never returns more than it', async () => {
    db.church.findMany.mockResolvedValueOnce(
      Array.from({ length: 50_001 }, (_, i) => row(`p${i}`, 59, 24)),
    )
    const res = await LIST_PUBLIC_CHURCH_PINS({ query: {} })
    expect(res.truncated).toBe(true)
    expect(res.result).toHaveLength(50_000)
  })

  it('falls back to a null city when the address has none', async () => {
    db.church.findMany.mockResolvedValueOnce([{ ...row('a', 1, 2), address: null }])
    expect((await LIST_PUBLIC_CHURCH_PINS({ query: {} })).result[0].city).toBeNull()
  })
})

describe('LIST_PUBLIC_CHURCHES — discovery search by name or city', () => {
  it('searches by name or city (address.path) when search query is provided', async () => {
    const summaryRow = {
      id: 'c1',
      name: 'Grace',
      denomination: 'Lutheran',
      address: { line1: 'Main St', city: 'Tallinn' },
      cover_asset_id: null,
      latitude: null,
      longitude: null,
    }
    db.$transaction.mockResolvedValueOnce([1, [summaryRow]])

    const res = await LIST_PUBLIC_CHURCHES({
      query: { search: 'tal', page: 1, limit: 10 },
    })

    const expectedWhere = {
      status: 'APPROVED',
      is_platform: false,
      OR: [
        { name: { contains: 'tal', mode: 'insensitive' } },
        { address: { path: ['city'], string_contains: 'tal' } },
      ],
    }

    expect(db.church.count).toHaveBeenCalledWith({ where: expectedWhere })
    expect(db.church.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expectedWhere,
        take: 10,
        skip: 0,
      }),
    )

    expect(res).toEqual({
      result: [
        {
          id: 'c1',
          name: 'Grace',
          denomination: 'Lutheran',
          city: 'Tallinn',
          coverAssetId: null,
          coverUrl: null,
          coordinates: null,
          distanceKm: null,
          latitude: null,
          longitude: null,
          addressLine1: 'Main St',
        },
      ],
      total: 1,
    })
    expect(res.result[0].latitude).toBe(summaryRow.latitude)
  })

  it('serves each church language code on the summary (no per-church profile call)', async () => {
    db.$transaction.mockResolvedValueOnce([
      1,
      [
        {
          id: 'c1',
          name: 'Grace',
          denomination: null,
          address: null,
          cover_asset_id: null,
          latitude: null,
          longitude: null,
          churchLanguages: [{ language_code: 'et' }, { language_code: 'en' }],
        },
      ],
    ])

    const res = await LIST_PUBLIC_CHURCHES({ query: { page: 1, limit: 10 } })

    expect(db.church.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({ churchLanguages: { select: { language_code: true } } }),
      }),
    )
    expect(res.result[0].languageCodes).toEqual(['et', 'en'])
  })

  it('omits OR search clause when search query is not provided', async () => {
    db.$transaction.mockResolvedValueOnce([0, []])

    await LIST_PUBLIC_CHURCHES({
      query: { page: 1, limit: 10 },
    })

    const expectedWhere = { status: 'APPROVED', is_platform: false }
    expect(db.church.count).toHaveBeenCalledWith({ where: expectedWhere })
    expect(db.church.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expectedWhere,
      }),
    )
  })
})

describe('LIST_PUBLIC_CHURCHES — directory filters (WB-25)', () => {
  const summaryRow = (overrides = {}) => ({
    id: 'c1',
    name: 'Grace',
    denomination: 'Lutheran',
    address: { line1: 'Main St', city: 'Tallinn' },
    cover_asset_id: null,
    latitude: null,
    longitude: null,
    ...overrides,
  })

  it('filters by denomination via case-insensitive contains (DB path)', async () => {
    db.$transaction.mockResolvedValueOnce([1, [summaryRow({ denomination: 'Lutheran (EELK)' })]])

    const res = await LIST_PUBLIC_CHURCHES({
      query: { denomination: 'lutheran', page: 1, limit: 10 },
    })

    const expectedWhere = {
      status: 'APPROVED',
      is_platform: false,
      denomination: { contains: 'lutheran', mode: 'insensitive' },
    }
    expect(db.church.count).toHaveBeenCalledWith({ where: expectedWhere })
    expect(db.church.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expectedWhere,
        take: 10,
        skip: 0,
      }),
    )
    expect(res.total).toBe(1)
  })

  it('filters by language via churchLanguages relation (DB path)', async () => {
    db.$transaction.mockResolvedValueOnce([1, [summaryRow()]])

    const res = await LIST_PUBLIC_CHURCHES({
      query: { language: 'et', page: 1, limit: 10 },
    })

    const expectedWhere = {
      status: 'APPROVED',
      is_platform: false,
      churchLanguages: { some: { language_code: 'et' } },
    }
    expect(db.church.count).toHaveBeenCalledWith({ where: expectedWhere })
    expect(db.church.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expectedWhere,
        take: 10,
        skip: 0,
      }),
    )
    expect(res.total).toBe(1)
  })

  it('applies quick-filter flags individually when true and omits when false/absent', async () => {
    // sunday_live_stream: true
    db.$transaction.mockResolvedValueOnce([1, [summaryRow()]])
    await LIST_PUBLIC_CHURCHES({
      query: { sunday_live_stream: true, page: 1, limit: 10 },
    })
    expect(db.church.count).toHaveBeenLastCalledWith({
      where: { status: 'APPROVED', is_platform: false, sunday_live_stream: true },
    })

    // taize_chants: true
    db.$transaction.mockResolvedValueOnce([1, [summaryRow()]])
    await LIST_PUBLIC_CHURCHES({
      query: { taize_chants: true, page: 1, limit: 10 },
    })
    expect(db.church.count).toHaveBeenLastCalledWith({
      where: { status: 'APPROVED', is_platform: false, taize_chants: true },
    })

    // youth_ministry: true
    db.$transaction.mockResolvedValueOnce([1, [summaryRow()]])
    await LIST_PUBLIC_CHURCHES({
      query: { youth_ministry: true, page: 1, limit: 10 },
    })
    expect(db.church.count).toHaveBeenLastCalledWith({
      where: { status: 'APPROVED', is_platform: false, youth_ministry: true },
    })

    // sunday_live_stream: false -> omitted from where clause
    db.$transaction.mockResolvedValueOnce([1, [summaryRow()]])
    await LIST_PUBLIC_CHURCHES({
      query: { sunday_live_stream: false, page: 1, limit: 10 },
    })
    expect(db.church.count).toHaveBeenLastCalledWith({
      where: { status: 'APPROVED', is_platform: false },
    })
  })

  it('filters by radius in-memory, excluding churches outside radius and with null coordinates', async () => {
    // Tallinn center: 59.437, 24.754
    // Row A: within radius (Tallinn: dist 0 km)
    const rowA = summaryRow({
      id: 'c1',
      name: 'Tallinn Church',
      latitude: 59.437,
      longitude: 24.754,
    })
    // Row B: outside radius (Tartu ~163 km away)
    const rowB = summaryRow({ id: 'c2', name: 'Tartu Church', latitude: 58.378, longitude: 26.729 })
    // Row C: null coordinates
    const rowC = summaryRow({ id: 'c3', name: 'No Coords Church', latitude: null, longitude: null })

    db.church.findMany.mockResolvedValueOnce([rowA, rowB, rowC])

    const res = await LIST_PUBLIC_CHURCHES({
      query: { latitude: 59.437, longitude: 24.754, radius_km: 10, page: 1, limit: 10 },
    })

    const expectedWhere = { status: 'APPROVED', is_platform: false }
    expect(db.church.count).not.toHaveBeenCalled()
    expect(db.church.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining(expectedWhere),
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: expect.any(Object),
      }),
    )
    const callArgs = db.church.findMany.mock.calls[0][0]
    // Bounded by the SQL radius box before the exact haversine filter.
    expect(callArgs.where.latitude).toBeDefined()
    expect(callArgs.where.longitude).toBeDefined()
    expect(callArgs.take).toBe(2000)
    expect(callArgs.skip).toBeUndefined()

    expect(res.total).toBe(1)
    expect(res.result).toHaveLength(1)
    expect(res.result[0].id).toBe('c1')
    expect(res.result[0].latitude).toBe(59.437)
    expect(res.result[0].longitude).toBe(24.754)
  })

  it('sorts churches by distance ascending when coordinates are provided (null coords last)', async () => {
    // Query coords: Tallinn 59.437, 24.754
    const farRow = summaryRow({
      id: 'c-far',
      name: 'Tartu Church',
      latitude: 58.378,
      longitude: 26.729,
    })
    const nearRow = summaryRow({
      id: 'c-near',
      name: 'Tallinn Church',
      latitude: 59.437,
      longitude: 24.754,
    })
    const nullRow = summaryRow({
      id: 'c-null',
      name: 'Online Church',
      latitude: null,
      longitude: null,
    })

    db.church.findMany.mockResolvedValueOnce([farRow, nearRow, nullRow])

    const res = await LIST_PUBLIC_CHURCHES({
      query: { latitude: 59.437, longitude: 24.754, page: 1, limit: 10 },
    })

    expect(res.total).toBe(3)
    expect(res.result.map((r) => r.id)).toEqual(['c-near', 'c-far', 'c-null'])
    expect(res.result[0].distanceKm).toBe(0)
    expect(res.result[1].distanceKm).toBeGreaterThan(100)
    expect(res.result[2].distanceKm).toBeNull()
  })

  it('combines search, denomination, language, quick filters, and in-memory radius', async () => {
    const insideRow = summaryRow({
      id: 'c-match',
      name: 'Grace Cathedral',
      denomination: 'Lutheran',
      latitude: 59.437,
      longitude: 24.754,
    })
    const outsideRow = summaryRow({
      id: 'c-outside',
      name: 'Grace Chapel',
      denomination: 'Lutheran',
      latitude: 58.378,
      longitude: 26.729,
    })

    db.church.findMany.mockResolvedValueOnce([insideRow, outsideRow])

    const res = await LIST_PUBLIC_CHURCHES({
      query: {
        search: 'grace',
        denomination: 'Lutheran',
        language: 'et',
        sunday_live_stream: true,
        latitude: 59.437,
        longitude: 24.754,
        radius_km: 10,
        page: 1,
        limit: 10,
      },
    })

    const expectedWhere = {
      status: 'APPROVED',
      is_platform: false,
      OR: [
        { name: { contains: 'grace', mode: 'insensitive' } },
        { address: { path: ['city'], string_contains: 'grace' } },
      ],
      denomination: { contains: 'Lutheran', mode: 'insensitive' },
      churchLanguages: { some: { language_code: 'et' } },
      sunday_live_stream: true,
    }

    expect(db.church.count).not.toHaveBeenCalled()
    expect(db.church.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining(expectedWhere),
      }),
    )
    expect(res.total).toBe(1)
    expect(res.result).toHaveLength(1)
    expect(res.result[0].id).toBe('c-match')
  })

  // Regression guard (WB2 B1): seeds store qualified values like "Lutheran (EELK)".
  // If this ever flips back to `equals`, a bare "Lutheran" filter silently drops
  // every seeded church; keep contains so the acronym matches.
  it('denomination filter uses contains so qualified seed values still match', async () => {
    db.$transaction.mockResolvedValueOnce([1, [summaryRow({ denomination: 'Lutheran (EELK)' })]])

    const res = await LIST_PUBLIC_CHURCHES({
      query: { denomination: 'Lutheran', page: 1, limit: 10 },
    })

    expect(db.church.count).toHaveBeenCalledWith({
      where: {
        status: 'APPROVED',
        is_platform: false,
        denomination: { contains: 'Lutheran', mode: 'insensitive' },
      },
    })
    expect(res.total).toBe(1)
  })

  it('returns empty result when filters match no churches (DB path)', async () => {
    db.$transaction.mockResolvedValueOnce([0, []])

    const res = await LIST_PUBLIC_CHURCHES({
      query: { denomination: 'NonExistent', language: 'xx', page: 1, limit: 10 },
    })

    const expectedWhere = {
      status: 'APPROVED',
      is_platform: false,
      denomination: { contains: 'NonExistent', mode: 'insensitive' },
      churchLanguages: { some: { language_code: 'xx' } },
    }
    expect(db.church.count).toHaveBeenCalledWith({ where: expectedWhere })
    expect(res.total).toBe(0)
    expect(res.result).toEqual([])
  })

  it('projects churchStyle on the summary and omits the field when unset', async () => {
    db.$transaction.mockResolvedValueOnce([
      1,
      [
        summaryRow({ id: 'c-style', church_style: 'Contemporary Ecumenical' }),
        summaryRow({ id: 'c-plain' }),
      ],
    ])

    const res = await LIST_PUBLIC_CHURCHES({
      query: { page: 1, limit: 10 },
    })

    expect(res.result[0].churchStyle).toBe('Contemporary Ecumenical')
    expect(res.result[1].churchStyle).toBeUndefined()
  })
})

describe('mapPublishedPrayer (via GET_PUBLISHED_PRAYER)', () => {
  const publishedPrayerWith = (pastor: Record<string, unknown>) => {
    db.prayer.findFirst.mockResolvedValueOnce({
      id: 'p1',
      slug: 'prayer',
      church_id: 'c1',
      church: { name: 'Hope Church' },
      featured_asset_id: null,
      featured_asset: null,
      published_at: new Date(),
      published_version_id: 'v1',
    })
    db.prayerVersion.findFirst.mockResolvedValueOnce({
      id: 'v1',
      version_number: 1,
      pastor_id: 'pa1',
      title: 'Prayer',
      body: 'Amen',
      language_code: 'en',
      selected_audio: null,
      pastor: { name: 'Pastor', ...pastor },
    })
  }

  it('exposes the pastor image, preferring this church assignment over the profile image', async () => {
    publishedPrayerWith({
      image_asset: { object_key: 'pastors/pa1/profile.jpg' },
      churchPastors: [
        { church_id: 'other', image_asset: { object_key: 'churches/other/pa1.jpg' } },
        { church_id: 'c1', image_asset: { object_key: 'churches/c1/pa1.jpg' } },
      ],
    })
    const result = await GET_PUBLISHED_PRAYER({ prayerId: 'p1' })
    expect(result?.version.pastorImageUrl).toBe('https://cdn.test/churches/c1/pa1.jpg')
  })

  it('falls back to the pastor profile image when this church has no override', async () => {
    publishedPrayerWith({
      image_asset: { object_key: 'pastors/pa1/profile.jpg' },
      churchPastors: [{ church_id: 'c1', image_asset: null }],
    })
    const result = await GET_PUBLISHED_PRAYER({ prayerId: 'p1' })
    expect(result?.version.pastorImageUrl).toBe('https://cdn.test/pastors/pa1/profile.jpg')
  })

  it('pastorImageUrl is null when the pastor has no image at all', async () => {
    publishedPrayerWith({ image_asset: null, churchPastors: [] })
    const result = await GET_PUBLISHED_PRAYER({ prayerId: 'p1' })
    expect(result?.version.pastorImageUrl).toBeNull()
  })

  it('returns audio: null when audio snapshot is READY but not APPROVED', async () => {
    db.prayer.findFirst.mockResolvedValueOnce({
      id: 'p1',
      slug: 'prayer',
      church_id: 'c1',
      church: {
        name: 'Hope Church',
        cover_asset: { object_key: 'hope-cover.jpg', purpose: 'IMAGE', status: 'READY' },
      },
      featured_asset_id: 'featured-1',
      featured_asset: {
        object_key: 'prayer-featured.jpg',
        purpose: 'IMAGE',
        status: 'READY',
      },
      published_at: new Date(),
      published_version_id: 'v1',
    })
    db.prayerVersion.findFirst.mockResolvedValueOnce({
      id: 'v1',
      title: 'Prayer',
      body: 'Amen',
      language_code: 'en',
      selected_audio: {
        id: 'a1',
        status: 'READY',
        asset: { id: 'asset1', object_key: 'media/asset1' },
      },
      pastor: {
        id: 'pa1',
        name: 'Pastor',
      },
    })

    const result = await GET_PUBLISHED_PRAYER({ prayerId: 'p1' })
    expect(result).not.toBeNull()
    expect(result?.churchCoverUrl).toBe('https://cdn.test/hope-cover.jpg')
    expect(result?.featuredAssetId).toBe('featured-1')
    expect(result?.featuredImageUrl).toBe('https://cdn.test/prayer-featured.jpg')
    expect(result?.audio).toBeNull()
  })

  it('returns audio: null when audio snapshot is APPROVED but lacks asset_id', async () => {
    db.prayer.findFirst.mockResolvedValueOnce({
      id: 'p1',
      slug: 'prayer',
      church_id: 'c1',
      church: { name: 'Hope Church' },
      published_at: new Date(),
      published_version_id: 'v1',
    })
    db.prayerVersion.findFirst.mockResolvedValueOnce({
      id: 'v1',
      title: 'Prayer',
      body: 'Amen',
      language_code: 'en',
      selected_audio: {
        id: 'a1',
        status: 'APPROVED',
        asset: null,
      },
      pastor: {
        id: 'pa1',
        name: 'Pastor',
      },
    })

    const result = await GET_PUBLISHED_PRAYER({ prayerId: 'p1' })
    expect(result).not.toBeNull()
    expect(result?.audio).toBeNull()
  })

  it('returns audio details when audio snapshot is APPROVED and has asset_id', async () => {
    db.prayer.findFirst.mockResolvedValueOnce({
      id: 'p1',
      slug: 'prayer',
      church_id: 'c1',
      church: { name: 'Hope Church' },
      published_at: new Date(),
      published_version_id: 'v1',
    })
    db.prayerVersion.findFirst.mockResolvedValueOnce({
      id: 'v1',
      title: 'Prayer',
      body: 'Amen',
      language_code: 'en',
      selected_audio: {
        id: 'a1',
        status: 'APPROVED',
        asset: { id: 'asset1', object_key: 'media/asset1', byte_size: BigInt(16_000 * 90) },
        approved_at: new Date('2026-01-01T00:00:00Z'),
      },
      pastor: {
        id: 'pa1',
        name: 'Pastor',
      },
    })

    const result = await GET_PUBLISHED_PRAYER({ prayerId: 'p1' })
    expect(result).not.toBeNull()
    expect(result?.audio).toEqual({
      prayerAudioId: 'a1',
      assetId: 'asset1',
      assetKey: 'media/asset1',
      assetUrl: 'https://cdn.test/media/asset1',
      durationSeconds: 90,
      approvedAt: '2026-01-01T00:00:00.000Z',
    })
  })
})

describe('LIST_PUBLISHED_PRAYERS — historical pastor attribution', () => {
  it('returns the pastor stored on the immutable published version', async () => {
    const publishedRows = [
      {
        id: 'prayer-1',
        slug: 'morning-prayer',
        church_id: 'church-1',
        church: { name: 'Hope Church' },
        published_at: new Date('2026-09-30T12:00:00.000Z'),
        published_version_id: 'version-1',
      },
    ]
    db.$transaction.mockResolvedValue([1, publishedRows])
    db.prayerVersion.findMany.mockResolvedValue([
      {
        id: 'version-1',
        version_number: 2,
        pastor_id: 'pastor-at-publication',
        title: 'Morning prayer',
        introduction: null,
        body: 'Prayer body',
        language_code: 'en',
        pastor: { name: 'Pastor' },
        selected_audio: null,
      },
    ])

    const result = await LIST_PUBLISHED_PRAYERS({
      churchId: 'church-1',
      query: { page: 1, limit: 25 },
    })

    expect(result.result[0].version.pastorId).toBe('pastor-at-publication')
    expect(db.prayerVersion.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: ['version-1'] } } }),
    )
  })
})

describe('prayer pastor image + hero image (mobile Home / list)', () => {
  const prayerRow = (over: Record<string, unknown> = {}) => ({
    id: 'p1',
    slug: 'prayer',
    church_id: 'c1',
    church: { name: 'Main', cover_asset: null },
    featured_asset_id: 'f1',
    featured_asset: { object_key: 'prayers/p1/hero.jpg', purpose: 'IMAGE', status: 'READY' },
    published_at: new Date('2026-10-01T10:00:00.000Z'),
    published_version_id: 'v1',
    ...over,
  })
  const versionRow = (pastor: Record<string, unknown>) => ({
    id: 'v1',
    version_number: 1,
    pastor_id: 'pa1',
    title: 'Prayer',
    introduction: null,
    body: 'Amen',
    language_code: 'et',
    selected_audio: null,
    pastor: { name: 'Pastor', ...pastor },
  })

  it('LIST_PUBLISHED_PRAYERS asks for the pastor image and per-church assignments', async () => {
    db.$transaction.mockResolvedValue([1, [prayerRow()]])
    db.prayerVersion.findMany.mockResolvedValue([
      versionRow({ image_asset: { object_key: 'pastors/pa1.jpg' }, churchPastors: [] }),
    ])

    const result = await LIST_PUBLISHED_PRAYERS({ churchId: 'c1', query: { page: 1, limit: 25 } })

    const include = db.prayerVersion.findMany.mock.calls.at(-1)?.[0].include
    expect(include.pastor.select.image_asset).toEqual({ select: { object_key: true } })
    expect(include.pastor.select.churchPastors.select.church_id).toBe(true)
    expect(result.result[0].version.pastorImageUrl).toBe('https://cdn.test/pastors/pa1.jpg')
    expect(result.result[0].featuredImageUrl).toBe('https://cdn.test/prayers/p1/hero.jpg')
  })

  it('does not use another church assignment image for this prayer', async () => {
    db.$transaction.mockResolvedValue([1, [prayerRow()]])
    db.prayerVersion.findMany.mockResolvedValue([
      versionRow({
        image_asset: null,
        churchPastors: [
          { church_id: 'other', image_asset: { object_key: 'churches/other/pa1.jpg' } },
        ],
      }),
    ])

    const result = await LIST_PUBLISHED_PRAYERS({ churchId: 'c1', query: { page: 1, limit: 25 } })

    expect(result.result[0].version.pastorImageUrl).toBeNull()
  })

  it('GET_HOME latestPrayers carry the hero image and the pastor image', async () => {
    db.userChurch.findMany.mockResolvedValueOnce([
      { is_main: true, is_followed: false, church_id: 'c1' },
    ])
    db.church.findFirst.mockResolvedValueOnce({
      id: 'c1',
      name: 'Main',
      timezone: 'UTC',
      churchLanguages: [],
      serviceTimes: [],
      cover_asset_id: null,
    })
    db.$transaction.mockImplementation(async (arg: unknown) =>
      Array.isArray(arg) ? Promise.all(arg) : arg,
    )
    db.prayer.count.mockResolvedValueOnce(1)
    db.prayer.findMany.mockResolvedValueOnce([prayerRow()])
    db.prayerVersion.findMany.mockResolvedValueOnce([
      versionRow({
        image_asset: { object_key: 'pastors/pa1.jpg' },
        churchPastors: [{ church_id: 'c1', image_asset: { object_key: 'churches/c1/pa1.jpg' } }],
      }),
    ])
    db.event.count.mockResolvedValueOnce(0)
    db.event.findMany.mockResolvedValueOnce([])
    db.announcement.count.mockResolvedValueOnce(0)
    db.announcement.findMany.mockResolvedValueOnce([])

    const res = await GET_HOME({ userId: 'u1' })

    expect(res.latestPrayers[0].featuredImageUrl).toBe('https://cdn.test/prayers/p1/hero.jpg')
    expect(res.latestPrayers[0].version.pastorImageUrl).toBe('https://cdn.test/churches/c1/pa1.jpg')
  })

  it('LIST_PUBLISHED_PRAYERS derives audio durationSeconds from the asset byte size (128 kbps MP3)', async () => {
    db.$transaction.mockResolvedValue([1, [prayerRow()]])
    db.prayerVersion.findMany.mockResolvedValue([
      {
        ...versionRow({ image_asset: null, churchPastors: [] }),
        selected_audio: {
          id: 'a1',
          status: 'APPROVED',
          approved_at: new Date('2026-10-01T10:00:00.000Z'),
          approved_by: 'u1',
          asset: { id: 'as1', object_key: 'audio/a1.mp3', byte_size: BigInt(16_000 * 328) }, // 5:28
        },
      },
    ])

    const result = await LIST_PUBLISHED_PRAYERS({ churchId: 'c1', query: { page: 1, limit: 25 } })

    expect(result.result[0].audio?.durationSeconds).toBe(328)
    const include = db.prayerVersion.findMany.mock.calls.at(-1)?.[0].include
    expect(include.selected_audio.include.asset.select.byte_size).toBe(true)
  })

  it('durationSeconds is null when the asset byte size is missing or zero', async () => {
    for (const byte_size of [undefined, null, 0]) {
      db.$transaction.mockResolvedValue([1, [prayerRow()]])
      db.prayerVersion.findMany.mockResolvedValue([
        {
          ...versionRow({ image_asset: null, churchPastors: [] }),
          selected_audio: {
            id: 'a1',
            status: 'APPROVED',
            approved_at: new Date(),
            approved_by: 'u1',
            asset: { id: 'as1', object_key: 'audio/a1.mp3', byte_size },
          },
        },
      ])
      const result = await LIST_PUBLISHED_PRAYERS({ churchId: 'c1', query: { page: 1, limit: 25 } })
      expect(result.result[0].audio?.durationSeconds).toBeNull()
    }
  })

  it('a prayer without approved audio has no audio block (so no duration)', async () => {
    db.$transaction.mockResolvedValue([1, [prayerRow()]])
    db.prayerVersion.findMany.mockResolvedValue([
      versionRow({ image_asset: null, churchPastors: [] }),
    ])
    const result = await LIST_PUBLISHED_PRAYERS({ churchId: 'c1', query: { page: 1, limit: 25 } })
    expect(result.result[0].audio).toBeNull()
  })

  it('MobilePublishedAudioSchema accepts a number, null or missing durationSeconds and rejects strings', () => {
    const base = {
      prayerAudioId: 'a',
      assetId: 'x',
      assetKey: 'k',
      approvedAt: '2026-10-01T10:00:00.000Z',
    }
    expect(MobilePublishedAudioSchema.safeParse({ ...base, durationSeconds: 328 }).success).toBe(
      true,
    )
    expect(MobilePublishedAudioSchema.safeParse({ ...base, durationSeconds: null }).success).toBe(
      true,
    )
    expect(MobilePublishedAudioSchema.safeParse(base).success).toBe(true)
    expect(MobilePublishedAudioSchema.safeParse({ ...base, durationSeconds: '328' }).success).toBe(
      false,
    )
  })

  it('MobilePublishedPrayerSchema accepts a string, null or missing pastorImageUrl and rejects other types', () => {
    const base = {
      id: 'p1',
      slug: 's',
      churchId: 'c1',
      churchName: 'Main',
      churchCoverUrl: null,
      featuredAssetId: null,
      featuredImageUrl: null,
      publishedAt: '2026-10-01T10:00:00.000Z',
      audio: null,
    }
    const version = {
      prayerVersionId: 'v1',
      versionNumber: 1,
      pastorId: 'pa1',
      pastorName: 'Pastor',
      title: 'T',
      introduction: null,
      body: 'B',
      languageCode: 'et',
    }
    const parse = (extra: Record<string, unknown>) =>
      MobilePublishedPrayerSchema.safeParse({ ...base, version: { ...version, ...extra } }).success
    expect(parse({ pastorImageUrl: 'https://cdn.test/a.jpg' })).toBe(true)
    expect(parse({ pastorImageUrl: null })).toBe(true)
    expect(parse({})).toBe(true) // older clients/rows without the field
    expect(parse({ pastorImageUrl: 5 })).toBe(false)
  })
})

describe('LIST_PUBLIC_EVENTS — admin event edits reflected under the correct church', () => {
  it('filters by the exact church and maps the admin-edited fields', async () => {
    db.$transaction.mockImplementationOnce((ops: Promise<unknown>[]) => Promise.all(ops))
    db.event.count.mockResolvedValueOnce(1)
    db.event.findMany.mockResolvedValueOnce([
      {
        id: 'e1',
        church_id: 'church-1',
        category: 'BIBLE_STUDY',
        title: 'Edited title',
        description: 'Edited description',
        starts_at: new Date('2026-12-01T08:00:00Z'),
        location: 'Room 9',
        registration_url: 'https://example.org/r',
        language_code: 'et',
        cta_label: 'Custom CTA',
      },
    ])

    const result = await LIST_PUBLIC_EVENTS({
      churchId: 'church-1',
      query: { page: 1, limit: 10 } as never,
    })

    const where = db.event.findMany.mock.calls[0][0].where
    expect(where.church_id).toBe('church-1')
    expect(where.church).toEqual({ status: 'APPROVED' })
    expect(result.result).toEqual([
      {
        id: 'e1',
        churchId: 'church-1',
        category: 'bible_study',
        title: 'Edited title',
        description: 'Edited description',
        startsAt: '2026-12-01T08:00:00.000Z',
        location: 'Room 9',
        registrationUrl: 'https://example.org/r',
        languageCode: 'et',
        ctaLabel: 'Custom CTA',
      },
    ])
  })
})

describe('LIST_PUBLIC_ANNOUNCEMENTS — only live published rows', () => {
  it('excludes drafts and soft-deleted announcements for count and rows', async () => {
    db.$transaction.mockImplementationOnce((ops: Promise<unknown>[]) => Promise.all(ops))
    db.announcement.count.mockResolvedValueOnce(0)
    db.announcement.findMany.mockResolvedValueOnce([])

    await LIST_PUBLIC_ANNOUNCEMENTS({
      churchId: 'church-1',
      query: { page: 1, limit: 10 } as never,
    })

    const where = {
      church_id: 'church-1',
      church: { status: 'APPROVED' },
      published_at: { not: null },
      deleted_at: null,
    }
    expect(db.announcement.count).toHaveBeenCalledWith({ where })
    expect(db.announcement.findMany.mock.calls[0][0].where).toEqual(where)
  })
})

describe('COUNT_RECENT_USER_REQUESTS — submission rate limit window', () => {
  it("counts this user's requests at every church since the window start", async () => {
    db.request.count.mockResolvedValue(3)
    const since = new Date('2026-01-01T00:00:00Z')
    await expect(COUNT_RECENT_USER_REQUESTS({ userId: 'u1', since, tx: null })).resolves.toBe(3)
    expect(db.request.count).toHaveBeenCalledWith({
      where: { user_id: 'u1', created_at: { gte: since } },
    })
  })
})

describe('GET_USER_REQUEST_ACK — idempotent replay', () => {
  it("returns the caller's own request as a minimal lowercase ack", async () => {
    const created_at = new Date('2026-01-01T00:00:00Z')
    db.request.findFirst.mockResolvedValue({ id: 'r1', kind: 'MEETING', created_at })
    await expect(GET_USER_REQUEST_ACK({ id: 'r1', userId: 'u1' })).resolves.toEqual({
      id: 'r1',
      kind: 'meeting',
      createdAt: created_at.toISOString(),
    })
    expect(db.request.findFirst).toHaveBeenCalledWith({
      where: { id: 'r1', user_id: 'u1' },
      select: { id: true, kind: true, created_at: true },
    })
  })

  it('returns null for a request the caller does not own', async () => {
    db.request.findFirst.mockResolvedValue(null)
    await expect(GET_USER_REQUEST_ACK({ id: 'r1', userId: 'u2' })).resolves.toBeNull()
  })
})

describe('CREATE_USER_REQUEST — no sensitive payload outside the row', () => {
  it('stores the request and writes an audit row without message/contact/classification', async () => {
    const created_at = new Date('2026-01-01T00:00:00Z')
    const tx = {
      request: { create: vi.fn().mockResolvedValue({ id: 'r1', created_at }) },
      auditLog: { create: vi.fn() },
    }
    const ack = await CREATE_USER_REQUEST({
      churchId: 'c1',
      userId: 'u1',
      data: {
        kind: 'prayer',
        subject: 'S',
        message: 'secret message',
        classification: 'PRIVATE',
        contactMethod: 'email',
        email: 'me@example.com',
        phone: '+3725550000',
      },
      requestId: 't1',
      tx: tx as never,
    })
    expect(ack).toEqual({ id: 'r1', kind: 'prayer', createdAt: created_at.toISOString() })
    expect(tx.request.create.mock.calls[0][0].data).toMatchObject({
      church_id: 'c1',
      user_id: 'u1',
      kind: 'PRAYER',
    })
    const audit = JSON.stringify(tx.auditLog.create.mock.calls[0][0])
    for (const leaked of ['secret message', 'me@example.com', '+3725550000', 'PRIVATE']) {
      expect(audit).not.toContain(leaked)
    }
  })
})

describe('church cover URLs (MB-17)', () => {
  const myChurchRow = (over: Record<string, unknown> = {}) => ({
    is_main: true,
    is_followed: true,
    church: {
      id: 'c1',
      name: 'Grace',
      denomination: 'EELK',
      address: { city: 'Tallinn', line1: 'Rootsi 9', line2: 'Rüütli' },
      cover_asset_id: 'm1',
      status: 'APPROVED',
    },
    ...over,
  })

  it('LIST_MY_CHURCHES adds coverUrl for a READY IMAGE asset', async () => {
    db.userChurch.findMany.mockResolvedValueOnce([myChurchRow()])
    db.mediaAsset.findMany.mockResolvedValueOnce([{ id: 'm1', object_key: 'media/c1/image/abc' }])

    const res = await LIST_MY_CHURCHES({ userId: 'u1' })

    expect(res[0].coverAssetId).toBe('m1')
    expect(res[0].coverUrl).toBe('https://cdn.test/media/c1/image/abc')
    expect(res[0]).toMatchObject({
      denomination: 'EELK',
      addressLine1: 'Rootsi 9',
      district: 'Rüütli',
    })
    expect(db.mediaAsset.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['m1'] }, status: 'READY', purpose: 'IMAGE' },
      select: { id: true, object_key: true },
    })
  })

  it('LIST_MY_CHURCHES reads every cover in ONE query (no N+1)', async () => {
    db.userChurch.findMany.mockResolvedValueOnce([
      myChurchRow(),
      myChurchRow({
        church: {
          id: 'c2',
          name: 'Hope',
          address: null,
          cover_asset_id: 'm2',
          status: 'APPROVED',
        },
      }),
    ])
    db.mediaAsset.findMany.mockResolvedValueOnce([
      { id: 'm1', object_key: 'media/c1/image/abc' },
      { id: 'm2', object_key: 'media/c2/image/def' },
    ])

    const res = await LIST_MY_CHURCHES({ userId: 'u1' })

    expect(res.map((row) => row.coverUrl)).toEqual([
      'https://cdn.test/media/c1/image/abc',
      'https://cdn.test/media/c2/image/def',
    ])
    expect(db.mediaAsset.findMany).toHaveBeenCalledTimes(1)
    expect(db.mediaAsset.findFirst).not.toHaveBeenCalled()
  })

  it('coverUrl is null when the church has no cover_asset_id', async () => {
    db.userChurch.findMany.mockResolvedValueOnce([
      myChurchRow({
        church: {
          id: 'c1',
          name: 'Grace',
          address: null,
          cover_asset_id: null,
          status: 'APPROVED',
        },
      }),
    ])

    const res = await LIST_MY_CHURCHES({ userId: 'u1' })

    expect(res[0].coverUrl).toBeNull()
    expect(db.mediaAsset.findMany).not.toHaveBeenCalled()
  })

  it('coverUrl is null when the asset is not READY (no asset row -> null)', async () => {
    db.userChurch.findMany.mockResolvedValueOnce([myChurchRow()])
    db.mediaAsset.findMany.mockResolvedValueOnce([])

    const res = await LIST_MY_CHURCHES({ userId: 'u1' })
    expect(res[0].coverUrl).toBeNull()
  })

  it('coverUrl is null (no throw, no 500) when storage is not configured', async () => {
    db.userChurch.findMany.mockResolvedValueOnce([myChurchRow()])
    db.mediaAsset.findMany.mockResolvedValueOnce([{ id: 'm1', object_key: 'media/c1/image/abc' }])
    s3.S3_PUBLIC_URL.mockReturnValueOnce(null)

    const res = await LIST_MY_CHURCHES({ userId: 'u1' })
    expect(res[0].coverUrl).toBeNull()
  })

  it('GET_PUBLIC_CHURCH exposes thumbnail and dedicated hero assets', async () => {
    db.church.findFirst.mockResolvedValueOnce({
      id: 'c1',
      name: 'Grace',
      timezone: 'UTC',
      cover_asset_id: 'm1',
      hero_asset_id: 'hero-1',
      hero_asset: { object_key: 'media/c1/image/hero', purpose: 'IMAGE', status: 'READY' },
      churchLanguages: [],
      serviceTimes: [],
    })
    db.mediaAsset.findFirst.mockResolvedValueOnce({ object_key: 'media/c1/image/abc' })

    const res = await GET_PUBLIC_CHURCH({ churchId: 'c1' })

    expect(res?.coverAssetId).toBe('m1')
    expect(res?.coverUrl).toBe('https://cdn.test/media/c1/image/abc')
    expect(res?.heroAssetId).toBe('hero-1')
    expect(res?.heroUrl).toBe('https://cdn.test/media/c1/image/hero')
  })
})

describe('GET_HOME — MB-10 typed projection', () => {
  it('returns mainChurch/followedChurches and typed latest* arrays (no main/followed)', async () => {
    db.userChurch.findMany.mockResolvedValueOnce([
      { is_main: true, is_followed: false, church_id: 'c1' },
      { is_main: false, is_followed: true, church_id: 'c2' },
    ])
    db.church.findFirst.mockResolvedValueOnce({
      id: 'c1',
      name: 'Main',
      timezone: 'UTC',
      churchLanguages: [],
      serviceTimes: [],
      cover_asset_id: null,
    })
    db.$transaction.mockImplementation(async (arg: unknown) =>
      Array.isArray(arg) ? Promise.all(arg) : arg,
    )
    db.prayer.count.mockResolvedValueOnce(1)
    db.prayer.findMany.mockResolvedValueOnce([
      {
        id: 'p1',
        slug: 'prayer',
        church_id: 'c1',
        church: { name: 'Main' },
        published_at: new Date(),
        published_version_id: 'v1',
      },
    ])
    db.prayerVersion.findMany.mockResolvedValueOnce([
      {
        id: 'v1',
        title: 'Prayer',
        body: 'Amen',
        language_code: 'en',
        selected_audio: null,
        pastor: { id: 'pa1', name: 'Pastor' },
      },
    ])
    db.event.count.mockResolvedValueOnce(0)
    db.event.findMany.mockResolvedValueOnce([])
    db.announcement.count.mockResolvedValueOnce(0)
    db.announcement.findMany.mockResolvedValueOnce([])
    db.church.findMany.mockResolvedValueOnce([
      {
        id: 'c2',
        name: 'Two',
        denomination: null,
        address: null,
        cover_asset_id: null,
        latitude: null,
        longitude: null,
      },
    ])

    const res = await GET_HOME({ userId: 'u1' })

    expect(Object.keys(res).sort()).toEqual([
      'followedChurches',
      'latestAnnouncements',
      'latestEvents',
      'latestPrayers',
      'mainChurch',
    ])
    expect(res).not.toHaveProperty('main')
    expect(res).not.toHaveProperty('followed')
    expect(res.mainChurch?.id).toBe('c1')
    expect(res.followedChurches[0].id).toBe('c2')
    expect(res.latestPrayers[0].version.title).toBe('Prayer')
    expect(res.latestEvents).toEqual([])
    expect(res.latestAnnouncements).toEqual([])
  })

  it('keeps mainChurch null for follows-only users and loads followed prayers', async () => {
    db.userChurch.findMany.mockResolvedValueOnce([
      { is_main: false, is_followed: true, church_id: 'c2' },
    ])
    db.prayer.findMany.mockResolvedValueOnce([
      {
        id: 'p2',
        slug: 'followed-prayer',
        church_id: 'c2',
        church: { name: 'Followed Church' },
        published_at: new Date('2026-10-15T06:00:00.000Z'),
        published_version_id: 'v2',
      },
    ])
    db.prayerVersion.findMany.mockResolvedValueOnce([
      {
        id: 'v2',
        version_number: 1,
        pastor_id: 'pa2',
        title: 'Followed prayer',
        introduction: null,
        body: 'Amen',
        language_code: 'et',
        pastor: { name: 'Pastor Two' },
        selected_audio: null,
      },
    ])
    db.church.findMany.mockResolvedValueOnce([
      {
        id: 'c2',
        name: 'Followed Church',
        denomination: null,
        address: null,
        cover_asset_id: null,
        latitude: null,
        longitude: null,
      },
    ])

    const res = await GET_HOME({ userId: 'u2' })

    expect(res.mainChurch).toBeNull()
    expect(res.latestPrayers[0]).toMatchObject({
      churchId: 'c2',
      churchName: 'Followed Church',
      version: { pastorName: 'Pastor Two' },
    })
    expect(db.prayer.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ church_id: { in: ['c2'] } }),
      }),
    )
  })
})

describe('MB-11 — church summary coordinates', () => {
  const summaryRow = (over: Record<string, unknown> = {}) => ({
    id: 'c1',
    name: 'Grace',
    denomination: null,
    address: { city: 'Tallinn' },
    cover_asset_id: null,
    latitude: 59.437,
    longitude: 24.7536,
    ...over,
  })

  const mockList = (rows: unknown[]) => {
    db.$transaction.mockImplementationOnce(async (arg: unknown) =>
      Array.isArray(arg) ? Promise.all(arg) : arg,
    )
    db.church.count.mockResolvedValueOnce(rows.length)
    db.church.findMany.mockResolvedValueOnce(rows)
  }

  it('serves coordinates when the church has a lat/lng pair', async () => {
    mockList([summaryRow()])

    const { result } = await LIST_PUBLIC_CHURCHES({ query: { page: 1, limit: 25 } })

    expect(result[0].coordinates).toEqual({ latitude: 59.437, longitude: 24.7536 })
  })

  it('serves coordinates: null when the church has none (both-or-neither rule)', async () => {
    mockList([
      summaryRow({ id: 'coords', latitude: 59.437, longitude: 24.7536 }),
      summaryRow({ id: 'no-coords', latitude: null, longitude: null }),
    ])

    const { result } = await LIST_PUBLIC_CHURCHES({ query: { page: 1, limit: 25 } })

    // the key is always present; the value is the honest state
    expect(result.every((c) => 'coordinates' in c)).toBe(true)
    expect(result.find((c) => c.id === 'no-coords')?.coordinates).toBeNull()
    expect(result.find((c) => c.id === 'coords')?.coordinates).toEqual({
      latitude: 59.437,
      longitude: 24.7536,
    })
  })

  it('home followed churches carry the same coordinates field', async () => {
    db.userChurch.findMany.mockResolvedValueOnce([
      { is_main: false, is_followed: true, church_id: 'c2' },
    ])
    // follows-only fixture: mainChurch stays null and the prayer feed reads followed churches
    db.prayer.findMany.mockResolvedValueOnce([])
    db.church.findMany.mockResolvedValueOnce([
      {
        id: 'c2',
        name: 'Two',
        denomination: null,
        address: null,
        cover_asset_id: null,
        latitude: 58.3776,
        longitude: 26.729,
      },
    ])

    const home = await GET_HOME({ userId: 'u1' })

    expect(home.followedChurches.every((c) => 'coordinates' in c)).toBe(true)
    expect(home.followedChurches[0].coordinates).toEqual({
      latitude: 58.3776,
      longitude: 26.729,
    })
  })
})

describe('GET_CHECK_IN_TODAY — per-user status for the church-local day', () => {
  afterEach(() => vi.useRealTimers())

  it("is true with the original time when today's row exists, using the same dedupe key as the write", async () => {
    vi.setSystemTime(new Date('2026-01-01T12:00:00.000Z'))
    db.church.findFirst.mockResolvedValue({ id: 'c1', timezone: 'UTC' })
    db.checkIn.findFirst.mockClear()
    db.checkIn.findFirst.mockResolvedValue({ occurred_at: new Date('2026-01-01T08:30:00Z') })
    const res = await GET_CHECK_IN_TODAY({ churchId: 'c1', userId: 'u1' })
    expect(res).toEqual({
      checkedIn: true,
      localDate: '2026-01-01',
      occurredAt: '2026-01-01T08:30:00.000Z',
    })
    expect(db.checkIn.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { dedupe_key: 'u1:c1:2026-01-01' } }),
    )
  })

  it('is false (null time) when the user has not checked in today', async () => {
    vi.setSystemTime(new Date('2026-01-01T12:00:00.000Z'))
    db.church.findFirst.mockResolvedValue({ id: 'c1', timezone: 'UTC' })
    db.checkIn.findFirst.mockResolvedValue(null)
    expect(await GET_CHECK_IN_TODAY({ churchId: 'c1', userId: 'u1' })).toEqual({
      checkedIn: false,
      localDate: '2026-01-01',
      occurredAt: null,
    })
  })

  it('"today" is the church-local day: 23:30 UTC is already tomorrow in Tallinn, so yesterday\'s row does not count', async () => {
    vi.setSystemTime(new Date('2026-01-01T23:30:00.000Z'))
    db.church.findFirst.mockResolvedValue({ id: 'c1', timezone: 'Europe/Tallinn' })
    db.checkIn.findFirst.mockClear()
    db.checkIn.findFirst.mockResolvedValue(null)
    const res = await GET_CHECK_IN_TODAY({ churchId: 'c1', userId: 'u1' })
    expect(res.localDate).toBe('2026-01-02')
    expect(db.checkIn.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { dedupe_key: 'u1:c1:2026-01-02' } }),
    )
  })

  it('only answers for the given user: the key carries the user id', async () => {
    vi.setSystemTime(new Date('2026-01-01T12:00:00.000Z'))
    db.church.findFirst.mockResolvedValue({ id: 'c1', timezone: 'UTC' })
    db.checkIn.findFirst.mockClear()
    db.checkIn.findFirst.mockResolvedValue(null)
    await GET_CHECK_IN_TODAY({ churchId: 'c1', userId: 'someone-else' })
    expect(db.checkIn.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { dedupe_key: 'someone-else:c1:2026-01-01' } }),
    )
  })

  it('404 for a church that is not approved', async () => {
    db.church.findFirst.mockResolvedValue(null)
    await expect(GET_CHECK_IN_TODAY({ churchId: 'nope', userId: 'u1' })).rejects.toMatchObject({
      code: 404,
    })
  })
})

describe('GET_NOTIFICATION_RECIPIENTS', () => {
  it('skips demo and placeholder addresses in the audience filter', async () => {
    db.userChurch.findMany.mockResolvedValueOnce([])

    await GET_NOTIFICATION_RECIPIENTS({ churchId: 'c1' })

    const where = db.userChurch.findMany.mock.calls[0][0].where
    expect(where.user.NOT).toEqual(NOT_TEST_EMAIL)
    expect(where.user.status).toBe('active')
  })
})
