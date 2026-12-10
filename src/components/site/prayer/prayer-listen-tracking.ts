'use client'

import axios from 'axios'
import { useRef } from 'react'

const LISTEN_REMAINDER_PREFIX = 'prayer-listen-remainder'

type ListenRemainder = {
  pendingKey: string | null
  seconds: number
  week: string
}

const weekKey = (date = new Date()) => {
  const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  return new Date(midnight - ((date.getUTCDay() + 6) % 7) * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)
}

const remainderKey = (userId: string) => `${LISTEN_REMAINDER_PREFIX}:${userId}`

const emptyRemainder = (): ListenRemainder => ({ pendingKey: null, seconds: 0, week: weekKey() })

const readRemainder = (userId: string): ListenRemainder | null => {
  try {
    const raw = window.localStorage.getItem(remainderKey(userId))
    if (!raw) return null
    const value: unknown = JSON.parse(raw)
    if (
      !value ||
      typeof value !== 'object' ||
      !('week' in value) ||
      value.week !== weekKey() ||
      !('seconds' in value) ||
      typeof value.seconds !== 'number' ||
      !Number.isFinite(value.seconds) ||
      value.seconds < 0
    ) {
      return null
    }
    return {
      pendingKey:
        'pendingKey' in value && typeof value.pendingKey === 'string' ? value.pendingKey : null,
      seconds: value.seconds,
      week: value.week,
    }
  } catch {
    return null
  }
}

const writeRemainder = (userId: string, value: ListenRemainder) => {
  try {
    window.localStorage.setItem(remainderKey(userId), JSON.stringify(value))
  } catch {
    // Playback and analytics must continue when browser storage is unavailable.
  }
}

/** Callbacks `AudioPlayer` observes; spread them onto the player. */
export type PrayerListenTracking = {
  onPlayStart: () => void
  onPause: (audio: HTMLAudioElement) => void
  onEnded: (audio: HTMLAudioElement) => void
  onSeekStart: () => void
  onSeekEnd: (audio: HTMLAudioElement) => void
  onTimeUpdate: (audio: HTMLAudioElement) => void
}

/**
 * Records the listen analytics behind Home's streak and "mins this week" for one player:
 * one `prayer_listen` per page view and one `prayer_listen_minute` per full minute of wall-clock
 * playback. Guests are ignored entirely — no request, no localStorage write — because the habit
 * metrics are per member and the analytics route rejects anonymous callers.
 */
export function usePrayerListenTracking({
  resourceId,
  userId,
}: {
  /** Sent as analytics `resourceId`. */
  resourceId: string
  /** Signed-in user. Missing (guest, or session still loading) = every handler is a no-op. */
  userId: string | null | undefined
}): PrayerListenTracking {
  const listenReported = useRef(false)
  const seeking = useRef(false)
  // Wall-clock seconds actually played this page view, and minutes already reported.
  const listened = useRef({
    last: 0,
    loaded: false,
    pendingKey: null as string | null,
    reporting: false,
    seconds: 0,
    week: '',
  })

  // Analytics must never block playback, so failures are ignored.
  const track = (eventType: 'prayer_listen' | 'prayer_listen_minute', eventKey: string) =>
    axios
      .post('/api/v1/site/analytics-events', {
        events: [{ eventKey, eventType, occurredAt: new Date().toISOString(), resourceId }],
      })
      .then(() => true)
      .catch(() => false)

  const persistListening = (uid: string) => {
    const state = listened.current
    writeRemainder(uid, {
      pendingKey: state.pendingKey,
      seconds: state.seconds,
      week: state.week,
    })
  }

  const loadListening = (uid: string) => {
    const state = listened.current
    if (state.loaded) return
    const stored = readRemainder(uid) ?? emptyRemainder()
    state.loaded = true
    state.pendingKey = stored.pendingKey
    state.seconds = stored.seconds
    state.week = stored.week
  }

  const reportMinutes = async (uid: string) => {
    const state = listened.current
    if (state.reporting) return
    state.reporting = true
    while (state.seconds >= 60) {
      state.pendingKey ||= crypto.randomUUID()
      const eventKey = state.pendingKey
      persistListening(uid)
      if (!(await track('prayer_listen_minute', eventKey))) break

      // Re-read before subtracting so a navigation or another player cannot overwrite seconds
      // accumulated while this request was in flight. The stable key keeps retries idempotent.
      const latest = readRemainder(uid)
      if (latest?.pendingKey === eventKey) {
        state.seconds = Math.max(0, latest.seconds - 60)
        state.pendingKey = null
        state.week = latest.week
        persistListening(uid)
      } else if (latest) {
        state.seconds = latest.seconds
        state.pendingKey = latest.pendingKey
        state.week = latest.week
      } else {
        state.seconds = Math.max(0, state.seconds - 60)
        state.pendingKey = null
      }
    }
    state.reporting = false
  }

  const reportListen = () => {
    if (!userId) return
    if (listenReported.current) return
    listenReported.current = true
    void track('prayer_listen', crypto.randomUUID())
  }

  /**
   * Feeds Home "mins this week": unfinished seconds persist across prayers and page visits, and one
   * prayer_listen_minute is recorded whenever their total reaches 60. Uses wall-clock playback time,
   * so faster playback does not inflate the metric; jumps from seeking are skipped.
   */
  const trackListening = (audio: HTMLAudioElement, allowPaused = false) => {
    if (!userId) return
    const uid = userId
    const state = listened.current
    loadListening(uid)
    if (state.week !== weekKey()) {
      state.pendingKey = null
      state.seconds = 0
      state.week = weekKey()
    }
    const delta = (audio.currentTime - state.last) / (audio.playbackRate || 1)
    state.last = audio.currentTime
    if ((!allowPaused && audio.paused) || seeking.current || delta <= 0) return
    state.seconds += delta
    persistListening(uid)
    if (state.seconds >= 60) void reportMinutes(uid)
  }

  return {
    onPlayStart: reportListen,
    onPause: (audio) => trackListening(audio, true),
    onEnded: (audio) => trackListening(audio, true),
    onSeekStart: () => {
      seeking.current = true
    },
    onSeekEnd: (audio) => {
      listened.current.last = audio.currentTime
      seeking.current = false
    },
    onTimeUpdate: (audio) => trackListening(audio),
  }
}
