import { db } from '../../src/utils/db-connection'
import { sanitizePrayerRichText } from '../../src/utils/sanitize-prayer-rich-text'
import data from './data/general-prayers.json'

/*
 * General Prayer content seed (GP-DB-03).
 *
 * Delivered sources, one row per language per cycle position:
 *   - `docs/general-prayer-list.pdf`: positions 1–10, Estonian only;
 *   - `docs/prayer-multilanguages.pdf`: positions 11–37, Estonian, English,
 *     Finnish and Swedish.
 * Positions 1–10 were translated into English, Finnish and Swedish in the repo
 * so every day exists in all four languages; the extracted content lives in
 * `data/general-prayers.json` (148 entries, 37 positions).
 *
 * `sequence` is the cycle position and every language version of one prayer
 * shares it, so the upsert key is `(sequence, language_code)`: re-running the
 * seed refreshes the copy and never duplicates a translation. `slug` derives
 * from the position (`paivapalve-<sequence>`) and stays stable once public links
 * exist; one URL serves every language.
 *
 * The source labels weekdays and church feasts in a header line; that label is
 * stored as `liturgical_note`, never as the send date (the send date is the real
 * date, R2). `date` from the JSON is not stored either.
 */

type SeedPrayer = {
  sequence: number
  date: string
  languageCode: string
  title: string
  verse: string
  verseReference: string
  liturgicalNote: string | null
  body: string
  references: string | null
}

export const seedGeneralPrayers = async () => {
  const creator = await db.user.findUnique({ where: { email: 'admin@catatia.com' } })
  if (!creator) throw new Error('seedGeneralPrayers: the admin actor is missing (seedUsers)')

  for (const prayer of data.prayers as SeedPrayer[]) {
    const body = sanitizePrayerRichText(prayer.body)
    if (body.length === 0)
      throw new Error(
        `seedGeneralPrayers: sequence ${prayer.sequence} (${prayer.languageCode}) lost its body`,
      )

    const copy = {
      slug: `paivapalve-${prayer.sequence}`,
      title: prayer.title,
      introduction: null,
      body,
      verse: prayer.verse,
      verse_reference: prayer.verseReference,
      liturgical_note: prayer.liturgicalNote ?? null,
      references: prayer.references,
      language_code: prayer.languageCode,
      is_active: true,
      created_by: creator.id,
    }

    await db.generalPrayer.upsert({
      where: {
        sequence_language_code: {
          sequence: prayer.sequence,
          language_code: prayer.languageCode,
        },
      },
      create: { ...copy, sequence: prayer.sequence },
      // Copy refreshes; the audio columns are left untouched so a re-seed never
      // discards a generated file.
      update: copy,
    })
  }
}
