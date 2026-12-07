import { NextRequest } from 'next/server'
import requiredAuth from '@/utils/required-auth'
import { ok, httpError } from '@/utils/response'
import { validate } from '@/utils/validate'
import { registerPath } from '@/utils/openapi'
import { MobileChangePasswordSchema } from '@/models/mobile'
import { changeMyPassword } from '@/controller/mobile'

/*
 * POST /api/v1/admin/me/password — change the signed-in staff member's own password.
 * Subject-only: the id always comes from the session, never the body.
 *
 * It reuses the mobile schema and controller because the rules are identical (current password
 * verified through the login path, so failures count toward the lockout, then min length).
 * Unlike the mobile route the dashboard JWT is not tied to auth_version, so this response must
 * not tell the caller to sign in again: their session stays valid.
 */

registerPath({
  path: '/admin/me/password',
  method: 'post',
  summary: 'Change own password (staff dashboard)',
  request: { body: MobileChangePasswordSchema },
  responses: [
    { status: 200, description: 'Password changed' },
    {
      status: 400,
      description:
        'PASSWORD_MISMATCH / INVALID_PASSWORD / INVALID_CURRENT_PASSWORD / EMAIL_NOT_VERIFIED / ACCOUNT_LOCKED',
    },
    { status: 401, description: 'Not authenticated' },
    { status: 422, description: 'Validation error' },
  ],
})

export async function POST(req: NextRequest) {
  try {
    const { session } = await requiredAuth(req)
    const data = validate(MobileChangePasswordSchema, await req.json())
    const result = await changeMyPassword({ userId: session.user.user_id, data })
    return ok(result, 'Password changed.')
  } catch (e) {
    return httpError(e)
  }
}
