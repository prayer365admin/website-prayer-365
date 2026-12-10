import type { Metadata } from 'next'
import SessionAccessGuard from '@/components/site/session-access-guard'
import { FEATURED_WELCOME_PRAYER } from '@/config/featured-prayer'
import ContentsSiteWelcome from '@/contents/site/welcome'
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from '@/config/site-brand'
import { SiteI18nProvider } from '@/i18n/site-i18n'
import redirectAuthenticatedCustomer from '@/utils/redirect-authenticated-customer'
import { todayInTallinn } from '@/utils/general-prayer-cycle'
import { getSiteLocale } from '@/utils/site-locale'
import { getCachedWelcomePublicData } from '@/utils/site-public-cache'

// The landing page is the only public marketing surface, so it is the one page
// that opts back into indexing (root metadata is default-deny).
export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} — ${SITE_TAGLINE}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/welcome' },
  robots: { index: true, follow: true },
}

/** `2026-11-13` -> `13.11.2026`, the same date form the prayer content uses. */
const dailyDateLabel = () => {
  const [year, month, day] = todayInTallinn().dateISO.split('-')
  return `${day}.${month}.${year}`
}

export default async function Page() {
  await redirectAuthenticatedCustomer()
  const locale = await getSiteLocale()
  const { dailyPrayer, prayer, memberCount } = await getCachedWelcomePublicData(locale)

  return (
    <SiteI18nProvider initialLocale={locale}>
      <SessionAccessGuard access="guest" />
      <ContentsSiteWelcome
        dailyDate={dailyDateLabel()}
        dailyPrayer={dailyPrayer}
        memberCount={memberCount}
        prayer={prayer ?? FEATURED_WELCOME_PRAYER}
        requestedLanguage={locale}
      />
    </SiteI18nProvider>
  )
}
