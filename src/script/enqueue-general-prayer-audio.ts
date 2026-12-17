/* eslint-disable no-console -- ops CLI: the report goes to stdout */

import { generalPrayerSpeechText } from '../controller/general-prayer-audio-job'
import { ENQUEUE_GENERAL_PRAYER_AUDIO_JOB } from '../providers/general-prayer'
import { db } from '../utils/db-connection'

/*
 * Bulk narration for the platform daily prayer (GP-OPS-01, GP-JOB-A-01).
 *
 * The dashboard queues ONE prayer at a time, which is 148 clicks for a full
 * cycle in four languages. This command reports what still lacks audio — with
 * the voice it will use and the characters it will send, because narration is
 * billed per character — and with `--apply` queues one job per row.
 *
 * Rows already carrying a finished clip and rows already generating are
 * skipped, so a re-run after a partial failure queues only the gaps. The audio
 * columns are the same ones the dashboard button writes; nothing else is
 * touched.
 *
 *   bun src/script/enqueue-general-prayer-audio.ts            # read-only report
 *   bun src/script/enqueue-general-prayer-audio.ts --apply    # queue the gaps
 *   bun src/script/enqueue-general-prayer-audio.ts --sequence 1 --language et
 *                                                             # one row, for a smoke listen
 */

const APPLY = process.argv.includes('--apply')
const flag = (name: string) => {
  const index = process.argv.indexOf(`--${name}`)
  return index > -1 ? process.argv[index + 1] : undefined
}
const ONLY_SEQUENCE = Number(flag('sequence')) || undefined
const ONLY_LANGUAGE = flag('language')?.trim().toLowerCase()

const run = async () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')

  const host = (() => {
    try {
      return new URL(process.env.DATABASE_URL ?? '').host
    } catch {
      return '(unparseable DATABASE_URL)'
    }
  })()

  const voice = process.env.ELEVENLABS_GENERAL_PRAYER_VOICE_ID?.trim()
  const rows = await db.generalPrayer.findMany({
    where: {
      is_active: true,
      ...(ONLY_SEQUENCE ? { sequence: ONLY_SEQUENCE } : {}),
      ...(ONLY_LANGUAGE ? { language_code: ONLY_LANGUAGE } : {}),
    },
    orderBy: [{ sequence: 'asc' }, { language_code: 'asc' }],
    select: {
      id: true,
      sequence: true,
      language_code: true,
      title: true,
      introduction: true,
      body: true,
      audio_asset_id: true,
      audio_status: true,
      version: true,
    },
  })

  const done = rows.filter((row) => row.audio_asset_id && row.audio_status === 'READY')
  const busy = rows.filter((row) => row.audio_status === 'GENERATING')
  const missing = rows.filter((row) => !row.audio_asset_id && row.audio_status !== 'GENERATING')
  const characters = missing.reduce(
    (total, row) =>
      total + generalPrayerSpeechText({ introduction: row.introduction, body: row.body }).length,
    0,
  )

  console.log(`target      : ${host}`)
  console.log(`voice       : ${voice ? 'set' : 'MISSING -> every job fails TTS_NOT_CONFIGURED'}`)
  console.log(
    `rows        : ${rows.length} selected, ${done.length} done, ${busy.length} generating, ${missing.length} without audio`,
  )
  const languages = Array.from(new Set(rows.map((row) => row.language_code.trim()))).sort()
  for (const language of languages) {
    const all = rows.filter((row) => row.language_code.trim() === language)
    const todo = missing.filter((row) => row.language_code.trim() === language)
    console.log(
      `  ${language.padEnd(3)}         : ${all.length - todo.length}/${all.length} done, ${todo.length} to queue`,
    )
    const days = Array.from(new Set(todo.map((row) => row.sequence))).sort((a, b) => a - b)
    if (days.length > 0) {
      console.log(`              days ${days[0]}–${days[days.length - 1]} (${days.length})`)
    }
  }
  console.log(`characters  : ~${characters} billed characters for this run`)

  if (!APPLY) {
    console.log('\nDRY RUN — nothing was queued. Re-run with --apply to queue these rows.')
    return
  }
  if (!voice) throw new Error('ELEVENLABS_GENERAL_PRAYER_VOICE_ID is not set; refusing to queue')

  for (const row of missing) {
    await ENQUEUE_GENERAL_PRAYER_AUDIO_JOB({ generalPrayerId: row.id, version: row.version })
  }
  console.log(`\nqueued      : ${missing.length} audio job(s)`)
}

run()
  .then(async () => {
    await db.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await db.$disconnect()
    process.exit(1)
  })
