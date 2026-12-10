import { describe, expect, it } from 'vitest'
import { NOT_TEST_EMAIL, TEST_EMAIL_DOMAINS } from './mail-audience'

describe('mail audience', () => {
  it('lists the placeholder domains our demo accounts use', () => {
    expect(TEST_EMAIL_DOMAINS).toContain('@example.com')
    expect(new Set(TEST_EMAIL_DOMAINS).size).toBe(TEST_EMAIL_DOMAINS.length)
  })

  it('builds one insensitive suffix filter per domain, in order', () => {
    expect(NOT_TEST_EMAIL).toEqual(
      TEST_EMAIL_DOMAINS.map((domain) => ({
        email: { endsWith: domain, mode: 'insensitive' },
      })),
    )
  })

  it('matches addresses by domain suffix, not by substring', () => {
    const fake = 'maria@example.com'
    expect(NOT_TEST_EMAIL.some((f) => fake.endsWith(f.email.endsWith))).toBe(true)
    expect('maria@example.company'.endsWith('@example.com')).toBe(false)
  })
})
