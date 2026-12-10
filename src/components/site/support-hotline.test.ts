import { afterEach, describe, expect, it } from 'vitest'
import { PASTORAL_CARE, dialHref, pastoralCareAction } from './support-hotline'

const originalNumber = PASTORAL_CARE.number

afterEach(() => {
  PASTORAL_CARE.number = originalNumber
})

describe('dialHref', () => {
  it('strips the spacing a displayed number carries', () => {
    expect(dialHref('+372 644 1483')).toBe('tel:+3726441483')
    expect(dialHref('+372 (0) 644-1483')).toBe('tel:+37206441483')
  })

  it('keeps a leading plus and drops anything else', () => {
    expect(dialHref('372 644 1483')).toBe('tel:3726441483')
  })
})

describe('pastoralCareAction', () => {
  it('falls back to the support page while no verified number exists', () => {
    PASTORAL_CARE.number = ''

    expect(pastoralCareAction()).toEqual({ href: '/support', number: null })
  })

  it('dials the verified number once one is set', () => {
    PASTORAL_CARE.number = '+372 644 1483'

    expect(pastoralCareAction()).toEqual({ href: 'tel:+3726441483', number: '+372 644 1483' })
  })
})
