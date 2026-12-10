import { describe, expect, it } from 'vitest'
import { pickGeneralPrayerRow, recipientLanguage } from './general-prayer-language'

const row = (language_code: string, id = language_code) => ({ id, language_code })

describe('pickGeneralPrayerRow', () => {
  const rows = [row('et'), row('fi')]

  it('returns the row in the requested language', () => {
    expect(pickGeneralPrayerRow(rows, 'fi')?.id).toBe('fi')
  })

  it('falls back to Estonian when the translation is missing', () => {
    expect(pickGeneralPrayerRow(rows, 'sv')?.id).toBe('et')
  })

  it('trims space-padded CHAR(5) codes on both sides', () => {
    expect(pickGeneralPrayerRow(rows, 'et  ')?.id).toBe('et')
    expect(pickGeneralPrayerRow([row('fi   ')], 'fi')?.id).toBe('fi   ')
  })

  it('returns null when neither the wanted language nor Estonian is present', () => {
    expect(pickGeneralPrayerRow([row('fi')], 'sv')).toBeNull()
  })
})

describe('recipientLanguage', () => {
  it('defaults to English for an empty locale', () => {
    expect(recipientLanguage(null)).toBe('en')
    expect(recipientLanguage(undefined)).toBe('en')
    expect(recipientLanguage('  ')).toBe('en')
  })

  it('returns the trimmed locale otherwise', () => {
    expect(recipientLanguage('fi        ')).toBe('fi')
  })
})
