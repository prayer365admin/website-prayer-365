import { useSiteI18n } from '@/i18n/site-i18n'
import Image from 'next/image'
import Link from 'next/link'
import { pastoralCareAction } from '@/components/site/support-hotline'
import { FOOTER_DATA } from './data'

export default function WelcomeFooter() {
  const { t } = useSiteI18n()
  const care = pastoralCareAction()
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-white px-6 py-6 shadow-[0px_-1px_3px_rgba(47,122,210,0.03)]">
      <div className="mx-auto max-w-[1152px]">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand, verse, attribution */}
          <div className="flex flex-col gap-3 md:col-span-2">
            <div className="flex items-center gap-2">
              <Image
                alt="Prayer 365 Logo"
                className="rounded-lg object-contain"
                height={32}
                src="/images/logo.png"
                unoptimized
                width={32}
              />
              <span className="text-[20px] font-bold leading-7 tracking-[-0.5px] text-[#005CAD]">
                Prayer 365
              </span>
              <span className="text-[12px] font-medium text-[#414752]">
                {t('welcomeFooterBrandSubtitle')}
              </span>
            </div>

            <blockquote className="max-w-[512px] font-font_quote text-[24px] italic leading-[1.15] text-[#191C1E] md:text-[32px]">
              {t('welcomeFooterVerse')}
            </blockquote>

            <p className="text-[12px] text-[#737C8C]">{t('welcomeFooterVerseReference')}</p>
          </div>

          {/* Parish network */}
          <div className="flex flex-col gap-3 md:pb-[90px]">
            <h3 className="text-[10px] font-semibold uppercase tracking-[2px] text-[#191C1E]">
              {t('welcomeFooterParishNetwork')}
            </h3>
            <nav aria-label={t('welcomeFooterParishNavAria')} className="flex flex-col gap-2">
              {FOOTER_DATA.parishLinks.map((link) => (
                <Link
                  className="text-[14px] font-semibold text-neutral-600 transition-colors hover:text-primary-500"
                  href={link.href}
                  key={link.key}
                >
                  {t(link.key)}
                </Link>
              ))}
            </nav>
          </div>

          {/* Pastoral care */}
          <div className="flex flex-col gap-3">
            <h3 className="text-[10px] font-semibold uppercase tracking-[2px] text-[#191C1E]">
              {t('welcomeFooterPastoralCare')}
            </h3>
            <div className="flex flex-col gap-1 rounded-xl bg-[#F6F6F6] px-3 pb-3.5 pt-3">
              <span className="text-[12px] text-neutral-600">{t('welcomeFooterCareLabel')}</span>
              {care.number ? (
                <a
                  className="text-[20px] font-semibold text-primary-500 hover:underline"
                  href={care.href}
                >
                  {care.number}
                </a>
              ) : (
                <Link
                  className="text-[16px] font-semibold text-primary-500 hover:underline"
                  href={care.href}
                >
                  {t('contactPastoralCare')}
                </Link>
              )}
              <span className="text-[12px] text-neutral-600">{t('welcomeFooterCareNote')}</span>
            </div>
          </div>
        </div>

        {/* Legal row */}
        <div className="flex flex-col items-center justify-between gap-4 pt-6 sm:flex-row">
          <p className="text-[12px] text-[#737C8C]">
            {t('welcomeFooterRights', { year: currentYear })}
          </p>

          <nav
            aria-label={t('welcomeFooterLegalNavAria')}
            className="flex flex-wrap items-center gap-6"
          >
            {FOOTER_DATA.legalLinks.map((link) => (
              <Link
                className="text-[12px] font-semibold text-neutral-700 transition-colors hover:text-primary-500"
                href={link.href}
                key={link.key}
              >
                {t(link.key)}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}
