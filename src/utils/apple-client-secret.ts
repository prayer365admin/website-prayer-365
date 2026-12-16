import { createPrivateKey, sign } from 'node:crypto'

/** Apple rejects a client secret that lives longer than 6 months (15777000 s); stay under it. */
const LIFETIME_SECONDS = 180 * 24 * 60 * 60

/**
 * Signs the ES256 JWT Apple expects as the OAuth client secret.
 * Signed once per server instance (module init of `src/auth.ts`); Vercel instances never live
 * 180 days, so there is nothing to rotate. The PEM may hold literal `\n` (single-line env value).
 */
export const createAppleClientSecret = ({
  teamId,
  keyId,
  clientId,
  privateKey,
  now = Date.now(),
}: {
  teamId: string
  keyId: string
  clientId: string
  privateKey: string
  now?: number
}) => {
  const iat = Math.floor(now / 1000)
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const input = `${encode({ alg: 'ES256', kid: keyId })}.${encode({
    iss: teamId,
    iat,
    exp: iat + LIFETIME_SECONDS,
    aud: 'https://appleid.apple.com',
    sub: clientId,
  })}`
  const signature = sign('sha256', Buffer.from(input), {
    key: createPrivateKey(privateKey.replace(/\\n/g, '\n')),
    dsaEncoding: 'ieee-p1363',
  })
  return `${input}.${signature.toString('base64url')}`
}
