/**
 * Addresses that can never receive mail: demo and UAT accounts plus common
 * placeholders. A hard bounce costs sender reputation and the daily prayer is
 * the send that repeats, so bulk audiences skip them.
 */
export const TEST_EMAIL_DOMAINS = [
  '@example.com',
  '@example.org',
  '@example.net',
  '@test.com',
  '@localhost',
] as const

/** Prisma `where.NOT` value: every address except the test domains. */
export const NOT_TEST_EMAIL = TEST_EMAIL_DOMAINS.map((domain) => ({
  email: { endsWith: domain, mode: 'insensitive' as const },
}))
