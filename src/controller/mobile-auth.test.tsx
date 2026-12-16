// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CredentialsSignin } from 'next-auth'

vi.mock('@/controller/authentication', () => ({
  loginUser: vi.fn(),
  loginGoogleCustomer: vi.fn(),
  loginAppleCustomer: vi.fn(),
}))
vi.mock('jose', () => ({ createRemoteJWKSet: vi.fn(), jwtVerify: vi.fn() }))
vi.mock('next-auth', () => {
  class CredentialsSignin extends Error {
    code: string
    constructor() {
      super('Sign-in failed')
      this.code = 'CREDENTIALS_SIGNIN'
    }
  }
  return { CredentialsSignin }
})
vi.mock('@/providers/user', () => ({ GET_USER_BY_ID: vi.fn(), RECORD_LOGIN: vi.fn() }))
vi.mock('@/providers/mobile-auth', () => ({
  CREATE_MOBILE_SESSION: vi.fn(),
  GET_MOBILE_SESSION_BY_HASH: vi.fn(),
  ROTATE_MOBILE_SESSION: vi.fn(),
  REVOKE_MOBILE_SESSION: vi.fn(),
  REVOKE_SESSION_FAMILY: vi.fn(),
}))
vi.mock('@/utils/jwt-token', () => ({
  hashRefreshToken: vi.fn((t: string) => `h:${t}`),
  randomRefreshToken: vi
    .fn()
    .mockReturnValueOnce('r1')
    .mockReturnValueOnce('r2')
    .mockReturnValueOnce('r3'),
  signMobileAccessToken: vi.fn().mockResolvedValue('accessT'),
}))
vi.mock('@/utils/db-connection', () => ({
  db: { $transaction: vi.fn((cb: (tx: unknown) => unknown) => cb({})) },
}))

import { jwtVerify } from 'jose'
import { loginAppleCustomer, loginGoogleCustomer, loginUser } from '@/controller/authentication'
import {
  CREATE_MOBILE_SESSION,
  GET_MOBILE_SESSION_BY_HASH,
  ROTATE_MOBILE_SESSION,
  REVOKE_MOBILE_SESSION,
  REVOKE_SESSION_FAMILY,
} from '@/providers/mobile-auth'
import { GET_USER_BY_ID, RECORD_LOGIN } from '@/providers/user'
import {
  mobileAppleLogin,
  mobileGoogleLogin,
  mobileLogin,
  mobileRefresh,
  mobileLogout,
} from '@/controller/mobile-auth'

const uid = 'u1'
const user = {
  id: uid,
  email: 'u@e.com',
  name: 'U',
  auth_version: 1,
  status: 'active',
  role: { id: 'rl', name: 'prayer_user' },
}
const session = (extra: Record<string, unknown> = {}) => ({
  id: 't1',
  user_id: uid,
  family_id: 'fam1',
  auth_version: 1,
  used_at: null,
  revoked_at: null,
  expires_at: new Date(Date.now() + 3600000),
  installation_id: 'inst1',
  token: 'h:r1',
  ...extra,
})

beforeEach(() => vi.clearAllMocks())

describe('mobileLogin', () => {
  it('issues access + refresh pair and persists hashed refresh', async () => {
    vi.mocked(loginUser).mockResolvedValue(user as never)
    const out = await mobileLogin({ email: 'u@e.com', password: 'pw', installationId: 'inst1' })
    expect(out).toMatchObject({ accessToken: 'accessT', refreshToken: 'r1', expiresIn: 900 })
    expect(out.user.authVersion).toBe(1)
    expect(CREATE_MOBILE_SESSION).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: uid, token_hash: 'h:r1', auth_version: 1 }),
    )
  })

  it('generic 401 on credential failure — identical to unknown email', async () => {
    vi.mocked(loginUser).mockRejectedValue(new (class extends CredentialsSignin {})())
    const attempt = () =>
      mobileLogin({ email: 'u@e.com', password: 'bad', installationId: 'inst1' })
    await expect(attempt).rejects.toMatchObject({ code: 401, error_code: 'UNAUTHORIZED' })
    expect(CREATE_MOBILE_SESSION).not.toHaveBeenCalled()
  })
})

describe('mobileRefresh', () => {
  it('rotates: marks presented used + issues new pair on same family', async () => {
    vi.mocked(GET_MOBILE_SESSION_BY_HASH).mockResolvedValue(session() as never)
    vi.mocked(GET_USER_BY_ID).mockResolvedValue(user as never)
    const out = await mobileRefresh({ refreshToken: 'r1', installationId: 'inst1' })
    expect(ROTATE_MOBILE_SESSION).toHaveBeenCalledWith(
      expect.objectContaining({ family_id: 'fam1', auth_version: 1, token_hash: 'h:r2' }),
    )
    expect(out.refreshToken).toBe('r2')
    expect(out.accessToken).toBe('accessT')
  })

  it('rejects an expired refresh token', async () => {
    vi.mocked(GET_MOBILE_SESSION_BY_HASH).mockResolvedValue(
      session({ expires_at: new Date(Date.now() - 1000) }) as never,
    )
    await expect(
      mobileRefresh({ refreshToken: 'r1', installationId: 'inst1' }),
    ).rejects.toMatchObject({ code: 401 })
    expect(ROTATE_MOBILE_SESSION).not.toHaveBeenCalled()
  })

  it('rejects unknown hash', async () => {
    vi.mocked(GET_MOBILE_SESSION_BY_HASH).mockResolvedValue(null)
    await expect(
      mobileRefresh({ refreshToken: 'nope', installationId: 'inst1' }),
    ).rejects.toMatchObject({ code: 401 })
  })

  it('reuse detection: already-used token revokes whole family + 401', async () => {
    vi.mocked(GET_MOBILE_SESSION_BY_HASH).mockResolvedValue(
      session({ used_at: new Date() }) as never,
    )
    await expect(
      mobileRefresh({ refreshToken: 'r1', installationId: 'inst1' }),
    ).rejects.toMatchObject({ code: 401 })
    expect(REVOKE_SESSION_FAMILY).toHaveBeenCalledWith({ family_id: 'fam1' })
    expect(ROTATE_MOBILE_SESSION).not.toHaveBeenCalled()
  })

  it('auth_version bump revokes family (password change)', async () => {
    vi.mocked(GET_MOBILE_SESSION_BY_HASH).mockResolvedValue(session({ auth_version: 1 }) as never)
    vi.mocked(GET_USER_BY_ID).mockResolvedValue({ ...user, auth_version: 2 } as never)
    await expect(
      mobileRefresh({ refreshToken: 'r1', installationId: 'inst1' }),
    ).rejects.toMatchObject({ code: 401 })
    expect(REVOKE_SESSION_FAMILY).toHaveBeenCalledWith({ family_id: 'fam1' })
  })

  it('disabled user revokes family + 401', async () => {
    vi.mocked(GET_MOBILE_SESSION_BY_HASH).mockResolvedValue(session() as never)
    vi.mocked(GET_USER_BY_ID).mockResolvedValue({ ...user, status: 'disabled' } as never)
    await expect(
      mobileRefresh({ refreshToken: 'r1', installationId: 'inst1' }),
    ).rejects.toMatchObject({ code: 401 })
    expect(REVOKE_SESSION_FAMILY).toHaveBeenCalled()
  })

  it('revoked refresh token → 401', async () => {
    vi.mocked(GET_MOBILE_SESSION_BY_HASH).mockResolvedValue(
      session({ revoked_at: new Date() }) as never,
    )
    await expect(
      mobileRefresh({ refreshToken: 'r1', installationId: 'inst1' }),
    ).rejects.toMatchObject({ code: 401 })
  })
})

describe('mobileLogout', () => {
  it('revokes the device session', async () => {
    vi.mocked(GET_MOBILE_SESSION_BY_HASH).mockResolvedValue(session() as never)
    await mobileLogout({ refreshToken: 'r1' })
    expect(REVOKE_MOBILE_SESSION).toHaveBeenCalledWith({ id: 't1' })
  })

  it('401 on unknown token', async () => {
    vi.mocked(GET_MOBILE_SESSION_BY_HASH).mockResolvedValue(null)
    await expect(mobileLogout({ refreshToken: 'nope' })).rejects.toMatchObject({ code: 401 })
  })
})

describe('mobileGoogleLogin', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.AUTH_GOOGLE_ID = 'web-client'
  })

  const claims = (extra: Record<string, unknown> = {}) => ({
    payload: { sub: 'g-1', email: 'u@e.com', email_verified: true, name: 'U', ...extra },
  })

  it('verifies the token against the web client and issues a session', async () => {
    vi.mocked(jwtVerify).mockResolvedValue(claims() as never)
    vi.mocked(loginGoogleCustomer).mockResolvedValue(user as never)

    const r = await mobileGoogleLogin({ idToken: 'id', installationId: 'inst' })

    expect(vi.mocked(jwtVerify).mock.calls[0][2]).toMatchObject({ audience: 'web-client' })
    expect(loginGoogleCustomer).toHaveBeenCalledWith(
      expect.objectContaining({ providerAccountId: 'g-1', email: 'u@e.com' }),
    )
    expect(RECORD_LOGIN).toHaveBeenCalledWith({ user_id: uid, provider: 'google' })
    expect(CREATE_MOBILE_SESSION).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: uid, installation_id: 'inst' }),
    )
    expect(r.user).toEqual({ id: uid, email: 'u@e.com', name: 'U', authVersion: 1 })
  })

  it('401s on a bad token, an unverified email, or a refused account', async () => {
    vi.mocked(jwtVerify).mockRejectedValueOnce(new Error('bad sig'))
    await expect(mobileGoogleLogin({ idToken: 'x', installationId: 'i' })).rejects.toMatchObject({
      code: 401,
    })

    vi.mocked(jwtVerify).mockResolvedValueOnce(claims({ email_verified: false }) as never)
    await expect(mobileGoogleLogin({ idToken: 'x', installationId: 'i' })).rejects.toMatchObject({
      code: 401,
    })

    vi.mocked(jwtVerify).mockResolvedValueOnce(claims() as never)
    vi.mocked(loginGoogleCustomer).mockResolvedValueOnce(null)
    await expect(mobileGoogleLogin({ idToken: 'x', installationId: 'i' })).rejects.toMatchObject({
      code: 401,
    })

    expect(CREATE_MOBILE_SESSION).not.toHaveBeenCalled()
  })
})

describe('mobileAppleLogin', () => {
  beforeEach(() => vi.clearAllMocks())

  const claims = (extra: Record<string, unknown> = {}) => ({
    payload: { sub: 'a-1', email: 'x@privaterelay.appleid.com', email_verified: 'true', ...extra },
  })

  it('checks the token against Apple with the bundle ID and uses the name the app passed', async () => {
    vi.mocked(jwtVerify).mockResolvedValue(claims() as never)
    vi.mocked(loginAppleCustomer).mockResolvedValue(user as never)

    await mobileAppleLogin({ identityToken: 't', installationId: 'inst', fullName: 'Anna Leppik' })

    expect(vi.mocked(jwtVerify).mock.calls[0][2]).toMatchObject({
      issuer: 'https://appleid.apple.com',
      audience: 'com.prayer365.mobile',
    })
    expect(loginAppleCustomer).toHaveBeenCalledWith({
      providerAccountId: 'a-1',
      email: 'x@privaterelay.appleid.com',
      name: 'Anna Leppik',
    })
    expect(RECORD_LOGIN).toHaveBeenCalledWith({ user_id: uid, provider: 'apple' })
    expect(CREATE_MOBILE_SESSION).toHaveBeenCalled()
  })

  it('401s on a bad token, a missing or unverified email, or a refused account', async () => {
    vi.mocked(jwtVerify).mockRejectedValueOnce(new Error('bad'))
    await expect(
      mobileAppleLogin({ identityToken: 'x', installationId: 'i' }),
    ).rejects.toMatchObject({ code: 401 })

    vi.mocked(jwtVerify).mockResolvedValueOnce(claims({ email: undefined }) as never)
    await expect(
      mobileAppleLogin({ identityToken: 'x', installationId: 'i' }),
    ).rejects.toMatchObject({ code: 401 })

    vi.mocked(jwtVerify).mockResolvedValueOnce(claims({ email_verified: false }) as never)
    await expect(
      mobileAppleLogin({ identityToken: 'x', installationId: 'i' }),
    ).rejects.toMatchObject({ code: 401 })

    vi.mocked(jwtVerify).mockResolvedValueOnce(claims() as never)
    vi.mocked(loginAppleCustomer).mockResolvedValueOnce(null)
    await expect(
      mobileAppleLogin({ identityToken: 'x', installationId: 'i' }),
    ).rejects.toMatchObject({ code: 401 })

    expect(CREATE_MOBILE_SESSION).not.toHaveBeenCalled()
  })
})
