import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const post = vi.hoisted(() =>
  vi.fn<(url: string, body: unknown) => Promise<object>>(async () => ({})),
)
vi.mock('axios', () => ({ default: { post } }))
import { usePrayerListenTracking } from './prayer-listen-tracking'

const audio = (currentTime: number, paused = false, playbackRate = 1) =>
  ({ currentTime, paused, playbackRate }) as unknown as HTMLAudioElement

const eventsOf = (eventType: string) =>
  post.mock.calls.filter(
    ([, body]) => (body as { events: { eventType: string }[] }).events[0].eventType === eventType,
  )

describe('usePrayerListenTracking', () => {
  beforeEach(() => {
    post.mockClear()
    window.localStorage.clear()
  })

  it('reports one prayer_listen per page view, not per play', () => {
    const { result } = renderHook(() => usePrayerListenTracking({ resourceId: 'p1', userId: 'u1' }))

    act(() => {
      result.current.onPlayStart()
      result.current.onPlayStart()
    })

    expect(eventsOf('prayer_listen')).toHaveLength(1)
    expect(post).toHaveBeenCalledWith('/api/v1/site/analytics-events', {
      events: [expect.objectContaining({ eventType: 'prayer_listen', resourceId: 'p1' })],
    })
  })

  it('records nothing for a guest and stores nothing', () => {
    const { result } = renderHook(() => usePrayerListenTracking({ resourceId: 'p1', userId: null }))

    act(() => {
      result.current.onPlayStart()
      result.current.onTimeUpdate(audio(70))
    })

    expect(post).not.toHaveBeenCalled()
    expect(window.localStorage.length).toBe(0)
  })

  it('reports one prayer_listen_minute per sixty seconds of playback', async () => {
    const { result } = renderHook(() => usePrayerListenTracking({ resourceId: 'p1', userId: 'u1' }))

    act(() => result.current.onTimeUpdate(audio(30)))
    expect(eventsOf('prayer_listen_minute')).toHaveLength(0)

    act(() => result.current.onTimeUpdate(audio(60)))

    await waitFor(() => expect(eventsOf('prayer_listen_minute')).toHaveLength(1))
  })

  it('ignores the jump of a seek', async () => {
    const { result } = renderHook(() => usePrayerListenTracking({ resourceId: 'p1', userId: 'u1' }))

    act(() => result.current.onTimeUpdate(audio(10)))
    act(() => result.current.onSeekStart())
    act(() => result.current.onTimeUpdate(audio(300)))
    act(() => result.current.onSeekEnd(audio(300)))
    act(() => result.current.onTimeUpdate(audio(310)))

    await Promise.resolve()
    expect(eventsOf('prayer_listen_minute')).toHaveLength(0)
  })

  it('combines sub-minute listening across two prayers for the same user', async () => {
    const first = renderHook(() => usePrayerListenTracking({ resourceId: 'p1', userId: 'u1' }))
    act(() => first.result.current.onTimeUpdate(audio(40)))
    first.unmount()

    const second = renderHook(() => usePrayerListenTracking({ resourceId: 'p2', userId: 'u1' }))
    act(() => second.result.current.onTimeUpdate(audio(40)))

    await waitFor(() => expect(eventsOf('prayer_listen_minute')).toHaveLength(1))
  })
})
