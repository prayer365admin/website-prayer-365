import { describe, expect, it } from 'vitest'
import { canUseNav, requirementForPath, type NavPermission } from './nav-access'

type GrantScope = 'any' | 'own'
type GrantRows = Record<string, GrantScope>[]

/** Minimal stand-in for the accesscontrol Permission the hook returns. */
const grants = (rows: GrantRows): NavPermission => ({
  readAny: (subject: string) => ({ granted: rows.some((r) => r[subject] === 'any') }),
  readOwn: (subject: string) => ({ granted: rows.some((r) => r[subject] === 'own') }),
  createAny: (subject: string) => ({ granted: rows.some((r) => r[subject] === 'any') }),
  createOwn: (subject: string) => ({ granted: rows.some((r) => r[subject] === 'own') }),
  updateAny: (subject: string) => ({ granted: rows.some((r) => r[subject] === 'any') }),
  updateOwn: (subject: string) => ({ granted: rows.some((r) => r[subject] === 'own') }),
  deleteAny: (subject: string) => ({ granted: rows.some((r) => r[subject] === 'any') }),
  deleteOwn: (subject: string) => ({ granted: rows.some((r) => r[subject] === 'own') }),
})

describe('requirementForPath', () => {
  it('leaves the dashboard open to every staff account', () => {
    expect(requirementForPath('/dashboard')).toBeNull()
  })

  it('resolves a church sub-page to its own subject', () => {
    expect(requirementForPath('/dashboard/churches/c1/prayers')).toEqual({
      subject: 'prayer_prayer',
      actions: ['read'],
    })
    expect(requirementForPath('/dashboard/churches/c1/requests/r1')).toEqual({
      subject: 'prayer_request',
      actions: ['read'],
    })
    expect(requirementForPath('/dashboard/churches/c1/analytics')).toEqual({
      subject: 'prayer_analytics',
      actions: ['read'],
    })
  })

  it('falls back to church read for the church list and the church home', () => {
    expect(requirementForPath('/dashboard/churches')).toEqual({
      subject: 'prayer_church',
      actions: ['read'],
    })
    expect(requirementForPath('/dashboard/churches/c1')).toEqual({
      subject: 'prayer_church',
      actions: ['read'],
    })
  })

  it('allows an address with no rule, such as a page every staff account may open', () => {
    expect(requirementForPath('/dashboard/elsewhere')).toBeNull()
  })

  it('guards the customers list with the customer subject, not the staff subject', () => {
    expect(requirementForPath('/dashboard/customer')).toEqual({
      subject: 'prayer_customer',
      actions: ['read'],
      scope: 'central',
    })
  })

  it('marks the central pages as platform-wide', () => {
    expect(requirementForPath('/dashboard/central/churches')).toEqual({
      subject: 'prayer_church',
      actions: ['read'],
      scope: 'central',
    })
  })
})

describe('canUseNav', () => {
  it('passes without a requirement', () => {
    expect(canUseNav(grants([]), null)).toBe(true)
  })

  it('passes when the grant is held for every scope', () => {
    expect(
      canUseNav(grants([{ prayer_church: 'any' }]), requirementForPath('/dashboard/churches')),
    ).toBe(true)
  })

  it('passes when the grant is held only for the caller own scope', () => {
    expect(
      canUseNav(
        grants([{ prayer_voice_submission: 'own' }]),
        requirementForPath('/dashboard/my-voice'),
      ),
    ).toBe(true)
  })

  it('fails when the subject is missing', () => {
    expect(canUseNav(grants([]), requirementForPath('/dashboard/user-management/role'))).toBe(false)
  })

  it('refuses a central page for an account without a platform scope', () => {
    expect(
      canUseNav(
        grants([{ prayer_church: 'any' }]),
        requirementForPath('/dashboard/central/churches'),
        { central: false },
      ),
    ).toBe(false)
    expect(
      canUseNav(
        grants([{ prayer_church: 'any' }]),
        requirementForPath('/dashboard/central/churches'),
        { central: true },
      ),
    ).toBe(true)
  })

  it('fails when the held subject is not the one the address needs', () => {
    expect(
      canUseNav(
        grants([{ prayer_administrator: 'any' }]),
        requirementForPath('/dashboard/customer'),
      ),
    ).toBe(false)
  })
})
