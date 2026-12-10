import ContentsSiteSupport from '@/contents/site/support'
import SiteShell from '@/components/site'
import { SITE_NAME } from '@/config/site-brand'
import { SiteI18nProvider } from '@/i18n/site-i18n'
import { getSiteLocale } from '@/utils/site-locale'
import { Metadata } from 'next'

/*
 * Public pastoral care page (/support). Lives OUTSIDE the `(site)` group for the
 * same reason as /privacy: that layout calls requiredWebAuth() and would send a
 * visitor to /welcome, but someone looking for pastoral care must reach this page
 * before sign-up. Both website footers link here ("Pastoral Support" and the
 * care card while no verified phone number exists).
 *
 * No SessionAccessGuard on purpose: the page belongs to every visitor.
 */
export const metadata: Metadata = {
  title: 'Pastoral Care & Support',
  description: `Contact pastoral care at ${SITE_NAME}.`,
  alternates: { canonical: '/support' },
  robots: { index: true, follow: true },
}

export default async function Page() {
  const locale = await getSiteLocale()

  return (
    <SiteI18nProvider initialLocale={locale}>
      <SiteShell footerVariant="legal-only" headerVariant="none">
        <ContentsSiteSupport locale={locale} />
      </SiteShell>
    </SiteI18nProvider>
  )
}
