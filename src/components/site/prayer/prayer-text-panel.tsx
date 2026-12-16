'use client'

import RichTextContent from '@/components/common/rich-text-content'
import { useSiteI18n } from '@/i18n/site-i18n'
import { stripAudioTags } from '@/utils/strip-audio-tags'
import { DownOutlined } from '@ant-design/icons'
import { useId, useState } from 'react'

/*
 * The written prayer beside its audio, collapsed behind a toggle at every width
 * (welcome card). Pure CSS so SSR and hydration agree.
 */
export default function PrayerTextPanel({ html }: { html: string }) {
  const { t } = useSiteI18n()
  const [open, setOpen] = useState(false)
  const bodyId = useId()
  // Audio tags ([warm], [pause]) drive speech generation, not reading.
  const text = stripAudioTags(html)

  if (!text) return null

  return (
    <div className="mt-5 min-w-0 border-t border-primary-100 pt-4">
      <button
        aria-controls={bodyId}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-blue-800"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        {open ? t('prayerTextHide') : t('prayerTextShow')}
        <DownOutlined
          aria-hidden
          className={`shrink-0 text-xs transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        className={`mt-3 min-w-0 text-base leading-relaxed text-neutral-700 [overflow-wrap:anywhere] ${
          open ? 'block' : 'hidden'
        }`}
        id={bodyId}
      >
        <RichTextContent html={text} />
      </div>
    </div>
  )
}
