import { SITE_MESSAGES } from '@/i18n/messages'
import { SiteI18nProvider } from '@/i18n/site-i18n'
import {
  axiosMock,
  pushMock,
  renderWithProviders,
  sessionMock,
  signInMock,
} from '@/test/frontend/render'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ContentsSiteSignIn from '.'

const { hardNavigate } = vi.hoisted(() => ({ hardNavigate: vi.fn() }))
// Sign-in ends in a FULL page load (plan 025), never a client navigation.
vi.mock('@/utils/hard-navigate', () => ({ hardNavigate }))

const en = SITE_MESSAGES.en

const renderPage = () =>
  renderWithProviders(
    <SiteI18nProvider initialLocale="en">
      <ContentsSiteSignIn locale="en" />
    </SiteI18nProvider>,
  )

const fillAndSubmit = async (email = 'maria@example.com', password = 'Secret@123') => {
  await userEvent.type(screen.getByLabelText(en.signInIdentifierLabel), email)
  await userEvent.type(screen.getByLabelText(en.signInPasswordLabel), password)
  await userEvent.click(screen.getByRole('button', { name: new RegExp(en.signInSubmit) }))
}

describe('Customer sign-in (W01)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    signInMock.mockResolvedValue({ error: undefined, code: undefined })
    sessionMock.mockReturnValue({ data: { user: { user_id: 'u1' } } })
    axiosMock.get.mockResolvedValue({
      data: { result: { churchStepDone: true, localeStepDone: true, completed: true } },
    })
  })

  it('renders the designed sign-in screen', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: en.signInTitle })).toBeTruthy()
    expect(screen.getByText(en.signInQuote)).toBeTruthy()
    expect(screen.getByRole('link', { name: en.signInForgot }).getAttribute('href')).toBe(
      '/forgot-password',
    )
    expect(
      screen.getByRole('link', { name: new RegExp(en.signInBeginFellowship) }).getAttribute('href'),
    ).toBe('/register')
    // Aside is part of the page.
    expect(screen.getByText(en.sealTitle)).toBeTruthy()
  })

  it('signs in with the trimmed email and loads the home page once setup is complete', async () => {
    renderPage()
    await fillAndSubmit('  maria@example.com ')

    expect(signInMock).toHaveBeenCalledWith('credentials', {
      name: 'maria@example.com',
      password: 'Secret@123',
      redirect: false,
    })
    await waitFor(() => expect(hardNavigate).toHaveBeenCalledWith('/'))
    // Regression guard (plan 025): a client push after the session changed
    // replays the router cache collected before sign-in (a guest visit of a
    // protected page stays cached as its `/login` redirect).
    expect(pushMock).not.toHaveBeenCalled()
    expect(axiosMock.get).toHaveBeenCalledWith('/api/v1/site/me/setup-progress')
    expect(JSON.parse(localStorage.getItem('prayer365.setupProgress.u1') ?? '{}')).toMatchObject({
      completed: true,
    })
  })

  it('goes to /customer/setup while setup is incomplete', async () => {
    axiosMock.get.mockResolvedValue({
      data: { result: { churchStepDone: true, localeStepDone: false, completed: false } },
    })
    renderPage()
    await fillAndSubmit('maria@example.com')

    await waitFor(() => expect(hardNavigate).toHaveBeenCalledWith('/customer/setup'))
  })

  it('goes to the home page without asking again when this browser already asked', async () => {
    localStorage.setItem(
      'prayer365.setupProgress.u1',
      JSON.stringify({ churchStepDone: false, localeStepDone: false, completed: false }),
    )
    renderPage()
    await fillAndSubmit('maria@example.com')

    await waitFor(() => expect(hardNavigate).toHaveBeenCalledWith('/'))
    expect(axiosMock.get).not.toHaveBeenCalled()
  })

  it('falls back to the home page when progress cannot be read', async () => {
    axiosMock.get.mockRejectedValue(new Error('network down'))
    renderPage()
    await fillAndSubmit('maria@example.com')

    await waitFor(() => expect(hardNavigate).toHaveBeenCalledWith('/'))
  })

  it('requires both fields before calling sign-in', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: new RegExp(en.signInSubmit) }))

    expect(await screen.findByText(en.signInIdentifierRequired)).toBeTruthy()
    expect(await screen.findByText(en.signInPasswordRequired)).toBeTruthy()
    expect(signInMock).not.toHaveBeenCalled()
  })

  it('does not show required errors while typing, only after submit', async () => {
    renderPage()
    const email = screen.getByLabelText(en.signInIdentifierLabel)
    await userEvent.type(email, 'a')
    await userEvent.clear(email)

    expect(screen.queryByText(en.signInIdentifierRequired)).toBeNull()
  })

  it('locks the fields while signing in', async () => {
    let resolve!: (v: unknown) => void
    signInMock.mockReturnValue(new Promise((r) => (resolve = r)))
    renderPage()
    await fillAndSubmit()

    await waitFor(() =>
      expect(screen.getByLabelText(en.signInIdentifierLabel)).toHaveProperty('disabled', true),
    )
    expect(screen.getByLabelText(en.signInPasswordLabel)).toHaveProperty('disabled', true)

    resolve({ error: undefined })
    await waitFor(() => expect(hardNavigate).toHaveBeenCalledWith('/'))
  })

  it('sends an unverified customer to the verify page', async () => {
    signInMock.mockResolvedValue({ error: 'x', code: 'EMAIL_NOT_VERIFIED' })
    renderPage()
    await fillAndSubmit()

    expect(pushMock).toHaveBeenCalledWith('/verify-account?email=maria%40example.com')
  })

  it.each(['INVALID_CREDENTIALS', 'PASSWORD_INVALID', 'USER_NOT_FOUND'])(
    'shows one credentials message for %s (no account enumeration)',
    async (code) => {
      signInMock.mockResolvedValue({ error: 'x', code })
      renderPage()
      await fillAndSubmit()

      expect(await screen.findByText(en.signInErrorCredentials)).toBeTruthy()
      expect(pushMock).not.toHaveBeenCalled()
    },
  )

  it('shows the general error for an unexpected failure', async () => {
    signInMock.mockResolvedValue({ error: 'Configuration', code: undefined })
    renderPage()
    await fillAndSubmit()

    expect(await screen.findByText(en.error)).toBeTruthy()
  })

  it('starts Apple OAuth into customer setup', async () => {
    renderPage()

    const apple = screen.getByRole('button', { name: en.signInApple })
    expect(apple).toHaveProperty('disabled', false)
    await userEvent.click(apple)

    expect(signInMock).toHaveBeenCalledWith('apple', { redirectTo: '/customer/setup' })
    expect(screen.getByRole('button', { name: en.signInGoogle })).toHaveProperty('disabled', true)
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('starts Google OAuth into customer setup', async () => {
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: en.signInGoogle }))

    expect(signInMock).toHaveBeenCalledWith('google', { redirectTo: '/customer/setup' })
    const google = screen.getByRole('button', { name: en.signInGoogle })
    expect(google).toHaveProperty('disabled', true)
    expect(google.className).toContain('disabled:border-neutral-200')
    expect(google.className).toContain('disabled:text-neutral-200')
    expect(pushMock).not.toHaveBeenCalled()
  })
})
