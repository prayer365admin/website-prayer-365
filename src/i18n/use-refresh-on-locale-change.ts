'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { SiteLocale } from '@/config/site-locale'
import { useSiteI18n } from './site-i18n'

/*
 * Server-rendered copy (prayer text, titles) is chosen from the `site_locale`
 * cookie at render time, so switching the header language only re-renders the
 * chrome. This effect re-renders the whole route server-side once the cookie has
 * been written — no manual reload, and no client-side copy of the prayer rows.
 */
export const useRefreshOnLocaleChange = (renderedLocale: SiteLocale) => {
  const { locale } = useSiteI18n()
  const router = useRouter()

  useEffect(() => {
    if (locale !== renderedLocale) router.refresh()
  }, [locale, renderedLocale, router])
}
