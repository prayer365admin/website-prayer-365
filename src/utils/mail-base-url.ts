import type { NextRequest } from 'next/server'

/**
 * Web origin for emailed account links. Never taken from the `Origin` header: the sender
 * controls it and could point a reset token at their own domain. The app opens these
 * paths itself through Universal Links / App Links.
 */
export const mailBaseUrl = (req: NextRequest): string =>
  (process.env.BASE_URL || req.nextUrl.origin).replace(/\/$/, '')
