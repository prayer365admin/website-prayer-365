import { NextRequest } from 'next/server'
import { ok, httpError } from '@/utils/response'
import { validate } from '@/utils/validate'
import { registerPath } from '@/utils/openapi'
import { MobileAppleLoginRequestSchema, MobileTokenResponseSchema } from '@/models/mobile-auth'
import { mobileAppleLogin } from '@/controller/mobile-auth'

/*
 * POST /api/v1/mobile/auth/apple — native Sign in with Apple for the iOS app.
 * NOT behind required-auth: it issues the mobile token pair. Signs in, or creates the customer
 * account on first use. Generic 401 on a bad token or a refused account.
 */

registerPath({
  path: '/mobile/auth/apple',
  method: 'post',
  auth: false,
  summary: 'Mobile Apple login — exchange an Apple identity token for access + refresh tokens',
  request: { body: MobileAppleLoginRequestSchema },
  responses: [
    { status: 200, description: 'Token pair + identity', schema: MobileTokenResponseSchema },
    { status: 401, description: 'Invalid Apple token or account not allowed (generic)' },
    { status: 422, description: 'Validation error' },
  ],
})

export async function POST(req: NextRequest) {
  try {
    const data = validate(MobileAppleLoginRequestSchema, await req.json())
    const result = await mobileAppleLogin(data)
    return ok(result, 'Logged in.')
  } catch (e) {
    return httpError(e)
  }
}
