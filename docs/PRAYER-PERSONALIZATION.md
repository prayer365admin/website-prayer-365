# Prayer personalization (general prayer, four languages)

The platform daily prayer ("general prayer") exists in several languages. This
page explains how a reader gets the right language, why the first ten positions
are Estonian only, what the seeder does, and how to seed only the 27 prayers
that have all four languages.

## 1. How personalization works

- **One row per language.** `general_prayers` holds one row per prayer per
  language. Unique keys are `(sequence, language_code)` and `(slug, language_code)`.
- **Translations share a position.** The `sequence` (cycle position) and the
  `slug` (`paivapalve-<sequence>`) are the same for every language of one prayer.
  There is one public URL per position; the reader's language picks the row.
- **Who gets which language**

  | Surface                                                             | Language comes from                                                       |
  | ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
  | Daily email and push                                                | the customer's `user.locale` (profile / onboarding). Empty means English. |
  | Website (`/welcome`, `/prayers/general`, `/prayers/general/<slug>`) | the header switcher (cookie `site_locale`)                                |
  | Mobile signed-in home                                               | the user's `locale`, English when empty                                   |
  | Mobile public endpoints                                             | `?lang=en\|et\|fi\|sv`; without it, Estonian                              |

- **Fallback.** A missing translation falls back to the **Estonian** row of the
  same position. The reader page then shows "The prayer text is in Estonian."
  (`pickGeneralPrayerRow` in `src/utils/general-prayer-language.ts`).
- **Which position is "today".** `position = days since the anchor + 1`, wrapped
  over the number of distinct active positions (`src/utils/general-prayer-cycle.ts`).
  The anchor is `GENERAL_PRAYER_CYCLE_ANCHOR` (default `2026-11-12`,
  `src/config/general-prayer.ts`). It is server configuration, so the dashboard
  gets "today" from the API instead of computing it in the browser.
- The fixed text of the mail template (greeting, button, footer) is still English.
  Only the prayer content, the subject and the push text follow the language.

## 2. Why positions 1–10 were all Estonian

The client delivered the content in two batches:

| Source                           | Content                                             | Dates                |
| -------------------------------- | --------------------------------------------------- | -------------------- |
| `docs/general-prayer-list.pdf`   | 10 prayers, **Estonian only**                       | 12–21 Nov 2026       |
| `docs/prayer-multilanguages.pdf` | 27 prayers, **Estonian, English, Finnish, Swedish** | 22 Nov – 18 Dec 2026 |

The first batch was seeded first as positions 1–10 and the second batch was
appended as positions 11–37, with the anchor unchanged at `2026-11-12`. So
positions 1–10 only ever had an Estonian row, and positions 11–37 have four.

Effect: on those ten days English, Finnish and Swedish readers got the Estonian
text (the fallback above), and the dashboard list showed ten `ET` rows before
the first multilingual position.

> The local development database no longer has positions 1–10: they were
> deleted and positions 11–37 were renumbered 1–27 with the anchor set to
> `2026-11-22` in the local `.env`. The seed file still has the old numbering
> until you follow section 4.

## 3. What the general prayer seeder does

Command (dry run by default, nothing is written):

```bash
bun run seed:general-prayer            # report and plan
bun run seed:general-prayer --apply    # write
```

Files:

- `src/script/seed-general-prayer.ts`: the CLI. Prints the target host, the row
  count, a per-language count (`languages : en=27 et=37 fi=27 sv=27`), the number
  of cycle positions and the notification rule state.
- `prisma/seeds/general-prayer.ts`: `seedGeneralPrayers()`, the upsert loop.
- `prisma/seeds/data/general-prayers.json`: the content.
  Shape: `{ source, cycleAnchor, prayers: [{ sequence, date, languageCode, title, verse, verseReference, liturgicalNote, body, references }] }`.

What `--apply` does:

1. Requires the admin user `admin@catatia.com` (used as `created_by`).
2. For every entry in the JSON it sanitizes `body` (an empty body throws
   `seedGeneralPrayers: sequence N (xx) lost its body`) and **upserts** by
   `(sequence, language_code)`.
3. Writes `slug = paivapalve-<sequence>`, the copy fields, `is_active = true`.
   `date` from the JSON is **not** stored.
4. Leaves the audio columns untouched on update, so a re-seed never discards
   generated audio. New rows start with `audio_status = QUEUED` and no audio.
5. Upserts the `general_prayer` notification rule (push and email on). An
   existing rule's `enabled` flag is not turned back on.

Properties to know:

- **Idempotent:** running it again changes nothing in the counts.
- **It never deletes.** Rows that are no longer in the JSON stay in the database.
  This is why section 4 has a cleanup step.
- It does not touch `GENERAL_PRAYER_CYCLE_ANCHOR`; the JSON `cycleAnchor` is
  informational only.
- `bun run seed:verify` checks the cycle with `findGeneralPrayerProblems`
  (`src/script/seed-verify-rules.ts`): at least 10 positions, no gaps, no
  duplicate `(sequence, language)`, an Estonian row at every position, a known
  language, a body and the expected slug on every row.

## 4. Seed only the 27 prayers that have all four languages

Goal: positions 1–27, each with `en`, `et`, `fi` and `sv` (108 rows), position 1
on 22 Nov 2026.

### Step 1. Rewrite the JSON

Keep only positions that have all four languages, renumber them from 1 and set
`cycleAnchor` to the date of the first one. Save this as a temporary file in the
repo root, run it with `bun`, then delete it:

```ts
// tmp-only-complete.ts   ->   bun tmp-only-complete.ts
import fs from 'node:fs'

const SRC = 'prisma/seeds/data/general-prayers.json'
const LANGS = ['en', 'et', 'fi', 'sv']

const data = JSON.parse(fs.readFileSync(SRC, 'utf8'))
const bySequence = new Map<number, typeof data.prayers>()
for (const prayer of data.prayers) {
  bySequence.set(prayer.sequence, [...(bySequence.get(prayer.sequence) ?? []), prayer])
}

// A position is "complete" when it has all four languages.
const complete = [...bySequence.entries()]
  .filter(([, rows]) => LANGS.every((code) => rows.some((row) => row.languageCode === code)))
  .sort(([a], [b]) => a - b)

const prayers = complete.flatMap(([, rows], index) =>
  rows.map((row) => ({ ...row, sequence: index + 1 })),
)

fs.writeFileSync(
  SRC,
  JSON.stringify(
    {
      source: 'docs/prayer-multilanguages.pdf (positions 1-27, en/et/fi/sv)',
      cycleAnchor: prayers[0].date,
      prayers,
    },
    null,
    2,
  ) + '\n',
)
console.log({ positions: complete.length, rows: prayers.length, cycleAnchor: prayers[0].date })
```

Expected output: `{ positions: 27, rows: 108, cycleAnchor: '2026-11-22' }`.
(Tested on a copy of the current file.) Update the header comment of
`prisma/seeds/general-prayer.ts`, which still describes the two-batch source.

### Step 2. Set the cycle anchor

Position 1 must fall on the first date of the new content. Set in every
environment that runs the web app, the workers or the Lambdas:

```env
GENERAL_PRAYER_CYCLE_ANCHOR="2026-11-22"
```

Without it the default `2026-11-12` is used and every day shows the prayer ten
positions off. Restart `next dev` and any running worker so they read it. To make
it the default for all environments, change the fallback in
`src/config/general-prayer.ts` instead.

### Step 3. Clean up rows that are not in the new JSON

The seeder only adds and refreshes. A database seeded from the old JSON still has
positions 1–37 with the Estonian-only 1–10, and upserting 1–27 on top would
overwrite the wrong prayers and leave 28–37 behind.

- **Fresh or disposable database:** nothing to clean. Skip to step 4.
- **Seeded database, no generated audio you want to keep:**
  `delete from general_prayers;` then step 4.
- **Seeded database, keep ids and audio** (this is what was done locally). Back up
  first, then run in one transaction. The shift is two steps because the unique
  indexes are checked row by row:

  ```sql
  \copy (select * from general_prayers order by sequence, language_code) to '/tmp/general_prayers_backup.csv' csv header

  begin;
  -- finished audio jobs of the rows about to be removed would point at nothing
  delete from outbox_jobs
   where kind = 'general_prayer.audio'
     and resource_id in (select id from general_prayers where sequence <= 10);
  delete from general_prayers where sequence <= 10;
  -- move out of range first, then flip back
  update general_prayers set sequence = -(sequence - 10), slug = 'tmp-' || id;
  update general_prayers
     set sequence = -sequence, slug = 'paivapalve-' || (-sequence),
         version = version + 1, updated_at = now();
  commit;
  ```

  Deleted rows that had generated audio leave their media asset and storage file
  unused; remove them separately if you want them gone.

Old public links such as `/prayers/general/paivapalve-28` stop working (404)
after renumbering, and already-sent emails keep pointing at the old numbers.

### Step 4. Seed and verify

```bash
bun run seed:general-prayer             # dry run
bun run seed:general-prayer --apply
bun run seed:general-prayer --apply     # second run: counts must not change
```

Expected report after `--apply`:

```
general     : 108 row(s), 108 active
languages   : en=27 et=27 fi=27 sv=27
positions   : 27
```

Then check:

```bash
bun run seed:verify
psql "$DATABASE_URL" -Atc "select count(*) from (select sequence from general_prayers group by sequence having count(*) <> 4) x"   # 0
```

In the browser: `/dashboard/central/general-prayers` shows 108 rows starting at
No. 1 and the header "Today → sequence N" with N matching the anchor;
`/prayers/general` shows 27 cards with no Estonian fallback in EN, FI or SV.

### Adding more prayers later

Add the new entries to the JSON with the next `sequence` and all four
languages, run `--apply`, and the cycle length grows by one per position (the
cycle length is the number of distinct active positions). In the dashboard,
**New Prayer → Cycle position** has two shortcuts: "New prayer (N+1)" and "Add
language (N)" for another language of the latest position.
