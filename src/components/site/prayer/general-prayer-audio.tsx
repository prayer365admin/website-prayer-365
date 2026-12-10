'use client'

import AudioPlayer, { AudioPlayerLabels } from '@/components/site/prayer/audio-player'
import { usePrayerListenTracking } from '@/components/site/prayer/prayer-listen-tracking'
import { useSiteI18n } from '@/i18n/site-i18n'
import { useSession } from 'next-auth/react'

/**
 * Playable audio of the platform daily prayer on the public reader
 * `/prayers/general/[slug]`. Records listen analytics for signed-in members only.
 * Renders nothing until the prayer has a generated asset (`src === null`), which is
 * the normal state for a QUEUED/FAILED row.
 */
export default function GeneralPrayerAudio({
  src,
  slug,
}: {
  /** Public S3 URL from the provider (`audioUrl`); null = text-only prayer. */
  src: string | null
  /** Cycle row slug: seeds the decorative wave and identifies the prayer in listen analytics. */
  slug: string
}) {
  const { t } = useSiteI18n()
  // This page is statically revalidated, so the member only exists on the client.
  const { data: session } = useSession()
  const tracking = usePrayerListenTracking({
    resourceId: `general-prayer:${slug}`,
    userId: session?.user?.user_id,
  })
  if (!src) return null

  const labels: AudioPlayerLabels = {
    play: t('generalPrayerAudioPlay'),
    pause: t('generalPrayerAudioPause'),
    back10: t('generalPrayerAudioBack10'),
    forward10: t('generalPrayerAudioForward10'),
    rate: (rate) => t('generalPrayerAudioRate', { rate }),
    mute: t('generalPrayerAudioMute'),
    unmute: t('generalPrayerAudioUnmute'),
    download: t('generalPrayerAudioDownload'),
  }

  return <AudioPlayer {...tracking} labels={labels} seed={slug} src={src} />
}
