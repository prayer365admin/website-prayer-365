import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Apple, { type AppleProfile } from 'next-auth/providers/apple'
import Google, { type GoogleProfile } from 'next-auth/providers/google'
import { createAppleClientSecret } from './utils/apple-client-secret'
import { logger } from './utils/logger'

declare module 'next-auth' {
  /**
   * Returned by `auth`, `useSession`, `getSession` and received as a prop on the SessionProvider React Context
   */
  interface Session {
    user: User
  }

  export interface User {
    name?: string | null | undefined
    email?: string | null | undefined
    user_id: string
    /** Current user auth version; revalidated by requiredAuth / requiredWebAuth. */
    auth_version: number
    /**
     * Staff role. `null` = website customer (role_id null, SPEC §3 / decision W1):
     * a customer session carries NO permission object.
     */
    role: {
      id: string
      name: string
    } | null
  }
}

// The `JWT` interface can be found in the `next-auth/jwt` submodule
import type { Account, Profile, User } from 'next-auth'
import { JWT } from 'next-auth/jwt'
import { getOAuthUser, loginOAuthCustomer, loginUser } from './controller/authentication'
import { getUserByEmail } from './controller/user'
import { RECORD_LOGIN } from './providers/user'

declare module 'next-auth/jwt' {
  /** Returned by the `jwt` callback and `auth`, when using JWT sessions */
  interface JWT {
    /** OpenID ID Token */
    idToken?: string
    user: User
  }
}

/**
 * Credentials check (SPEC §3, website decision W1).
 * Staff sign in with their role; role-less accounts (customers created by
 * registerUser with role_id = null) sign in as a customer with `role: null` —
 * never with a fabricated staff role.
 */
export const customerAuthorize = async (credentials: Record<string, unknown>) => {
  const email = credentials.name as string
  const password = credentials.password as string
  const userSession = await loginUser({ email, password })

  if (!userSession) {
    return null
  }

  return {
    user_id: userSession.id,
    role: userSession.role ? { id: userSession.role.id, name: userSession.role.name } : null,
    auth_version: userSession.auth_version,
    email: userSession.email,
    name: userSession.name,
  }
}

const OAUTH_PROVIDERS = ['google', 'apple'] as const
type OAuthProvider = (typeof OAUTH_PROVIDERS)[number]
const isOAuthProvider = (provider?: string): provider is OAuthProvider =>
  OAUTH_PROVIDERS.includes(provider as OAuthProvider)

/** Verified identity from an OAuth profile, or null when the provider did not verify the email. */
export const oauthIdentity = (
  provider: OAuthProvider,
  profile?: Profile,
): { email: string; name: string; profilePicture: string | null } | null => {
  if (provider === 'apple') {
    const apple = profile as AppleProfile | undefined
    // Apple sends `email_verified` as either a boolean or the string "true".
    if (!apple?.email || !(apple.email_verified === true || apple.email_verified === 'true'))
      return null
    // The name only arrives on the first consent.
    const name = [apple.user?.name?.firstName, apple.user?.name?.lastName].filter(Boolean).join(' ')
    return { email: apple.email, name: name || apple.email.split('@')[0], profilePicture: null }
  }

  const google = profile as GoogleProfile | undefined
  if (!google?.email_verified || !google.email) return null
  return {
    email: google.email,
    name: google.name || google.email.split('@')[0],
    profilePicture: google.picture || null,
  }
}

/** Without a complete, valid Apple key the provider is left out so other logins keep working. */
const appleProviders = () => {
  const { AUTH_APPLE_ID, AUTH_APPLE_TEAM_ID, AUTH_APPLE_KEY_ID, AUTH_APPLE_PRIVATE_KEY } =
    process.env
  if (!AUTH_APPLE_ID || !AUTH_APPLE_TEAM_ID || !AUTH_APPLE_KEY_ID || !AUTH_APPLE_PRIVATE_KEY)
    return []
  try {
    return [
      Apple({
        clientId: AUTH_APPLE_ID,
        clientSecret: createAppleClientSecret({
          teamId: AUTH_APPLE_TEAM_ID,
          keyId: AUTH_APPLE_KEY_ID,
          clientId: AUTH_APPLE_ID,
          privateKey: AUTH_APPLE_PRIVATE_KEY,
        }),
      }),
    ]
  } catch (error) {
    logger.error('apple_client_secret_invalid', { reason: (error as Error).message })
    return []
  }
}

export const authCallbacks = {
  signIn: async ({ account, profile }: { account?: Account | null; profile?: Profile }) => {
    if (!isOAuthProvider(account?.provider)) return true
    if (!account.providerAccountId) return false
    const identity = oauthIdentity(account.provider, profile)
    if (!identity) return false

    const customer = await loginOAuthCustomer({
      provider: account.provider,
      providerAccountId: account.providerAccountId,
      ...identity,
    })
    if (!customer) return false

    await RECORD_LOGIN({ user_id: customer.id, provider: account.provider })
    return true
  },
  jwt: async ({ token, account }: { token: JWT; account?: Account | null }) => {
    const result =
      isOAuthProvider(account?.provider) && account.providerAccountId
        ? await getOAuthUser({
            provider: account.provider,
            providerAccountId: account.providerAccountId,
          })
        : await getUserByEmail({ email: token.email as string })

    // Unknown/deleted user ends the session. A role-less customer keeps theirs.
    // So does any account that is not `active` (disabled, pending deletion): the server guards
    // (requiredWebAuth) already treat it as a guest, and a cookie that still decodes to a user
    // made the client guards and the server redirect each other forever (/welcome <-> /).
    if (!result || result.status !== 'active') {
      return null
    }

    return {
      ...token,
      email: result.email,
      name: result.name,
      user: {
        role: result.role ? { id: result.role.id, name: result.role.name } : null,
        user_id: result.id,
        auth_version: result.auth_version,
        email: result.email,
        name: result.name,
      },
    }
  },
  session: ({ session, token }: { session: { user: User; expires: string }; token: JWT }) => {
    session.user = { ...token.user, ...session.user }
    return session
  },
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: {
    strategy: 'jwt',
  },
  cookies: {
    // Apple posts back cross-site (form_post); a Lax callback-url cookie would not be sent and the
    // post-login redirect would fall back to "/". Auth.js relaxes state/nonce itself.
    ...(process.env.NODE_ENV === 'production' && {
      callbackUrl: { options: { sameSite: 'none', secure: true } },
    }),
    ...(process.env.APP_ENV === 'PROD' && {
      sessionToken: { options: { sameSite: 'none', secure: true } },
    }),
  },
  providers: [
    Google,
    ...appleProviders(),
    Credentials({
      credentials: {
        name: {},
        password: {},
      },
      authorize: customerAuthorize,
    }),
  ],
  callbacks: authCallbacks,
  pages: {
    signIn: '/login',
  },
})
