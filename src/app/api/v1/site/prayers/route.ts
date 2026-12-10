import { getSitePrayerArchive } from '@/controller/site-prayer'
import { SitePrayerArchiveQuerySchema } from '@/models/site-prayer'
import requiredWebAuth from '@/utils/required-webauth'
import { httpError, noStore, ok } from '@/utils/response'
import { validate } from '@/utils/validate'
import { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  try {
    const web = await requiredWebAuth().catch(() => null)
    const query = validate(
      SitePrayerArchiveQuerySchema,
      Object.fromEntries(req.nextUrl.searchParams),
    )
    const archive = await getSitePrayerArchive({
      userId: web?.session.user.user_id ?? null,
      query,
    })
    return noStore(ok(archive, 'Prayer archive retrieved.'))
  } catch (error) {
    return httpError(error)
  }
}
