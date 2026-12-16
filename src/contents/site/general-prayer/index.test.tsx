import { SiteI18nProvider } from '@/i18n/site-i18n'
import { GeneralPrayerSiteOutput } from '@/models/general-prayer'
import { renderWithProviders } from '@/test/frontend/render'
import { fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GeneralPrayerCycle from './index'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

const cycle = (length: number): GeneralPrayerSiteOutput[] =>
  Array.from({ length }, (_, i) => ({
    slug: `paivapalve-${i + 1}`,
    sequence: i + 1,
    title: `Prayer title ${i + 1}`,
    introduction: null,
    verse: null,
    verseReference: null,
    liturgicalNote: null,
    body: '<p>Body</p>',
    references: null,
    languageCode: 'en',
    audioUrl: null,
    durationSeconds: null,
  }))

const render = (length: number, todaySequence: number | null) =>
  renderWithProviders(
    <SiteI18nProvider initialLocale="en">
      <GeneralPrayerCycle
        cycle={cycle(length)}
        requestedLanguage="en"
        todaySequence={todaySequence}
      />
    </SiteI18nProvider>,
  )

afterEach(() => window.history.replaceState(null, '', '/'))

describe('general prayer cycle pagination', () => {
  it('shows one page of 12 and no pager when the cycle fits on a page', () => {
    render(12, 1)
    expect(screen.getAllByRole('listitem')).toHaveLength(12)
    expect(screen.queryByRole('navigation', { name: 'Prayer cycle pages' })).toBeNull()
  })

  it('opens on the page that holds today, with global "N of total" badges', () => {
    render(27, 14)
    expect(screen.getAllByRole('listitem')).toHaveLength(12)
    expect(screen.getByText('Prayer 13 of 27')).toBeTruthy()
    expect(screen.getByText('Prayer 24 of 27')).toBeTruthy()
    expect(screen.getByText('Showing 13–24 of 27 prayers')).toBeTruthy()
  })

  it('moves between pages and puts the page in the URL', () => {
    window.scrollTo = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
    render(27, 1)
    fireEvent.click(screen.getByRole('button', { name: '3' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('Showing 25–27 of 27 prayers')).toBeTruthy()
    expect(window.location.search).toBe('?page=3')
  })

  it('honours ?page= on load', () => {
    window.history.replaceState(null, '', '/?page=2')
    render(27, 1)
    expect(screen.getByText('Showing 13–24 of 27 prayers')).toBeTruthy()
  })

  it('keeps the default page for an out-of-range ?page=', () => {
    window.history.replaceState(null, '', '/?page=99')
    render(27, 1)
    expect(screen.getByText('Showing 1–12 of 27 prayers')).toBeTruthy()
  })
})
