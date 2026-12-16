import { createHash } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import requiredAuth from '@/utils/required-auth'
import { list, httpError } from '@/utils/response'
import { validate } from '@/utils/validate'
import { registerPath } from '@/utils/openapi'
import { MobileChurchPinSchema, MobileChurchPinsQuerySchema } from '@/models/mobile'
import { listPublicChurchPins } from '@/controller/mobile'

/*
 * GET /api/v1/mobile/churches/pins — every APPROVED church as a map pin
 * ({ id, name, city, latitude, longitude }), no paging. The app clusters them
 * on the device. Authenticated like the list, but the body is the same for
 * everyone, so it is cached privately for 5 minutes and revalidated by ETag.
 */

registerPath({
  path: '/mobile/churches/pins',
  method: 'get',
  summary: 'All approved churches as map pins (id, name, city, coordinates)',
  request: {
    params: [
      { name: 'language', in: 'query', required: false, schema: z.string() },
      { name: 'denomination', in: 'query', required: false, schema: z.string() },
      { name: 'latitude', in: 'query', required: false, schema: z.string() },
      { name: 'longitude', in: 'query', required: false, schema: z.string() },
      { name: 'radius_km', in: 'query', required: false, schema: z.string() },
      { name: 'sunday_live_stream', in: 'query', required: false, schema: z.string() },
      { name: 'taize_chants', in: 'query', required: false, schema: z.string() },
      { name: 'youth_ministry', in: 'query', required: false, schema: z.string() },
    ],
  },
  responses: [
    { status: 200, description: 'Approved church pins', schema: MobileChurchPinSchema },
    { status: 304, description: 'Not modified (If-None-Match matched)' },
    { status: 401, description: 'Not authenticated' },
    { status: 422, description: 'Invalid query' },
  ],
})

const CACHE_CONTROL = 'private, max-age=300, stale-while-revalidate=60'

export async function GET(req: NextRequest) {
  try {
    await requiredAuth(req)
    const query = validate(
      MobileChurchPinsQuerySchema,
      Object.fromEntries(req.nextUrl.searchParams),
    )
    const { result, total, truncated } = await listPublicChurchPins({ query })
    const etag = `W/"${createHash('sha1').update(JSON.stringify(result)).digest('base64url')}"`
    if (req.headers.get('if-none-match') === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: { ETag: etag, 'Cache-Control': CACHE_CONTROL },
      })
    }
    const res = list(result, total, 1, total, 'Church pins retrieved.', { truncated })
    res.headers.set('ETag', etag)
    res.headers.set('Cache-Control', CACHE_CONTROL)
    return res
  } catch (e) {
    return httpError(e)
  }
}
