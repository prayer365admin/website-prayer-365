import { Prisma } from '@prisma/client'
import { unstable_cache } from 'next/cache'
import { db } from '@/utils/db-connection'
import { withDbRetry } from '@/utils/db-resilience'
import { SITE_PUBLIC_REVALIDATE_SECONDS, SITE_PUBLIC_TAG } from '@/utils/site-cache-tags'

/*
 * General Prayer data adapter (GP-API-01). All Prisma access for the platform
 * daily-prayer content lives here — the controller owns validation, slug
 * generation and sanitisation, this file only moves rows.
 *
 * There is no tenancy filter: general prayers are platform content, not church
 * content (D-GP-6). Authorization is the route scope; the audience does not
 * narrow what a row IS.
 */

/** Public read projection: the audio asset's storage key + size feed the URL/duration. */
const ROW_SELECT = {
  id: true,
  slug: true,
  sequence: true,
  title: true,
  introduction: true,
  body: true,
  verse: true,
  verse_reference: true,
  liturgical_note: true,
  references: true,
  language_code: true,
  audio_status: true,
  audio_asset_id: true,
  provider_request_id: true,
  last_error_code: true,
  audio_generated_at: true,
  is_active: true,
  version: true,
  created_at: true,
  updated_at: true,
  audio_asset: { select: { object_key: true, byte_size: true, status: true } },
} satisfies Prisma.GeneralPrayerSelect

type RawRow = Prisma.GeneralPrayerGetPayload<{ select: typeof ROW_SELECT }>

/**
 * Row as the app sees it. `byte_size` is a Prisma `BigInt`, which JSON cannot
 * serialize — so the value is narrowed once here, at the provider boundary.
 * That also keeps the row cacheable (`unstable_cache` stores JSON).
 */
export type GeneralPrayerRow = Omit<RawRow, 'audio_asset'> & {
  audio_asset: { object_key: string; byte_size: number; status: string } | null
}

const toRow = (row: RawRow): GeneralPrayerRow => ({
  ...row,
  audio_asset: row.audio_asset
    ? {
        object_key: row.audio_asset.object_key,
        byte_size: Number(row.audio_asset.byte_size),
        status: row.audio_asset.status,
      }
    : null,
})

export const LIST_GENERAL_PRAYERS = async ({
  page,
  limit,
  search,
  isActive,
  languageCode,
  orderDirection = 'asc',
}: {
  page: number
  limit: number
  search?: string
  isActive?: boolean
  languageCode?: string
  orderDirection?: 'asc' | 'desc'
}): Promise<{ result: GeneralPrayerRow[]; total: number }> => {
  const where: Prisma.GeneralPrayerWhereInput = {
    ...(isActive === undefined ? {} : { is_active: isActive }),
    ...(languageCode === undefined ? {} : { language_code: languageCode }),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { body: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  }
  // Pages count cycle positions, so one prayer's translations never split across pages.
  const groups = await db.generalPrayer.groupBy({
    by: ['sequence'],
    where,
    orderBy: { sequence: orderDirection },
  })
  const sequences = groups.slice((page - 1) * limit, page * limit).map((group) => group.sequence)
  if (sequences.length === 0) return { result: [], total: groups.length }
  const rows = await db.generalPrayer.findMany({
    where: { AND: [where, { sequence: { in: sequences } }] },
    orderBy: [{ sequence: orderDirection }, { language_code: 'asc' }],
    select: ROW_SELECT,
  })
  return { result: rows.map(toRow), total: groups.length }
}

export const GET_GENERAL_PRAYER_BY_ID = async ({
  generalPrayerId,
}: {
  generalPrayerId: string
}): Promise<GeneralPrayerRow | null> => {
  const row = await db.generalPrayer.findUnique({
    where: { id: generalPrayerId },
    select: ROW_SELECT,
  })
  return row ? toRow(row) : null
}

/**
 * Cycle resolution: the active rows of every language at a position, so the
 * caller can pick the reader's language and fall back to Estonian.
 */
export const LIST_GENERAL_PRAYERS_AT_SEQUENCE = async ({
  sequence,
}: {
  sequence: number
}): Promise<GeneralPrayerRow[]> => {
  const rows = await db.generalPrayer.findMany({
    where: { sequence, is_active: true },
    orderBy: [{ language_code: 'asc' }],
    select: ROW_SELECT,
  })
  return rows.map(toRow)
}

/**
 * Public read: an inactive prayer is not addressable (404), never a hidden 200.
 * Cached like the rest of the public site content — every visitor sees the same
 * rows, and an admin write invalidates `SITE_PUBLIC_TAG`.
 */
export const LIST_GENERAL_PRAYERS_BY_SLUG = unstable_cache(
  withDbRetry(async ({ slug }: { slug: string }): Promise<GeneralPrayerRow[]> => {
    const rows = await db.generalPrayer.findMany({
      where: { slug, is_active: true },
      orderBy: [{ language_code: 'asc' }],
      select: ROW_SELECT,
    })
    return rows.map(toRow)
  }),
  ['site-general-prayers-by-slug'],
  { revalidate: SITE_PUBLIC_REVALIDATE_SECONDS, tags: [SITE_PUBLIC_TAG] },
)

export const LIST_ACTIVE_GENERAL_PRAYERS = unstable_cache(
  withDbRetry(async (): Promise<GeneralPrayerRow[]> => {
    const rows = await db.generalPrayer.findMany({
      where: { is_active: true },
      orderBy: [{ sequence: 'asc' }, { language_code: 'asc' }],
      select: ROW_SELECT,
    })
    return rows.map(toRow)
  }),
  ['site-general-prayers'],
  { revalidate: SITE_PUBLIC_REVALIDATE_SECONDS, tags: [SITE_PUBLIC_TAG] },
)

/**
 * The distinct active cycle positions in ascending order. The cycle length is
 * its `.length`: one position carries several language rows, so counting rows
 * would make the cycle longer than the content. The date maps to the Nth entry,
 * so an inactive position never leaves an empty day.
 */
export const LIST_ACTIVE_CYCLE_POSITIONS = async (): Promise<number[]> =>
  (
    await db.generalPrayer.findMany({
      where: { is_active: true },
      distinct: ['sequence'],
      orderBy: { sequence: 'asc' },
      select: { sequence: true },
    })
  ).map((row) => row.sequence)

/**
 * The highest cycle position that holds any row (active or not) and the
 * languages already written for it. The create form offers "next position" and
 * "same as latest" from this, so an admin appending a prayer or its translation
 * does not have to count rows.
 */
export const GET_LATEST_GENERAL_PRAYER_POSITION = async (): Promise<{
  sequence: number
  languages: string[]
} | null> => {
  const { _max } = await db.generalPrayer.aggregate({ _max: { sequence: true } })
  if (_max.sequence === null) return null
  const rows = await db.generalPrayer.findMany({
    where: { sequence: _max.sequence },
    orderBy: { language_code: 'asc' },
    select: { language_code: true },
  })
  return { sequence: _max.sequence, languages: rows.map((row) => row.language_code.trim()) }
}

export const CREATE_GENERAL_PRAYER = async (
  data: Prisma.GeneralPrayerUncheckedCreateInput,
): Promise<GeneralPrayerRow> => toRow(await db.generalPrayer.create({ data, select: ROW_SELECT }))

/** The slug shared by the rows at a position, or null when the position is empty. */
export const GET_GENERAL_PRAYER_SLUG_AT_SEQUENCE = async ({
  sequence,
}: {
  sequence: number
}): Promise<string | null> =>
  (await db.generalPrayer.findFirst({ where: { sequence }, select: { slug: true } }))?.slug ?? null

export const GENERAL_PRAYER_SLUG_EXISTS = async ({ slug }: { slug: string }): Promise<boolean> =>
  (await db.generalPrayer.count({ where: { slug } })) > 0

/**
 * Delete every language row at the position of `generalPrayerId`, then move each
 * later position up by one so the cycle stays 1..N. Slugs are not touched: public
 * links keep pointing at the same prayer. The table lock serialises concurrent
 * deletes and creates so two writers never renumber the same rows.
 */
export const DELETE_GENERAL_PRAYER_POSITION = async (
  { generalPrayerId }: { generalPrayerId: string },
  tx: Prisma.TransactionClient,
): Promise<{ sequence: number; deletedIds: string[] } | null> => {
  await tx.$executeRaw`LOCK TABLE "general_prayers" IN SHARE ROW EXCLUSIVE MODE`
  const target = await tx.generalPrayer.findUnique({
    where: { id: generalPrayerId },
    select: { sequence: true },
  })
  if (!target) return null
  const doomed = await tx.generalPrayer.findMany({
    where: { sequence: target.sequence },
    select: { id: true },
  })
  await tx.generalPrayer.deleteMany({ where: { sequence: target.sequence } })
  // Two statements: a single `sequence - 1` UPDATE can hit the (sequence,
  // language_code) unique index mid-statement (checked per row). `version` and
  // `updated_at` stay: a position shift is not a content edit, so an open
  // editor gets no 409 and the audio dedupe key does not change.
  await tx.$executeRaw`UPDATE "general_prayers" SET "sequence" = 1 - "sequence" WHERE "sequence" > ${target.sequence}`
  await tx.$executeRaw`UPDATE "general_prayers" SET "sequence" = -"sequence" WHERE "sequence" < 0`
  return { sequence: target.sequence, deletedIds: doomed.map((row) => row.id) }
}

/**
 * Optimistic update: the row only moves when `version` still matches, so a
 * stale editor cannot overwrite someone else's save. Returns the new row, or
 * null when the version was stale (the caller answers 409).
 */
export const UPDATE_GENERAL_PRAYER = async ({
  generalPrayerId,
  expectedVersion,
  data,
}: {
  generalPrayerId: string
  expectedVersion: number
  data: Prisma.GeneralPrayerUncheckedUpdateInput
}): Promise<GeneralPrayerRow | null> => {
  const updated = await db.generalPrayer.updateMany({
    where: { id: generalPrayerId, version: expectedVersion },
    data: { ...data, version: { increment: 1 }, updated_at: new Date() },
  })
  if (updated.count === 0) return null
  return GET_GENERAL_PRAYER_BY_ID({ generalPrayerId })
}

/**
 * Audio lifecycle write. `GENERATING` is entered only from a non-generating
 * state, so two workers cannot both synthesize the same prayer.
 */
export const SET_GENERAL_PRAYER_AUDIO = async ({
  generalPrayerId,
  status,
  assetId,
  providerRequestId,
  generatedAt,
  errorCode,
}: {
  generalPrayerId: string
  status: 'QUEUED' | 'GENERATING' | 'READY' | 'FAILED'
  assetId?: string | null
  providerRequestId?: string | null
  generatedAt?: Date | null
  errorCode?: string | null
}) => {
  const data: Prisma.GeneralPrayerUncheckedUpdateInput = {
    audio_status: status,
    updated_at: new Date(),
    ...(assetId !== undefined ? { audio_asset_id: assetId } : {}),
    ...(providerRequestId !== undefined ? { provider_request_id: providerRequestId } : {}),
    ...(generatedAt !== undefined ? { audio_generated_at: generatedAt } : {}),
    ...(errorCode !== undefined ? { last_error_code: errorCode } : {}),
  }
  if (status === 'GENERATING') {
    return db.generalPrayer.updateMany({
      where: { id: generalPrayerId, audio_status: { not: 'GENERATING' } },
      data,
    })
  }
  return db.generalPrayer.updateMany({ where: { id: generalPrayerId }, data })
}

/**
 * One audio job per content version: the dedupe key ends in the row version, so
 * a double click on "Generate" is absorbed, and an edit (version bump) allows a
 * new generation for the new text.
 */
export const ENQUEUE_GENERAL_PRAYER_AUDIO_JOB = async ({
  generalPrayerId,
  version,
}: {
  generalPrayerId: string
  version: number
}) => {
  const dedupeKey = `general_prayer.audio:${generalPrayerId}:${version}`
  /*
   * A FAILED job keeps its version-keyed dedupe row, so a retry click would be
   * silently absorbed by skipDuplicates: the API answers "queued" and nothing
   * ever runs. Reset that terminal row instead (a PENDING/RUNNING one still
   * dedupes). Permanent failures such as TTS_NOT_CONFIGURED are exactly this case.
   */
  const retried = await db.outboxJob.updateMany({
    where: { dedupe_key: dedupeKey, state: 'FAILED' },
    data: {
      state: 'PENDING',
      attempts: 0,
      available_at: new Date(),
      lease_until: null,
      last_error_code: null,
    },
  })
  if (retried.count > 0) return retried

  return db.outboxJob.createMany({
    data: [
      {
        kind: 'general_prayer.audio',
        dedupe_key: dedupeKey,
        resource_id: generalPrayerId,
        payload: { version },
        available_at: new Date(),
      },
    ],
    skipDuplicates: true,
  })
}

/**
 * One send per calendar date, however often the sweep ticks: the unique dedupe
 * key is the guarantee, not the sweep's own "already exists" check.
 */
export const ENQUEUE_GENERAL_PRAYER_SEND_JOB = ({
  dateISO,
  generalPrayerId,
  availableAt,
}: {
  dateISO: string
  generalPrayerId: string
  availableAt: Date
}) =>
  db.outboxJob.createMany({
    data: [
      {
        kind: 'general_prayer.send',
        dedupe_key: `general_prayer.send:${dateISO}`,
        resource_id: generalPrayerId,
        payload: { date: dateISO },
        available_at: availableAt,
      },
    ],
    skipDuplicates: true,
  })
