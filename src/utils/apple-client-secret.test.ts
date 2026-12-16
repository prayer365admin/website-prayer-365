// @vitest-environment node
import { generateKeyPairSync, verify } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { createAppleClientSecret } from './apple-client-secret'

const decode = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString())

describe('createAppleClientSecret', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  // Env files hold the PEM on one line with literal "\n".
  const pem = (privateKey.export({ type: 'pkcs8', format: 'pem' }) as string)
    .trim()
    .replace(/\n/g, '\\n')

  it('signs an ES256 JWT Apple accepts, valid under six months', () => {
    const secret = createAppleClientSecret({
      teamId: 'TEAM123456',
      keyId: 'KEY1234567',
      clientId: 'com.example.web',
      privateKey: pem,
      now: Date.parse('2026-01-01T00:00:00Z'),
    })
    const [header, payload, signature] = secret.split('.')

    expect(decode(header)).toEqual({ alg: 'ES256', kid: 'KEY1234567' })
    const claims = decode(payload)
    expect(claims).toMatchObject({
      iss: 'TEAM123456',
      sub: 'com.example.web',
      aud: 'https://appleid.apple.com',
    })
    expect(claims.exp - claims.iat).toBe(15552000)
    expect(
      verify(
        'sha256',
        Buffer.from(`${header}.${payload}`),
        { key: publicKey, dsaEncoding: 'ieee-p1363' },
        Buffer.from(signature, 'base64url'),
      ),
    ).toBe(true)
  })

  it('throws on an unreadable key so the provider can be left out', () => {
    expect(() =>
      createAppleClientSecret({ teamId: 't', keyId: 'k', clientId: 'c', privateKey: 'nope' }),
    ).toThrow()
  })
})
