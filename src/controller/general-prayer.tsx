import { Prisma } from '@prisma/client'
import { GeneralError } from '@/utils/general-error'
import { auditPayload } from '@/utils/audit'
import { db } from '@/utils/db-connection'
import { sanitizePrayerRichText } from '@/utils/sanitize-prayer-rich-text'
import { generatedAudioDurationSeconds, prayerDurationMinutes } from '@/utils/prayer-duration'
import { richTextToPlainText } from '@/utils/rich-text-plain'
import { cycleDayFor, nextSendAt, todayInTallinn } from '@/utils/general-prayer-cycle'
import { dbTransaction } from '@/utils/db-transaction'
import { S3_PUBLIC_URL } from '@/providers/s3'
import { GET_AVAILABLE_LANGUAGE_CODES } from '@/providers/church'
import {
  LIST_ACTIVE_CYCLE_POSITIONS,
  DELETE_GENERAL_PRAYER_POSITION,
  GENERAL_PRAYER_SLUG_EXISTS,
  GET_GENERAL_PRAYER_SLUG_AT_SEQUENCE,
  CREATE_GENERAL_PRAYER,
  GET_LATEST_GENERAL_PRAYER_POSITION,
  ENQUEUE_GENERAL_PRAYER_AUDIO_JOB,
  GET_GENERAL_PRAYER_BY_ID,
  LIST_ACTIVE_GENERAL_PRAYERS,
  LIST_GENERAL_PRAYERS,
  LIST_GENERAL_PRAYERS_AT_SEQUENCE,
  LIST_GENERAL_PRAYERS_BY_SLUG,
  UPDATE_GENERAL_PRAYER,
  type GeneralPrayerRow,
} from '@/providers/general-prayer'
import { pickGeneralPrayerRow } from '@/utils/general-prayer-language'
import type {
  GeneralPrayerCreate,
  GeneralPrayerListQuery,
  GeneralPrayerOutput,
  GeneralPrayerSiteOutput,
  GeneralPrayerUpdate,
  MobileGeneralPrayer,
  MobileMyGeneralPrayers,
} from '@/models/general-prayer'

/*
 * General Prayer business logic (GP-API-02/04, GP-SITE-01/02, GP-MOB-01/02).
 *
 * Two audiences read the same rows:
 *   - staff, through the central admin screens, editing copy and audio;
 *   - everyone, through the public page and the mobile contract, reading the
 *     prayer this date maps to.
 *
 * Rules that matter:
 *   - `sequence` is the cycle position, set at create. It moves only when an
 *     earlier position is deleted (later positions close the gap). The slug
 *     never changes after create. The daily send maps a date to the Nth active
 *     position. Every language version of one prayer shares `sequence` and
 *     `slug`; readers pick their language and fall back to Estonian (D-GP-11).
 *   - `body` is sanitised on WRITE (never trust the editor) and again on READ
 *     (rows can predate a sanitiser change).
 *   - a stale editor save is a 409, never a silent overwrite.
 */

const RESOURCE = 'general_prayer'

const notFound = () =>
  new GeneralError({
    code: 404,
    error: 'NOT_FOUND',
    error_code: 'RESOURCE_NOT_FOUND',
    details: 'General prayer not found.',
  })

const stale = () =>
  new GeneralError({
    code: 409,
    error: 'CONFLICT',
    error_code: 'STALE_VERSION',
    details: 'This prayer has changed. Refresh and try again.',
  })

const sequenceTaken = () =>
  new GeneralError({
    code: 409,
    error: 'CONFLICT',
    error_code: 'SEQUENCE_TAKEN',
    details: 'A prayer in this language already holds that cycle position.',
    fields: {
      sequence: 'Already used for this language.',
      languageCode: 'Already used at this position.',
    },
  })

const audioInProgress = () =>
  new GeneralError({
    code: 409,
    error: 'CONFLICT',
    error_code: 'AUDIO_GENERATING',
    details: 'Audio is already being generated for this prayer.',
  })

const unknownLanguage = () =>
  new GeneralError({
    code: 422,
    error: 'VALIDATION_ERROR',
    error_code: 'UNKNOWN_LANGUAGE',
    details: 'Unknown or disabled language.',
    fields: { languageCode: 'Unknown or disabled.' },
  })

/** `CHAR(5)` columns come back space-padded; DTOs never carry the padding. */
const language = (code: string) => code.trim()

const audioUrlFor = (row: GeneralPrayerRow): string | null => {
  if (row.audio_status !== 'READY') return null
  if (!row.audio_asset || row.audio_asset.status !== 'READY') return null
  return S3_PUBLIC_URL({ key: row.audio_asset.object_key })
}

const durationFor = (row: GeneralPrayerRow): number | null => {
  if (!audioUrlFor(row)) return null
  return generatedAudioDurationSeconds(row.audio_asset?.byte_size)
}

const toOutput = (row: GeneralPrayerRow): GeneralPrayerOutput => ({
  id: row.id,
  slug: row.slug,
  sequence: row.sequence,
  title: row.title,
  introduction: row.introduction ? sanitizePrayerRichText(row.introduction) || null : null,
  body: sanitizePrayerRichText(row.body),
  verse: row.verse,
  verseReference: row.verse_reference,
  liturgicalNote: row.liturgical_note,
  references: row.references,
  languageCode: language(row.language_code),
  audioStatus: row.audio_status,
  audioAssetId: row.audio_asset_id,
  providerRequestId: row.provider_request_id,
  audioErrorCode: row.last_error_code,
  audioGeneratedAt: row.audio_generated_at ? row.audio_generated_at.toISOString() : null,
  isActive: row.is_active,
  version: row.version,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at ? row.updated_at.toISOString() : null,
})

const toSiteOutput = (row: GeneralPrayerRow): GeneralPrayerSiteOutput => ({
  slug: row.slug,
  sequence: row.sequence,
  title: row.title,
  introduction: row.introduction ? sanitizePrayerRichText(row.introduction) || null : null,
  body: sanitizePrayerRichText(row.body),
  verse: row.verse,
  verseReference: row.verse_reference,
  liturgicalNote: row.liturgical_note,
  references: row.references,
  languageCode: language(row.language_code),
  audioUrl: audioUrlFor(row),
  durationSeconds: durationFor(row),
})

const plainTextFields = (site: GeneralPrayerSiteOutput) => ({
  bodyText: richTextToPlainText(site.body),
  introductionText: site.introduction ? richTextToPlainText(site.introduction) || null : null,
})

/** Sanitised copy for a write. Empty string becomes null so the field is truly absent. */
const cleanCopy = (input: {
  title?: string
  introduction?: string | null
  verse?: string | null
  verseReference?: string | null
  liturgicalNote?: string | null
  references?: string | null
  body?: string
}) => {
  const optional = (value: string | null | undefined) => {
    if (value === undefined) return undefined
    if (value === null) return null
    const cleaned = sanitizePrayerRichText(value)
    return cleaned.length > 0 ? cleaned : null
  }
  return {
    ...(input.title !== undefined ? { title: input.title } : {}),
    introduction: optional(input.introduction),
    verse: optional(input.verse),
    verseReference: input.verseReference === undefined ? undefined : input.verseReference || null,
    liturgicalNote: input.liturgicalNote === undefined ? undefined : input.liturgicalNote || null,
    references: input.references === undefined ? undefined : input.references || null,
    ...(input.body !== undefined ? { body: sanitizePrayerRichText(input.body) } : {}),
  }
}

const requireLanguage = async (code: string) => {
  const available = await GET_AVAILABLE_LANGUAGE_CODES({ codes: [code] })
  const known = Array.from(available).some((candidate) => candidate.trim() === code.trim())
  if (!known) throw unknownLanguage()
}

export const listGeneralPrayers = async ({
  query,
}: {
  query: GeneralPrayerListQuery
}): Promise<{
  result: GeneralPrayerOutput[]
  total: number
  cycleLength: number
  latest: { sequence: number; languages: string[] } | null
  /** Today's cycle position, computed here: the anchor is server configuration the browser cannot read. */
  today: { sequence: number; dateISO: string } | null
}> => {
  const [{ result, total }, positions, latest] = await Promise.all([
    LIST_GENERAL_PRAYERS({
      page: query.page,
      limit: query.limit,
      search: query.search,
      isActive: query.isActive,
      languageCode: query.languageCode,
      orderDirection: query.orderDirection,
    }),
    LIST_ACTIVE_CYCLE_POSITIONS(),
    GET_LATEST_GENERAL_PRAYER_POSITION(),
  ])
  const { dateISO } = todayInTallinn()
  const day = cycleDayFor(dateISO, positions)
  const today = day ? { sequence: day.position, dateISO } : null
  return { result: result.map(toOutput), total, cycleLength: positions.length, latest, today }
}

export const getGeneralPrayer = async ({
  generalPrayerId,
}: {
  generalPrayerId: string
}): Promise<GeneralPrayerOutput> => {
  const row = await GET_GENERAL_PRAYER_BY_ID({ generalPrayerId })
  if (!row) throw notFound()
  return toOutput(row)
}

/** Siblings at the position share one slug; a new position takes paivapalve-<n>, or paivapalve-<n>-<k> (k from 2) when a shifted prayer already owns it. Never regenerated. */
const slugForPosition = async (sequence: number) => {
  const shared = await GET_GENERAL_PRAYER_SLUG_AT_SEQUENCE({ sequence })
  if (shared) return shared
  const base = `paivapalve-${sequence}`
  let candidate = base
  for (let k = 2; await GENERAL_PRAYER_SLUG_EXISTS({ slug: candidate }); k += 1) {
    candidate = `${base}-${k}`
  }
  return candidate
}

export const createGeneralPrayer = async ({
  userId,
  input,
  requestId,
}: {
  userId: string
  input: GeneralPrayerCreate
  requestId: string
}): Promise<GeneralPrayerOutput> => {
  await requireLanguage(input.languageCode)
  const copy = cleanCopy(input)
  if (!copy.body || copy.body.length === 0) {
    throw new GeneralError({
      code: 422,
      error: 'VALIDATION_ERROR',
      error_code: 'BODY_REQUIRED',
      details: 'Prayer text is required.',
      fields: { body: 'Required.' },
    })
  }

  try {
    const slug = await slugForPosition(input.sequence)
    const row = await CREATE_GENERAL_PRAYER({
      slug,
      sequence: input.sequence,
      title: input.title,
      introduction: copy.introduction ?? null,
      body: copy.body,
      verse: copy.verse ?? null,
      verse_reference: copy.verseReference ?? null,
      liturgical_note: copy.liturgicalNote ?? null,
      references: copy.references ?? null,
      language_code: input.languageCode.trim(),
      is_active: input.isActive ?? true,
      created_by: userId,
    })
    await db.auditLog.create({
      data: auditPayload({
        actorId: userId,
        action: `${RESOURCE}.create`,
        resourceType: RESOURCE,
        resourceId: row.id,
        outcome: 'success',
        requestId,
      }),
    })
    return toOutput(row)
  } catch (error) {
    // Unique sequence/slug. Prisma has no typed error class here (driver adapters).
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw sequenceTaken()
    }
    throw error
  }
}

/**
 * Delete every language row at the position of `generalPrayerId`; later
 * positions move up one so the cycle keeps no gap. Slugs are untouched.
 */
export const deleteGeneralPrayerPosition = async ({
  userId,
  generalPrayerId,
  requestId,
}: {
  userId: string
  generalPrayerId: string
  requestId: string
}): Promise<{ sequence: number; deletedIds: string[] }> =>
  dbTransaction(async (tx) => {
    const deleted = await DELETE_GENERAL_PRAYER_POSITION({ generalPrayerId }, tx)
    if (!deleted) throw notFound()
    await tx.auditLog.createMany({
      data: deleted.deletedIds.map((id) =>
        auditPayload({
          actorId: userId,
          action: `${RESOURCE}.delete`,
          resourceType: RESOURCE,
          resourceId: id,
          outcome: 'success',
          requestId,
        }),
      ),
    })
    return deleted
  })

export const updateGeneralPrayer = async ({
  userId,
  generalPrayerId,
  input,
  requestId,
}: {
  userId: string
  generalPrayerId: string
  input: GeneralPrayerUpdate
  requestId: string
}): Promise<GeneralPrayerOutput> => {
  if (input.languageCode !== undefined) await requireLanguage(input.languageCode)
  const copy = cleanCopy(input)

  if (copy.body !== undefined && copy.body.length === 0) {
    throw new GeneralError({
      code: 422,
      error: 'VALIDATION_ERROR',
      error_code: 'BODY_REQUIRED',
      details: 'Prayer text is required.',
      fields: { body: 'Required.' },
    })
  }

  const current = await GET_GENERAL_PRAYER_BY_ID({ generalPrayerId })
  if (!current) throw notFound()

  // A text edit makes the existing narration wrong (it reads the OLD words), so
  // the audio goes back to QUEUED and a fresh job is enqueued: the public page
  // falls back to text until the new file is READY, and the next cycle turn of
  // this prayer already has the right voice.
  const bodyChanged = copy.body !== undefined && copy.body !== current.body

  let row: GeneralPrayerRow | null
  try {
    row = await UPDATE_GENERAL_PRAYER({
      generalPrayerId,
      expectedVersion: input.version,
      data: {
        ...(copy.title !== undefined ? { title: copy.title } : {}),
        ...(copy.introduction !== undefined ? { introduction: copy.introduction } : {}),
        ...(copy.verse !== undefined ? { verse: copy.verse } : {}),
        ...(copy.verseReference !== undefined ? { verse_reference: copy.verseReference } : {}),
        ...(copy.liturgicalNote !== undefined ? { liturgical_note: copy.liturgicalNote } : {}),
        ...(copy.references !== undefined ? { references: copy.references } : {}),
        ...(copy.body !== undefined
          ? {
              body: copy.body,
              ...(bodyChanged ? { audio_status: 'QUEUED' as const, last_error_code: null } : {}),
            }
          : {}),
        ...(input.languageCode !== undefined ? { language_code: input.languageCode.trim() } : {}),
        ...(input.isActive !== undefined ? { is_active: input.isActive } : {}),
      },
    })
  } catch (error) {
    // A language change can collide with an existing translation at the position.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw sequenceTaken()
    }
    throw error
  }
  if (!row) throw stale()

  if (bodyChanged) {
    // Dedupe key ends in the new version, so this is one job per edit and never
    // a duplicate of the one an admin may have clicked before saving.
    await ENQUEUE_GENERAL_PRAYER_AUDIO_JOB({ generalPrayerId, version: row.version })
  }

  await db.auditLog.create({
    data: auditPayload({
      actorId: userId,
      action: `${RESOURCE}.update`,
      resourceType: RESOURCE,
      resourceId: generalPrayerId,
      outcome: 'success',
      requestId,
    }),
  })
  return toOutput(row)
}

/**
 * POST audio: enqueue one `general_prayer.audio` row.
 *
 * Allowed from QUEUED / FAILED / READY (regeneration replaces the asset), never
 * while a generation is in flight.
 */
export const enqueueGeneralPrayerAudio = async ({
  generalPrayerId,
}: {
  generalPrayerId: string
}): Promise<GeneralPrayerOutput> => {
  const row = await GET_GENERAL_PRAYER_BY_ID({ generalPrayerId })
  if (!row) throw notFound()
  if (row.audio_status === 'GENERATING') throw audioInProgress()

  await ENQUEUE_GENERAL_PRAYER_AUDIO_JOB({ generalPrayerId, version: row.version })
  const updated = await GET_GENERAL_PRAYER_BY_ID({ generalPrayerId })
  return toOutput(updated ?? row)
}

/**
 * Public detail by slug; an inactive prayer is not addressable. The slug is
 * shared by every language version, so the reader's language picks the row and
 * Estonian is the fallback.
 */
export const getGeneralPrayerBySlug = async ({
  slug,
  languageCode,
}: {
  slug: string
  languageCode: string
}): Promise<GeneralPrayerSiteOutput | null> => {
  const rows = await LIST_GENERAL_PRAYERS_BY_SLUG({ slug })
  const row = pickGeneralPrayerRow(rows, languageCode)
  return row ? toSiteOutput(row) : null
}

/** Cycle index in cycle order, one entry per position, in the reader's language. */
export const listGeneralPrayerCycle = async ({
  languageCode,
}: {
  languageCode: string
}): Promise<{
  cycle: GeneralPrayerSiteOutput[]
  todaySequence: number | null
}> => {
  const rows = await LIST_ACTIVE_GENERAL_PRAYERS()
  if (rows.length === 0) return { cycle: [], todaySequence: null }

  // Rows arrive sequence-sorted, so the Map keeps cycle order without a sort.
  const bySequence = new Map<number, GeneralPrayerRow[]>()
  for (const row of rows) {
    const bucket = bySequence.get(row.sequence)
    if (bucket) bucket.push(row)
    else bySequence.set(row.sequence, [row])
  }

  const cycle: GeneralPrayerSiteOutput[] = []
  for (const bucket of Array.from(bySequence.values())) {
    const picked = pickGeneralPrayerRow(bucket, languageCode)
    if (picked) cycle.push(toSiteOutput(picked))
  }
  if (cycle.length === 0) return { cycle: [], todaySequence: null }

  const { dateISO } = todayInTallinn()
  const day = cycleDayFor(dateISO, Array.from(bySequence.keys()))
  return { cycle, todaySequence: day?.position ?? null }
}

/** The prayer the daily send delivers on `dateISO`, or null when the cycle is empty. */
export const getGeneralPrayerForDate = async ({
  dateISO,
  languageCode,
}: {
  dateISO: string
  languageCode: string
}): Promise<{ row: GeneralPrayerSiteOutput; sequence: number; count: number } | null> => {
  const positions = await LIST_ACTIVE_CYCLE_POSITIONS()
  const day = cycleDayFor(dateISO, positions)
  if (!day) return null
  const rows = await LIST_GENERAL_PRAYERS_AT_SEQUENCE({ sequence: day.position })
  const row = pickGeneralPrayerRow(rows, languageCode)
  return row ? { row: toSiteOutput(row), sequence: day.day, count: positions.length } : null
}

/** Mobile contract payload for a date (GP-MOB-01). */
export const getMobileGeneralPrayer = async ({
  dateISO,
  languageCode,
}: {
  dateISO: string
  languageCode: string
}): Promise<MobileGeneralPrayer | null> => {
  const today = await getGeneralPrayerForDate({ dateISO, languageCode })
  if (!today) return null
  return {
    date: dateISO,
    ...today.row,
    ...plainTextFields(today.row),
    sequence: today.sequence,
    position: today.row.sequence,
    cycleLength: today.count,
    nextResetAt: nextSendAt().toISOString(),
  }
}

/** Mobile deep link from an older push/email (GP-MOB-02). */
export const getMobileGeneralPrayerBySlug = async ({
  slug,
  languageCode,
}: {
  slug: string
  languageCode: string
}): Promise<MobileGeneralPrayer | null> => {
  const rows = await LIST_GENERAL_PRAYERS_BY_SLUG({ slug })
  const row = pickGeneralPrayerRow(rows, languageCode)
  if (!row) return null
  const { dateISO } = todayInTallinn()
  const positions = await LIST_ACTIVE_CYCLE_POSITIONS()
  const sequence = cycleDayFor(dateISO, positions)?.day ?? row.sequence
  const site = toSiteOutput(row)
  return {
    date: dateISO,
    ...site,
    ...plainTextFields(site),
    // A row has a sequence; the cycle position for TODAY may differ from the
    // slug's own position after a wrap, so the day's position wins.
    sequence,
    position: row.sequence,
    cycleLength: positions.length,
    nextResetAt: nextSendAt().toISOString(),
  }
}

const EXCERPT_CHARS = 200

/**
 * One page of the cycle in `language`, plus today's prayer when it is in that
 * language. The cycle is at most 365 rows and already cached for the site, so
 * it is filtered and sliced in memory.
 */
export const listMobileGeneralPrayers = async ({
  language: lang,
  page,
  limit,
  dateISO,
}: {
  language: string
  page: number
  limit: number
  dateISO: string
}): Promise<MobileMyGeneralPrayers> => {
  const [rows, today] = await Promise.all([
    LIST_ACTIVE_GENERAL_PRAYERS(),
    getMobileGeneralPrayer({ dateISO, languageCode: lang }),
  ])
  const matching = rows.filter((row) => language(row.language_code).toLowerCase() === lang)
  return {
    language: lang,
    today: today && today.languageCode.toLowerCase() === lang ? today : null,
    // Positions, not rows: every translation of a prayer shares one position.
    cycleLength: new Set(rows.map((row) => row.sequence)).size,
    total: matching.length,
    page,
    limit,
    items: matching.slice((page - 1) * limit, page * limit).map((row) => {
      const text = richTextToPlainText(row.body).replace(/\s+/g, ' ')
      const durationSeconds = durationFor(row)
      return {
        slug: row.slug,
        sequence: row.sequence,
        title: row.title,
        excerpt: text.length > EXCERPT_CHARS ? `${text.slice(0, EXCERPT_CHARS - 1)}…` : text,
        durationSeconds,
        minutes: prayerDurationMinutes(row.body, durationSeconds),
      }
    }),
  }
}
