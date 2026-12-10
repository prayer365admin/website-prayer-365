import { SiteLocale } from '@/config/site-locale'
import { SiteI18nProvider } from '@/i18n/site-i18n'
import { renderWithProviders } from '@/test/frontend/render'
import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PrayerTextPanel from './prayer-text-panel'

/*
 * The panel is the only surface that puts the written prayer beside its audio.
 * Its responsiveness is pure CSS (no matchMedia), so the classes ARE the
 * behaviour: `hidden` + `lg:block` for the text, `lg:hidden` for the toggle.
 */
const render = (props: Parameters<typeof PrayerTextPanel>[0], locale: SiteLocale = 'en') =>
  renderWithProviders(
    <SiteI18nProvider initialLocale={locale}>
      <PrayerTextPanel {...props} />
    </SiteI18nProvider>,
  )

const bodyOf = (button: HTMLElement) =>
  document.getElementById(button.getAttribute('aria-controls')!)!

describe('prayer text panel', () => {
  it('starts collapsed and opens the prayer text from the toggle', () => {
    render({ html: '<p>Be still and know.</p>' })

    const button = screen.getByRole('button', { name: 'Read the prayer' })
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(bodyOf(button).classList.contains('hidden')).toBe(true)

    fireEvent.click(button)

    const openButton = screen.getByRole('button', { name: 'Hide the prayer' })
    expect(openButton.getAttribute('aria-expanded')).toBe('true')
    expect(bodyOf(openButton).classList.contains('block')).toBe(true)
    expect(bodyOf(openButton).textContent).toContain('Be still and know.')
  })

  it('keeps the text open on desktop and hides the toggle there', () => {
    render({ html: '<p>Be still.</p>' })

    const button = screen.getByRole('button', { name: 'Read the prayer' })
    expect(button.classList.contains('lg:hidden')).toBe(true)
    expect(bodyOf(button).classList.contains('lg:block')).toBe(true)
    // The desktop heading carries the same label the hidden button shows on phones.
    expect(screen.getByText('Read the prayer', { selector: 'p' })).toBeTruthy()
  })

  it('stays collapsed at every width when asked to', () => {
    render({ html: '<p>Be still.</p>', openOnDesktop: false })

    const button = screen.getByRole('button', { name: 'Read the prayer' })
    expect(button.classList.contains('lg:hidden')).toBe(false)
    expect(bodyOf(button).classList.contains('lg:block')).toBe(false)
    expect(screen.queryByText('Read the prayer', { selector: 'p' })).toBeNull()
  })

  it('drops speech-only audio tags from the visible text', () => {
    render({ html: '<p>[warm] Be still.</p>' })

    const body = bodyOf(screen.getByRole('button', { name: 'Read the prayer' }))
    expect(body.textContent).toContain('Be still.')
    expect(body.textContent).not.toContain('[warm]')
  })

  it('renders nothing for empty or whitespace-only text', () => {
    render({ html: '   ' })

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('translates the toggle label in every locale', () => {
    const labels: Record<Exclude<SiteLocale, 'en'>, [string, string]> = {
      et: ['Loe palvet', 'Peida palve'],
      sv: ['Läs bönen', 'Dölj bönen'],
      fi: ['Lue rukous', 'Piilota rukous'],
    }

    for (const [locale, [show, hide]] of Object.entries(labels)) {
      const { unmount } = render({ html: '<p>Be still.</p>' }, locale as SiteLocale)
      const button = screen.getByRole('button', { name: show })
      fireEvent.click(button)
      expect(screen.getByRole('button', { name: hide })).toBeTruthy()
      unmount()
    }
  })
})
