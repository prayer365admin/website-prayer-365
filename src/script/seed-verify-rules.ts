import { SITE_LOCALES } from '@/config/site-locale'

/*
 * Pure demo-readiness rules — no database, no S3, no side effects, so they can be
 * unit tested and reused by any gate. Every rule corresponds to something a demo
 * visitor would notice as missing.
 */

export interface ChurchReadiness {
  name: string
  coverUrl: string | null
  galleryUrls: (string | null)[]
  serviceTimes: number
  events: number
  announcements: number
  pastors: number
}

export interface PrayerReadiness {
  church: string
  title: string
  published: boolean
  audioStatus: string | null
  audioUrl: string | null
}

export interface DemoExpectation {
  name: string
  prayerTitles: string[]
  galleryCount: number
}

export interface DemoReadiness {
  churches: ChurchReadiness[]
  prayers: PrayerReadiness[]
  expectations: DemoExpectation[]
  /** object key -> exists in the active bucket (empty map = check skipped) */
  objectStatus: Record<string, boolean>
}

export const findDemoProblems = (readiness: DemoReadiness): string[] => {
  const problems: string[] = []
  const byName = new Map(readiness.churches.map((c) => [c.name, c]))

  for (const expected of readiness.expectations) {
    const church = byName.get(expected.name)
    if (!church) {
      problems.push(`church missing from the database: ${expected.name}`)
      continue
    }
    if (!church.coverUrl) problems.push(`${expected.name}: no cover image`)
    if (church.galleryUrls.length < expected.galleryCount) {
      problems.push(
        `${expected.name}: gallery has ${church.galleryUrls.length}/${expected.galleryCount} images`,
      )
    }
    if (church.galleryUrls.some((url) => !url)) {
      problems.push(`${expected.name}: a gallery item has no image URL`)
    }
    if (church.serviceTimes === 0) problems.push(`${expected.name}: no service times`)
    if (church.pastors === 0) problems.push(`${expected.name}: no pastoral staff`)

    for (const title of expected.prayerTitles) {
      const prayer = readiness.prayers.find((p) => p.church === expected.name && p.title === title)
      if (!prayer) {
        problems.push(`${expected.name} / ${title}: prayer missing from the database`)
        continue
      }
      if (!prayer.published) problems.push(`${expected.name} / ${title}: not published`)
      if (prayer.audioStatus !== 'APPROVED') {
        problems.push(`${expected.name} / ${title}: audio status ${prayer.audioStatus ?? 'NONE'}`)
      }
      if (!prayer.audioUrl) {
        problems.push(`${expected.name} / ${title}: no audio URL`)
      } else if (!/^https?:\/\//.test(prayer.audioUrl)) {
        // The mobile app plays the served URL verbatim, so a relative path is
        // "no audio" there even though the website can serve it.
        problems.push(`${expected.name} / ${title}: audio URL is not absolute (${prayer.audioUrl})`)
      }
    }
  }

  for (const [key, exists] of Object.entries(readiness.objectStatus)) {
    if (!exists) problems.push(`media object missing in the bucket: ${key}`)
  }

  return problems
}

/** One seeded general prayer, as the gate reads it back. */
export interface GeneralPrayerReadiness {
  sequence: number
  slug: string
  bodyLength: number
  languageCode: string
  audioStatus: string
  isActive: boolean
}

/**
 * The 10 delivered cycle POSITIONS, the minimum the cycle is accepted with
 * (D-GP-4). The upper bound is deliberately NOT fixed: the client delivers more,
 * and `docs/new-feature/general-prayer.md` §5 requires that only the row count
 * changes — no code change — when they arrive.
 */
const MIN_GENERAL_PRAYER_COUNT = 10
const KNOWN_AUDIO_STATUSES = ['QUEUED', 'GENERATING', 'READY', 'FAILED']

/**
 * The cycle must be complete and continuous: positions 1..N with no gap, each
 * with real text and an Estonian row (the fallback language). A missing body is
 * a prayer the daily send would publish as an empty page (and speak as silence).
 *
 * One position carries one row per language, so duplicates are keyed on
 * `(sequence, language)` and the position count is the number of distinct
 * positions, never the row count.
 */
export const findGeneralPrayerProblems = (rows: GeneralPrayerReadiness[]): string[] => {
  const problems: string[] = []
  const positions = new Set(rows.map((row) => row.sequence))
  if (positions.size < MIN_GENERAL_PRAYER_COUNT) {
    problems.push(`general prayers: ${positions.size}/${MIN_GENERAL_PRAYER_COUNT} positions`)
  }

  const knownLanguages = SITE_LOCALES as readonly string[]
  const seen = new Set<string>()
  const estonianPositions = new Set<number>()
  for (const row of rows) {
    const language = row.languageCode.trim()
    const key = `${row.sequence}:${language}`
    if (seen.has(key)) {
      problems.push(`general prayer sequence ${row.sequence} (${language}): duplicated`)
    } else {
      seen.add(key)
    }
    if (language === 'et') estonianPositions.add(row.sequence)
    if (row.slug !== `paivapalve-${row.sequence}`) {
      problems.push(`general prayer ${row.sequence}: unexpected slug ${row.slug}`)
    }
    if (row.bodyLength === 0) problems.push(`general prayer ${row.sequence}: empty body`)
    if (!knownLanguages.includes(language)) {
      problems.push(`general prayer ${row.sequence}: language ${language}`)
    }
    if (!KNOWN_AUDIO_STATUSES.includes(row.audioStatus)) {
      problems.push(`general prayer ${row.sequence}: audio status ${row.audioStatus}`)
    }
    if (!row.isActive) problems.push(`general prayer ${row.sequence}: inactive`)
  }

  // Contiguity is checked against the positions themselves, so a 365-position
  // cycle passes with the same code that accepts today's 10.
  const highest = rows.reduce((max, row) => Math.max(max, row.sequence), 0)
  for (let sequence = 1; sequence <= highest; sequence += 1) {
    if (!positions.has(sequence)) problems.push(`general prayer sequence ${sequence}: missing`)
    // Every position needs the fallback row, or a translated-only day is blank.
    if (!estonianPositions.has(sequence)) {
      problems.push(`general prayer sequence ${sequence}: no Estonian row`)
    }
  }

  return problems
}
