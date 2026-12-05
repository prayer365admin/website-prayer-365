import { createUser } from '@/controller/user'
import { GET_USERS } from '@/providers/user'
import { ok, list, httpError, requestId } from '@/utils/response'
import { registerPath } from '@/utils/openapi'
import { GeneralError } from '@/utils/general-error'
import { validate } from '@/utils/validate'
import { parseListQuery } from '@/utils/pagination'
import requiredAuth from '@/utils/required-auth'
import { manageableRoleIds, resolveArea } from '@/utils/area-scope'
import { GET_ROLE_BY_ID } from '@/providers/role'
import { z } from 'zod'
import { NextRequest } from 'next/server'

// Defense-in-depth: never surface password hash regardless of provider shape.
type PasswordShaped = { password?: string | null | undefined }
function protect<T extends PasswordShaped>(row: T): Omit<T, 'password'> {
  const { password: _pw, ...safe } = row
  return safe
}

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams

  try {
    const { session, permission } = await requiredAuth(req)

    if (!permission.readAny('prayer_administrator').granted) {
      return httpError(
        new GeneralError({
          code: 403,
          error: 'UNAUTHORIZED',
          error_code: 'NOT_ALLOWED',
          details: 'This account is not allowed for this action.',
        }),
      )
    }

    const { limit, order_by, order_direction, page, search } = parseListQuery(searchParams, {
      allowOrderBy: ['created_at', 'name', 'email'],
    })
    const role = searchParams.get('role') ?? undefined
    const status = searchParams.get('status') ?? undefined
    const pastorLinked = searchParams.get('pastor_linked') === 'true'
    const { nodeIds } = await resolveArea({
      userId: session.user.user_id,
      subject: 'prayer_administrator',
      action: 'read',
    })
    const roleIds = await manageableRoleIds({ userId: session.user.user_id })
    const result = await GET_USERS({
      limit,
      page,
      order_by,
      order_direction,
      search,
      role,
      status,
      pastorLinked,
      manageableRoleIds: Array.from(roleIds),
      orgNodeIds: Array.from(nodeIds),
    })

    const safeResult = (result.result as Array<Record<string, unknown>>).map((r) => protect(r))
    return list(safeResult, result.total, page, limit, 'Successfully get all users')
  } catch (error) {
    return httpError(error)
  }
}

const createUserSchema = z.object({
  email: z.string().email().min(1),
  name: z.string().min(1),
  password: z.string().min(8),
  role_id: z.string().min(1).optional(),
  profile_asset_id: z.string().min(1).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const { session, permission } = await requiredAuth(req)

    if (!permission.createAny('prayer_administrator').granted) {
      return httpError(
        new GeneralError({
          code: 403,
          error: 'UNAUTHORIZED',
          error_code: 'NOT_ALLOWED',
          details: 'This account is not allowed for this action.',
        }),
      )
    }

    const body = await req.json().catch(() => ({}))

    const data = validate(createUserSchema, body)

    if (data.role_id) {
      const role = await GET_ROLE_BY_ID({ role_id: data.role_id })
      const roleIds = await manageableRoleIds({ userId: session.user.user_id })
      if (!role || !roleIds.has(role.id)) {
        throw new GeneralError({
          code: 403,
          error: 'UNAUTHORIZED',
          error_code: 'ESCALATION_DENIED',
          details: 'This role is above your own level.',
        })
      }
    }

    const result = await createUser({
      email: data.email,
      name: data.name,
      password: data.password,
      role_id: data.role_id,
      ...(data.profile_asset_id ? { profile_asset_id: data.profile_asset_id } : {}),
      actorId: session.user.user_id,
      requestId: requestId(),
    })

    return ok(protect(result), 'Successfully create new user!', 201)
  } catch (error) {
    return httpError(error)
  }
}

registerPath({
  path: '/users',
  method: 'get',
  summary: 'Paginated staff list (central prayer_administrator)',
  responses: [
    {
      status: 200,
      description: 'Staff list (no password)',
      schema: z.object({
        success: z.literal(true),
        message: z.string(),
        result: z.array(z.object({ id: z.string(), email: z.string(), name: z.string() })),
        total: z.number(),
        page: z.number(),
        limit: z.number(),
        request_id: z.string(),
      }),
    },
    { status: 401, description: 'Not authenticated' },
    { status: 403, description: 'Forbidden' },
  ],
})

registerPath({
  path: '/users',
  method: 'post',
  summary:
    'Create staff (password never returned). Role `administrator` also gets its GLOBAL scope assignment automatically.',
  request: {
    body: createUserSchema,
  },
  responses: [
    {
      status: 201,
      description: 'Created user (no password)',
      schema: z.object({
        success: z.literal(true),
        message: z.string(),
        result: z.object({ id: z.string(), email: z.string(), name: z.string() }),
        request_id: z.string(),
      }),
    },
    { status: 401, description: 'Not authenticated' },
    { status: 403, description: 'Forbidden' },
    { status: 422, description: 'Validation error (role_id rejected)' },
  ],
})
