import { NextRequest } from 'next/server'
import requiredAuth from '@/utils/required-auth'
import { noStore, ok, httpError } from '@/utils/response'
import { validate } from '@/utils/validate'
import { registerPath } from '@/utils/openapi'
import {
  MobileMyGeneralPrayerQuerySchema,
  MobileMyGeneralPrayersSchema,
} from '@/models/general-prayer'
import { listMobileGeneralPrayers } from '@/controller/general-prayer'
import { getMe } from '@/controller/mobile'
import { todayInTallinn } from '@/utils/general-prayer-cycle'

/*
 * GET /api/v1/mobile/me/general-prayers — the daily prayer cycle in the user's
 * language. `lang` is the app language; without it the saved `User.locale` is
 * used. No match is an empty list, never another language.
 */

registerPath({
  path: '/mobile/me/general-prayers',
  method: 'get',
  summary: "Daily prayers in the user's language, paged, with today's prayer",
  request: {
    params: [
      { name: 'lang', in: 'query', schema: MobileMyGeneralPrayerQuerySchema.shape.lang },
      { name: 'page', in: 'query', schema: MobileMyGeneralPrayerQuerySchema.shape.page },
      { name: 'limit', in: 'query', schema: MobileMyGeneralPrayerQuerySchema.shape.limit },
    ],
  },
  responses: [
    { status: 200, description: 'One page of prayers', schema: MobileMyGeneralPrayersSchema },
    { status: 401, description: 'Not authenticated' },
    { status: 422, description: 'Validation error' },
  ],
})

export async function GET(req: NextRequest) {
  try {
    const { session } = await requiredAuth(req)
    const { lang, page, limit } = validate(
      MobileMyGeneralPrayerQuerySchema,
      Object.fromEntries(req.nextUrl.searchParams),
    )
    const language =
      lang ?? (await getMe({ userId: session.user.user_id })).locale?.trim().toLowerCase() ?? ''
    const { dateISO } = todayInTallinn()
    const result = await listMobileGeneralPrayers({ language, page, limit, dateISO })
    return noStore(ok(result, 'Daily prayers retrieved.'))
  } catch (e) {
    return httpError(e)
  }
}
