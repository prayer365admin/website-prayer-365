'use client'

import RichTextContent from '@/components/common/rich-text-content'
import { CloseOutlined } from '@ant-design/icons'
import { Drawer, Grid } from 'antd'
import { ReactNode } from 'react'

// The sheet follows the theme's darkest brand colour instead of a literal.
const NAVY = 'var(--color-primary-900)'
const NAVY_SCRIM = `color-mix(in srgb, ${NAVY} 20%, transparent)`

/**
 * Full prayer text for the home hero, opened from the preview or "Read transcript".
 * Phones get a full-screen sheet that slides up; from `md` up it is a side panel sliding in
 * from the right. Both share the dark, photo-topped layout of the mobile app's prayer screen.
 */
export default function PrayerReaderDrawer({
  open,
  onClose,
  title,
  pastorName,
  pastorImageUrl,
  churchName,
  coverUrl,
  introduction,
  player,
  html,
}: {
  open: boolean
  onClose: () => void
  title: string
  pastorName: string
  pastorImageUrl?: string | null
  churchName: string
  /** Photo behind the title; the sheet is plain navy without one. */
  coverUrl?: string | null
  /** Already plain text (see `prayerTextForDisplay`); empty hides the card. */
  introduction?: string
  /** The audio player, rendered under the pastor row. */
  player?: ReactNode
  /** Sanitized/escaped prayer HTML, audio tags already stripped. */
  html: string
}) {
  const screens = Grid.useBreakpoint()
  const wide = Boolean(screens.md)

  return (
    <Drawer
      closable={{
        closeIcon: <CloseOutlined aria-hidden className="text-sm text-white" />,
        placement: 'end',
      }}
      destroyOnHidden
      onClose={onClose}
      open={open}
      placement={wide ? 'right' : 'bottom'}
      size={wide ? 'min(520px, 100vw)' : '100dvh'}
      classNames={{ close: '!rounded-full' }}
      styles={{
        section: {
          background: coverUrl
            ? `linear-gradient(180deg, ${NAVY_SCRIM} 0, ${NAVY} 300px), url("${coverUrl}") top / cover no-repeat, ${NAVY}`
            : NAVY,
          color: 'white',
        },
        header: {
          alignItems: 'flex-end',
          background: 'transparent',
          border: 0,
          padding: `${coverUrl ? 150 : 56}px 20px 16px 24px`,
        },
        title: { color: 'white', fontSize: 28, fontWeight: 600, letterSpacing: '-0.035em' },
        close: {
          alignItems: 'center',
          background: 'rgba(255,255,255,0.16)',
          display: 'flex',
          height: 36,
          justifyContent: 'center',
          position: 'absolute',
          right: 16,
          top: 16,
          width: 36,
        },
        body: {
          overscrollBehavior: 'contain',
          padding: '0 24px calc(32px + env(safe-area-inset-bottom))',
        },
      }}
      title={title}
    >
      <div className="flex items-center gap-3">
        {pastorImageUrl ? (
          <span
            aria-hidden
            className="size-12 shrink-0 rounded-full bg-cover bg-center"
            style={{ backgroundImage: `url("${pastorImageUrl}")` }}
          />
        ) : (
          <span
            aria-hidden
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-500 text-base font-semibold"
          >
            {pastorName.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="break-words text-base font-semibold">{pastorName}</p>
          <p className="break-words text-sm text-white/65">{churchName}</p>
        </div>
      </div>

      {player}

      {introduction && (
        <p className="mt-6 break-words rounded-2xl bg-white/10 p-5 text-base leading-relaxed text-white/90 [overflow-wrap:anywhere]">
          {introduction}
        </p>
      )}

      <div className="mt-4 rounded-2xl bg-white/[0.07] p-5 text-base leading-relaxed text-white/90 [overflow-wrap:anywhere]">
        <RichTextContent html={html} />
      </div>
    </Drawer>
  )
}
