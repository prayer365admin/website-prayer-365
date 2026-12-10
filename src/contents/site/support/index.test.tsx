import { PASTORAL_CARE } from '@/components/site/support-hotline'
import { SITE_MESSAGES } from '@/i18n/messages'
import { renderWithProviders } from '@/test/frontend/render'
import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import ContentsSiteSupport from '.'

describe('ContentsSiteSupport', () => {
  afterEach(() => {
    PASTORAL_CARE.number = ''
  })

  it('shows the email, the parish route and no phone row while no verified number exists', () => {
    renderWithProviders(<ContentsSiteSupport locale="en" />)

    expect(screen.getByRole('heading', { level: 1, name: 'Pastoral Care & Support' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'prayer@prayer365.eu' }).getAttribute('href')).toBe(
      'mailto:prayer@prayer365.eu',
    )
    expect(screen.getByRole('link', { name: 'Find a parish' }).getAttribute('href')).toBe(
      '/churches',
    )
    expect(screen.queryByText('Phone')).toBeNull()
    expect(document.querySelector('a[href^="tel:"]')).toBeNull()
  })

  it('adds the phone row once a verified number exists', () => {
    PASTORAL_CARE.number = '+372 644 1483'
    renderWithProviders(<ContentsSiteSupport locale="en" />)

    expect(screen.getByText('Phone')).toBeTruthy()
    expect(screen.getByRole('link', { name: '+372 644 1483' }).getAttribute('href')).toBe(
      'tel:+3726441483',
    )
  })

  it('renders the copy in the requested language', () => {
    renderWithProviders(<ContentsSiteSupport locale="et" />)

    expect(
      screen.getByRole('heading', { level: 1, name: SITE_MESSAGES.et.supportTitle }),
    ).toBeTruthy()
  })
})
