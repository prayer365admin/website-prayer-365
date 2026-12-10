import { NextRequest } from 'next/server'
import { z } from 'zod'
import { SITE_LOCALES } from '@/config/site-locale'
import { GENERAL_PRAYER_FALLBACK_LANGUAGE } from '@/config/general-prayer'
import { validate } from '@/utils/validate'
import { GeneralError } from '@/utils/general-error'
import { noStore, ok, httpError } from '@/utils/response'
import { registerPath } from '@/utils/openapi'
import { MobileGeneralPrayerSchema } from '@/models/general-prayer'
import { getMobileGeneralPrayer } from '@/controller/general-prayer'
import { todayInTallinn } from '@/utils/general-prayer-cycle'

/*
 * GET /api/v1/mobile/general-prayers/today — the platform 365-day daily prayer
 * for today (Europe/Tallinn), GP-MOB-01. Church-independent content, so it is
 * readable WITHOUT a session: a guest's home screen leads with this prayer
 * (client note, 13 Nov 2026) and the website page is public too (D-GP-7).
 * The `no-store` header stops a CDN from serving yesterday's prayer.
 * No active content -> 404.
 */

registerPath({
  path: '/mobile/general-prayers/today',
  method: 'get',
  summary: "Today's platform daily prayer (365-day cycle)",
  request: {
    params: [{ name: 'lang', in: 'query', required: false, schema: z.enum(SITE_LOCALES) }],
  },
  responses: [
    { status: 200, description: "Today's prayer payload", schema: MobileGeneralPrayerSchema },
    { status: 404, description: 'No active content for today' },
  ],
})

export async function GET(req: NextRequest) {
  try {
    const { lang } = validate(
      z.object({ lang: z.enum(SITE_LOCALES).optional() }),
      Object.fromEntries(req.nextUrl.searchParams),
    )
    const { dateISO } = todayInTallinn()
    const result = await getMobileGeneralPrayer({
      dateISO,
      languageCode: lang ?? GENERAL_PRAYER_FALLBACK_LANGUAGE,
    })
    if (!result) {
      throw new GeneralError({
        code: 404,
        error: 'NOT_FOUND',
        error_code: 'RESOURCE_NOT_FOUND',
        details: 'No active daily prayer for today.',
      })
    }
    return noStore(ok(result, 'Daily prayer retrieved.'))
  } catch (e) {
    return httpError(e)
  }
}
