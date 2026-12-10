import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SiteI18nProvider } from '@/i18n/site-i18n'
import { axiosMock, renderWithProviders, sessionMock } from '@/test/frontend/render'
import GeneralPrayerAudio from './general-prayer-audio'

const SLUG = 'paivapalve-4'
const SRC = `https://cdn.test/general/${SLUG}.mp3`

const signIn = (userId: string | null) => {
  sessionMock.mockReturnValue(
    userId ? { data: { user: { user_id: userId } }, status: 'authenticated' } : null,
  )
}

/** Mounts the reader player, presses play and plays `seconds` of wall-clock audio. */
const listen = (seconds: number) => {
  const { unmount } = renderWithProviders(
    <SiteI18nProvider initialLocale="en">
      <GeneralPrayerAudio slug={SLUG} src={SRC} />
    </SiteI18nProvider>,
  )
  const audio = document.querySelector('audio') as HTMLAudioElement
  audio.play = vi.fn(async () => {})
  fireEvent.click(screen.getByRole('button', { name: 'Play prayer audio' }))
  Object.defineProperty(audio, 'paused', { configurable: true, value: false })
  for (let time = 0.5; time <= seconds; time += 0.5) {
    Object.defineProperty(audio, 'currentTime', { configurable: true, value: time })
    fireEvent.timeUpdate(audio)
  }
  return unmount
}

const posted = (eventType: string) =>
  axiosMock.post.mock.calls.filter(
    ([, body]) => (body as { events: { eventType: string }[] }).events[0].eventType === eventType,
  )

const remainder = () =>
  JSON.parse(window.localStorage.getItem('prayer-listen-remainder:u1') ?? 'null').seconds as number

describe('GeneralPrayerAudio', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    axiosMock.post.mockResolvedValue({ data: {} })
  })

  it('records listens only while signed in and carries the unsent remainder across sign-out and sign-in', async () => {
    signIn('u1')
    const firstUnmount = listen(90)

    await waitFor(() => expect(posted('prayer_listen')).toHaveLength(1))
    await waitFor(() => expect(posted('prayer_listen_minute')).toHaveLength(1))
    expect(axiosMock.post).toHaveBeenCalledWith('/api/v1/site/analytics-events', {
      events: [
        expect.objectContaining({
          eventType: 'prayer_listen',
          resourceId: `general-prayer:${SLUG}`,
        }),
      ],
    })
    await waitFor(() => expect(remainder()).toBe(30))
    firstUnmount()

    // Guest: nothing is posted and the stored 30 unsent seconds are left untouched.
    signIn(null)
    const guestUnmount = listen(120)
    expect(axiosMock.post).toHaveBeenCalledTimes(2)
    expect(remainder()).toBe(30)
    guestUnmount()

    signIn('u1')
    const secondUnmount = listen(30)

    await waitFor(() => expect(posted('prayer_listen')).toHaveLength(2))
    await waitFor(() => expect(posted('prayer_listen_minute')).toHaveLength(2))
    secondUnmount()
  })
})
