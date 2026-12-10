'use client'

import { AlignLeftIcon } from '@/components/icon/align-left'
import AudioPlayer, { AudioPlayerLabels } from '@/components/site/prayer/audio-player'
import { usePrayerListenTracking } from '@/components/site/prayer/prayer-listen-tracking'
import Link from 'next/link'

export default function DevotionalAudioPlayer({
  prayerId,
  prayerSlug,
  src,
  userId,
  showTranscript = true,
}: {
  prayerId: string
  /** Stable public identifier used by the website transcript route. */
  prayerSlug: string
  /** null = the prayer has no approved audio: every control is disabled except Read transcript (same when the file fails to load). */
  src: string | null
  /** null = a guest: no listen analytics and no stored remainder; playback is unaffected. */
  userId: string | null
  /** Off on the prayer detail page, where the full text is already shown. */
  showTranscript?: boolean
}) {
  const tracking = usePrayerListenTracking({ resourceId: prayerId, userId })

  const labels: AudioPlayerLabels = {
    play: 'Play prayer audio',
    pause: 'Pause prayer audio',
    back10: 'Go back 10 seconds',
    forward10: 'Go forward 10 seconds',
    rate: (rate) => `Playback speed ${rate} times`,
    mute: 'Mute prayer audio',
    unmute: 'Unmute prayer audio',
    download: 'Download prayer audio',
  }

  return (
    <AudioPlayer
      {...tracking}
      labels={labels}
      renderFooter={
        showTranscript
          ? () => (
              <Link
                className="ml-auto inline-flex h-8 items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 text-xs sm:ml-0 font-semibold text-blue-800 transition hover:border-primary-300"
                href={`/prayers/${prayerSlug}`}
              >
                <AlignLeftIcon className="text-base" />
                Read transcript
              </Link>
            )
          : undefined
      }
      seed={prayerId}
      src={src}
    />
  )
}
