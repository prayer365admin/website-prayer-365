import BoxContainer from '@/components/container/boxed'
import { PASTORAL_CARE, dialHref } from '@/components/site/support-hotline'
import { SiteLocale } from '@/config/site-locale'
import { siteT } from '@/i18n/messages'
import Link from 'next/link'

const careLink =
  'inline-flex min-h-10 items-center rounded-md font-semibold text-blue-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500'

/**
 * Public /support page: the platform's pastoral care contact.
 *
 * Server component — copy resolved for the cookie locale on the server. The phone row appears
 * only once a verified number exists; until then email and the parish directory carry the
 * contact, so the page never shows a placeholder number.
 */
export default function ContentsSiteSupport({ locale }: { locale: SiteLocale }) {
  const t = siteT(locale)

  return (
    <main className="bg-primary-100 text-[#191C1E]">
      <BoxContainer sectionClassName="!py-12 md:!py-16">
        <div className="mx-auto max-w-[760px]">
          <div className="w-fit rounded-full bg-primary-150 px-3.5 py-1">
            <span className="text-[10px] font-semibold uppercase tracking-[2px] text-blue-800">
              {t('supportEyebrow')}
            </span>
          </div>

          <h1 className="mt-4 font-font_heading text-2xl font-bold tracking-tight text-primary-900 md:text-[32px]">
            {t('supportTitle')}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-neutral-600">{t('supportBody')}</p>

          <section className="mt-8 rounded-2xl border border-primary-150 bg-white p-6 shadow-sm">
            <dl className="flex flex-col gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-[13px] font-semibold uppercase tracking-[1px] text-neutral-600">
                  {t('supportEmailLabel')}
                </dt>
                <dd>
                  <a className={careLink} href={`mailto:${PASTORAL_CARE.email}`}>
                    {PASTORAL_CARE.email}
                  </a>
                </dd>
              </div>

              {PASTORAL_CARE.number && (
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <dt className="text-[13px] font-semibold uppercase tracking-[1px] text-neutral-600">
                    {t('supportPhoneLabel')}
                  </dt>
                  <dd>
                    <a className={careLink} href={dialHref(PASTORAL_CARE.number)}>
                      {PASTORAL_CARE.number}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="mt-6 rounded-2xl border border-primary-150 bg-white p-6 shadow-sm">
            <h2 className="font-font_heading text-xl font-semibold text-primary-900">
              {t('supportChurchesTitle')}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-neutral-600">
              {t('supportChurchesBody')}
            </p>
            <Link
              className="mt-4 inline-flex min-h-10 items-center rounded-full bg-primary-150 px-4 text-[13px] font-semibold text-blue-800 transition-colors hover:bg-[#D6E4FA] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
              href="/churches"
            >
              {t('supportChurchesCta')}
            </Link>
          </section>
        </div>
      </BoxContainer>
    </main>
  )
}
