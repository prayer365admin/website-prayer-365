import { NextRequest } from 'next/server'
import { z } from 'zod'
import requiredAuth from '@/utils/required-auth'
import { requiredScope } from '@/utils/required-scope'
import { ok, httpError, requestId } from '@/utils/response'
import { validate } from '@/utils/validate'
import { registerPath } from '@/utils/openapi'
import { GeneralError } from '@/utils/general-error'
import { PrayerInputSchema, PrayerOutputSchema } from '@/models/prayer'
import { deletePrayer, getPrayer, patchPrayer } from '@/controller/prayer'
import { PRAYER_OWNED_BY } from '@/providers/prayer'
import { GET_PASTOR_BY_USER_ID } from '@/providers/pastor'

/*
 * GET/PATCH /api/v1/admin/churches/:churchId/prayers/:prayerId (Task 21).
 * PATCH creates a NEW immutable text snapshot and repoints the current pointer;
 * it never mutates an approved snapshot. Stale version → 409.
 */

const notFound = () =>
  new GeneralError({
    code: 404,
    error: 'NOT_FOUND',
    error_code: 'RESOURCE_NOT_FOUND',
    details: 'Prayer not found.',
  })

const paramsDecls = [
  { name: 'churchId', in: 'path' as const, schema: z.string() },
  { name: 'prayerId', in: 'path' as const, schema: z.string() },
]

registerPath({
  path: '/admin/churches/:churchId/prayers/:prayerId',
  method: 'get',
  summary: 'Get prayer editor DTO',
  request: { params: paramsDecls },
  responses: [
    { status: 200, description: 'Prayer', schema: PrayerOutputSchema },
    { status: 401, description: 'Not authenticated' },
    { status: 403, description: 'Not allowed' },
    { status: 404, description: 'Prayer not found or out of scope' },
  ],
})

registerPath({
  path: '/admin/churches/:churchId/prayers/:prayerId',
  method: 'patch',
  summary: 'Create a new prayer text version',
  request: { params: paramsDecls, body: PrayerInputSchema },
  responses: [
    { status: 200, description: 'Updated prayer', schema: PrayerOutputSchema },
    { status: 401, description: 'Not authenticated' },
    { status: 403, description: 'Not allowed' },
    { status: 404, description: 'Prayer not found or out of scope' },
    { status: 409, description: 'Stale version' },
    { status: 422, description: 'Validation error' },
  ],
})

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ churchId: string; prayerId: string }> },
) {
  try {
    const { churchId, prayerId } = await params
    const { session, permission } = await requiredAuth(req)
    const { churchIds } = await requiredScope({
      userId: session.user.user_id,
      churchId,
      subject: 'prayer_prayer',
      action: 'read',
      allowOwn: true,
    })
    if (!permission.readAny('prayer_prayer').granted) {
      const owned = await PRAYER_OWNED_BY({
        prayerId,
        userId: session.user.user_id,
        churchIds,
      })
      if (!owned) throw notFound()
    }
    const result = await getPrayer({ churchIds, prayerId })
    return ok(result, 'Prayer retrieved.')
  } catch (e) {
    return httpError(e)
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ churchId: string; prayerId: string }> },
) {
  try {
    const { churchId, prayerId } = await params
    const { session, permission } = await requiredAuth(req)
    const input = validate(PrayerInputSchema, await req.json())
    const { churchIds } = await requiredScope({
      userId: session.user.user_id,
      churchId,
      subject: 'prayer_prayer',
      action: 'update',
      allowOwn: true,
    })
    if (!permission.updateAny('prayer_prayer').granted) {
      const owned = await PRAYER_OWNED_BY({
        prayerId,
        userId: session.user.user_id,
        churchIds,
      })
      if (!owned) throw notFound()
      const pastor = await GET_PASTOR_BY_USER_ID({ userId: session.user.user_id })
      if (pastor) input.pastorId = pastor.id
    }
    const result = await patchPrayer({
      userId: session.user.user_id,
      churchId,
      churchIds,
      prayerId,
      input,
      requestId: requestId(),
    })
    return ok(result, 'Prayer version created.')
  } catch (e) {
    return httpError(e)
  }
}

registerPath({
  path: '/admin/churches/:churchId/prayers/:prayerId',
  method: 'delete',
  summary: 'Delete an own prayer; unpublish first when it is live',
  request: { params: paramsDecls },
  responses: [
    { status: 200, description: 'Prayer deleted' },
    { status: 401, description: 'Not authenticated' },
    { status: 403, description: 'Not allowed' },
    { status: 404, description: 'Prayer not found or out of scope' },
  ],
})

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ churchId: string; prayerId: string }> },
) {
  try {
    const { churchId, prayerId } = await params
    const { session, permission } = await requiredAuth(req)
    const { churchIds } = await requiredScope({
      userId: session.user.user_id,
      churchId,
      subject: 'prayer_prayer',
      action: 'delete',
      allowOwn: true,
    })
    await deletePrayer({
      userId: session.user.user_id,
      churchId,
      churchIds,
      prayerId,
      canDeleteAny: permission.deleteAny('prayer_prayer').granted,
      requestId: requestId(),
    })
    return ok(null, 'Prayer deleted.')
  } catch (e) {
    return httpError(e)
  }
}
