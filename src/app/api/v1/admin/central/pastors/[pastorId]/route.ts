import { NextRequest } from 'next/server'
import { z } from 'zod'
import { deletePastor, getPastor, updatePastor } from '@/controller/pastor'
import { PastorUpdateSchema } from '@/models/pastor'
import { registerPath } from '@/utils/openapi'
import requiredAuth from '@/utils/required-auth'
import { resolveArea } from '@/utils/area-scope'
import { GeneralError } from '@/utils/general-error'
import { httpError, ok, requestId as genRequestId } from '@/utils/response'
import { validate } from '@/utils/validate'

const notFound = () =>
  new GeneralError({
    code: 404,
    error: 'NOT_FOUND',
    error_code: 'RESOURCE_NOT_FOUND',
    details: 'Resource not found.',
  })

const assertPastorInArea = async ({
  pastorId,
  churchIds,
}: {
  pastorId: string
  churchIds: Set<string>
}) => {
  const pastor = await getPastor({ pastorId })
  if (!pastor.churches.some((church) => churchIds.has(church.churchId))) throw notFound()
  return pastor
}

registerPath({
  path: '/admin/central/pastors/{pastorId}',
  method: 'get',
  summary: 'Get a central pastor profile',
  request: {
    params: [{ name: 'pastorId', in: 'path', schema: z.string() }],
  },
  responses: [{ status: 200, description: 'Pastor profile', schema: z.object({ id: z.string() }) }],
})

registerPath({
  path: '/admin/central/pastors/{pastorId}',
  method: 'delete',
  summary: 'Delete an unreferenced pastor profile',
  request: {
    params: [{ name: 'pastorId', in: 'path', schema: z.string() }],
  },
  responses: [{ status: 204, description: 'Pastor deleted' }],
})

registerPath({
  path: '/admin/central/pastors/{pastorId}',
  method: 'patch',
  summary: 'Update a central pastor profile (global authority)',
  request: {
    params: [{ name: 'pastorId', in: 'path', schema: z.string() }],
    body: z.object({
      version: z.number().int().positive(),
      name: z.string().optional(),
      introduction: z.string().nullable().optional(),
      imageAssetId: z.string().uuid().nullable().optional(),
      userId: z.string().nullable().optional(),
    }),
  },
  responses: [{ status: 200, description: 'Updated pastor', schema: z.object({ id: z.string() }) }],
})

export async function GET(req: NextRequest, { params }: { params: Promise<{ pastorId: string }> }) {
  try {
    const { session } = await requiredAuth(req)
    const { churchIds } = await resolveArea({
      userId: session.user.user_id,
      subject: 'prayer_pastor',
      action: 'read',
    })
    const { pastorId } = await params
    const result = await assertPastorInArea({ pastorId, churchIds })
    return ok(result, 'Pastor retrieved', 200)
  } catch (e) {
    return httpError(e)
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ pastorId: string }> },
) {
  try {
    const { session } = await requiredAuth(req)
    const actorId = session.user.user_id
    const { churchIds } = await resolveArea({
      userId: actorId,
      subject: 'prayer_pastor',
      action: 'update',
    })
    const { pastorId } = await params
    await assertPastorInArea({ pastorId, churchIds })
    const body = await req.json().catch(() => ({}))
    const payload = validate(PastorUpdateSchema, body)
    const result = await updatePastor({ pastorId, payload, actorId, requestId: genRequestId() })
    return ok(result, 'Pastor updated', 200)
  } catch (e) {
    return httpError(e)
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ pastorId: string }> },
) {
  try {
    const { session } = await requiredAuth(req)
    const actorId = session.user.user_id
    const { churchIds } = await resolveArea({
      userId: actorId,
      subject: 'prayer_pastor',
      action: 'delete',
    })
    const { pastorId } = await params
    await assertPastorInArea({ pastorId, churchIds })
    await deletePastor({ pastorId, actorId, requestId: genRequestId() })
    return new Response(null, { status: 204 })
  } catch (e) {
    return httpError(e)
  }
}
