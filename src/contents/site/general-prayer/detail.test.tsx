import { SiteI18nProvider } from '@/i18n/site-i18n'
import { GeneralPrayerSiteOutput } from '@/models/general-prayer'
import { renderWithProviders } from '@/test/frontend/render'
import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import GeneralPrayerDetail from './detail'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

/*
 * Both copy fields are optional and both are easy to lose on the way from the row
 * to the DOM (they are absent from the DTO, or the block is dropped in a refactor),
 * so assert them by text rather than by markup.
 */
const prayer = (overrides: Partial<GeneralPrayerSiteOutput> = {}): GeneralPrayerSiteOutput => ({
  slug: 'paivapalve-4',
  sequence: 4,
  title: 'Nad võivad elada julgelt',
  introduction: null,
  verse: 'Ma olen hea karjane',
  verseReference: 'Jh 10,11',
  liturgicalNote: null,
  body: '<p>Issand, hoia meid oma armus.</p>',
  references: 'Hs 34,28',
  languageCode: 'et',
  audioUrl: null,
  durationSeconds: null,
  ...overrides,
})

const render = (
  data: GeneralPrayerSiteOutput,
  requestedLanguage: 'en' | 'et' | 'fi' | 'sv' = 'en',
) =>
  renderWithProviders(
    <SiteI18nProvider initialLocale="en">
      <GeneralPrayerDetail
        prayer={data}
        sentOn="16.11.2026"
        requestedLanguage={requestedLanguage}
      />
    </SiteI18nProvider>,
  )

describe('general prayer reader', () => {
  it('renders the introduction as a lead-in above the prayer text', () => {
    render(prayer({ introduction: '<p>See palve avab pühapäeva teema.</p>' }))

    expect(screen.getByText('See palve avab pühapäeva teema.')).toBeTruthy()
  })

  it('renders the liturgical note for the Sundays that carry one', () => {
    render(prayer({ liturgicalNote: 'EELVIIMANE PÜHAPÄEV KIRIKUAASTAS' }))

    expect(screen.getByText('EELVIIMANE PÜHAPÄEV KIRIKUAASTAS')).toBeTruthy()
  })

  it('renders nothing extra when both fields are empty', () => {
    render(prayer())

    expect(screen.getByRole('heading', { name: 'Nad võivad elada julgelt' })).toBeTruthy()
    expect(screen.queryByText('EELVIIMANE PÜHAPÄEV KIRIKUAASTAS')).toBeNull()
  })

  it('says so only when the Estonian fallback was used', () => {
    render(prayer({ languageCode: 'et' }), 'en')
    expect(screen.getByText('The prayer text is in Estonian.')).toBeTruthy()
  })

  it('shows no fallback note when the reader language is the content language', () => {
    render(prayer({ languageCode: 'fi' }), 'fi')
    expect(screen.queryByText('The prayer text is in Estonian.')).toBeNull()
  })
})
