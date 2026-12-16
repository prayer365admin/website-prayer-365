'use client'

import MaskIcon from '@/components/site/mask-icon'
import DevotionalAudioPlayer from '@/components/site/prayer/devotional-audio-player'
import PrayerQuotePanel from '@/components/site/prayer/prayer-quote-panel'
import { useSiteI18n } from '@/i18n/site-i18n'
import { MobilePublishedPrayer } from '@/models/mobile'
import { plainTextToRichText, prayerTextForDisplay } from '@/utils/rich-text-plain'
import { stripAudioTags } from '@/utils/strip-audio-tags'
import { ArrowRightOutlined } from '@ant-design/icons'
import Link from 'next/link'
import { useId, useState } from 'react'
import PrayerReaderDrawer from './prayer-reader-drawer'

const firstName = (name?: string | null) => name?.trim().split(/\s+/)[0] || 'friend'

/**
 * Home section 1 (`home-1.png`): greeting, the newest church prayer, and a
 * scripture-style quote panel.
 *
 * The website home leads with a CHURCH prayer (client decision, 13 Nov 2026: the
 * home behaviour stays as before). The platform daily prayer has its own surface —
 * the first block of `/welcome` for visitors, and the prayer pages themselves.
 */
export default function DevotionalHero({
  prayer,
  name,
  now,
  userId,
}: {
  prayer?: MobilePublishedPrayer
  name?: string | null
  now: string
  userId: string
}) {
  const { locale, t } = useSiteI18n()
  const date = new Date(now)
  const hour = date.getUTCHours()
  const greeting =
    hour < 12 ? t('homeGoodMorning') : hour < 18 ? t('homeGoodAfternoon') : t('homeGoodEvening')
  const formattedDate = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date)
  const prayerTitle = prayer ? prayerTextForDisplay(prayer.version.title) : ''
  const prayerIntroduction = prayer?.version.introduction
    ? prayerTextForDisplay(prayer.version.introduction)
    : ''
  // GET_HOME delivers the body as decoded plain text: escape it into paragraphs
  // first, then drop speech-only audio tags ([warm], [pause]).
  const [readerOpen, setReaderOpen] = useState(false)
  const previewLabelId = useId()
  const previewTextId = useId()
  const readerHtml = prayer ? stripAudioTags(plainTextToRichText(prayer.version.body)) : ''
  const previewText = readerHtml ? prayerTextForDisplay(readerHtml) : ''
  const openReader = previewText ? () => setReaderOpen(true) : undefined

  return (
    <section
      aria-labelledby="home-devotional-title"
      className="grid overflow-hidden rounded-3xl bg-white sm:rounded-[28px] shadow-[0_18px_50px_rgba(24,74,140,0.10)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:grid-cols-[minmax(0,672px)_minmax(0,480px)]"
    >
      <div className="min-w-0 bg-[linear-gradient(135deg,rgba(194,217,255,0.4)_0%,rgba(255,255,255,0)_100%)] p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-xs font-medium text-blue-800">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-blue-800 sm:px-4 sm:py-2 shadow-sm">
            <MaskIcon className="bg-primary-500" size={12} src="/icons/icon-stars.svg" />
            {t('homeLiturgicalFocus')}
          </span>
          <time className="text-blue-800" dateTime={date.toISOString()}>
            {formattedDate}
          </time>
        </div>

        <h1
          className="mt-4 font-font_heading text-[26px] font-bold leading-tight sm:text-[32px] tracking-[-0.035em] text-primary-900"
          id="home-devotional-title"
        >
          {greeting}, {firstName(name)}.{' '}
          <span className="font-font_quote font-normal italic text-primary-700">
            {t('homeNotAlone')}
          </span>
        </h1>
        <p className="mt-2 max-w-[620px] text-sm leading-6 text-neutral-600 sm:text-base">
          {t('homeWelcomeBody')}
        </p>

        {prayer ? (
          <article className="mt-6 min-w-0 overflow-hidden rounded-[20px] sm:mt-8 bg-[linear-gradient(135deg,rgba(194,217,255,0.4)_0%,rgba(255,255,255,0)_100%)] p-4 sm:p-6 shadow-[0_1px_2px_0_rgba(0,0,0,0.05),-1px_-1px_2px_0_#FFFFFF]">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-500 sm:tracking-[0.22em]">
                  <MaskIcon className="bg-primary-500" size={14} src="/icons/icon-sound-wave.svg" />{' '}
                  {t('homeGuidedContemplation')}
                </p>
                <h2 className="mt-1 break-words text-xl font-semibold sm:text-2xl tracking-[-0.035em] text-primary-900">
                  {prayerTitle}
                </h2>
                <p className="mt-1 whitespace-normal break-words [overflow-wrap:anywhere] text-xs text-neutral-600 sm:text-sm">
                  {prayerIntroduction || t('homeDailyPrayer')} · {prayer.churchName}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full bg-primary-500 text-sm font-semibold text-white"
              >
                {prayer.version.pastorName.charAt(0).toUpperCase()}
              </span>
              <div>
                <p className="text-sm font-semibold text-primary-900">
                  {prayer.version.pastorName}
                </p>
                <p className="text-xs text-neutral-600">{prayer.churchName}</p>
              </div>
            </div>

            <DevotionalAudioPlayer
              prayerId={prayer.id}
              prayerSlug={prayer.slug}
              src={prayer.audio?.assetUrl ?? null}
              userId={userId}
              onReadTranscript={openReader}
            />

            {previewText && (
              <div className="mt-5 min-w-0 border-t border-primary-100 pt-4">
                <button
                  aria-describedby={previewTextId}
                  aria-haspopup="dialog"
                  aria-labelledby={previewLabelId}
                  className="group block w-full min-w-0 touch-manipulation rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500"
                  onClick={() => setReaderOpen(true)}
                  type="button"
                >
                  <span
                    className="flex items-center justify-between gap-3 text-sm font-semibold text-blue-800 transition-colors group-hover:text-primary-900"
                    id={previewLabelId}
                  >
                    {t('prayerTextShow')}
                    <ArrowRightOutlined aria-hidden className="shrink-0 text-xs" />
                  </span>
                  <span
                    className="mt-2 line-clamp-2 break-words text-sm leading-6 text-neutral-700 [overflow-wrap:anywhere] sm:text-base sm:leading-7"
                    id={previewTextId}
                  >
                    {previewText}
                  </span>
                </button>
              </div>
            )}

            <PrayerReaderDrawer
              churchName={prayer.churchName}
              coverUrl={prayer.featuredImageUrl ?? prayer.churchCoverUrl}
              html={readerHtml}
              introduction={prayerIntroduction}
              onClose={() => setReaderOpen(false)}
              open={readerOpen}
              pastorImageUrl={prayer.version.pastorImageUrl}
              pastorName={prayer.version.pastorName}
              player={
                <DevotionalAudioPlayer
                  prayerId={prayer.id}
                  prayerSlug={prayer.slug}
                  showTranscript={false}
                  src={prayer.audio?.assetUrl ?? null}
                  tone="dark"
                  userId={userId}
                />
              }
              title={prayerTitle}
            />
          </article>
        ) : (
          <div className="mt-8 rounded-[20px] border border-white bg-white/70 px-6 py-8">
            <h2 className="text-xl font-semibold text-primary-900">{t('homeEmptyTitle')}</h2>
            <p className="mt-2 text-neutral-600">{t('homeEmptyBody')}</p>
            <Link
              className="mt-5 inline-flex rounded-full bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white"
              href="/churches"
            >
              {t('homeGoDirectory')}
            </Link>
          </div>
        )}
      </div>

      <PrayerQuotePanel
        prayer={
          prayer
            ? {
                id: prayer.id,
                slug: prayer.slug,
                title: prayerTitle,
                body: prayer.version.body,
                languageCode: prayer.version.languageCode,
                churchName: prayer.churchName,
                churchCoverUrl: prayer.churchCoverUrl,
                featuredImageUrl: prayer.featuredImageUrl ?? null,
              }
            : null
        }
        showActions={false}
      />
    </section>
  )
}
