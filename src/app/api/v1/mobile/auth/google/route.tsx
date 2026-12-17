import { NextRequest } from 'next/server'
import { ok, httpError } from '@/utils/response'
import { validate } from '@/utils/validate'
import { registerPath } from '@/utils/openapi'
import { MobileGoogleLoginRequestSchema, MobileTokenResponseSchema } from '@/models/mobile-auth'
import { mobileGoogleLogin } from '@/controller/mobile-auth'

/*
 * POST /api/v1/mobile/auth/google — native Google sign-in for the mobile app.
 * NOT behind required-auth: it issues the mobile token pair. Signs in, or creates the customer
 * account on first use. Generic 401 on a bad token or a refused account.
 */

registerPath({
  path: '/mobile/auth/google',
  method: 'post',
  auth: false,
  summary: 'Mobile Google login — exchange a Google ID token for access + refresh tokens',
  request: { body: MobileGoogleLoginRequestSchema },
  responses: [
    { status: 200, description: 'Token pair + identity', schema: MobileTokenResponseSchema },
    { status: 401, description: 'Invalid Google token or account not allowed (generic)' },
    { status: 422, description: 'Validation error' },
  ],
})

export async function POST(req: NextRequest) {
  try {
    const data = validate(MobileGoogleLoginRequestSchema, await req.json())
    const result = await mobileGoogleLogin(data)
    return ok(result, 'Logged in.')
  } catch (e) {
    return httpError(e)
  }
}
