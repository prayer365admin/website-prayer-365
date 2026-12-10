'use client'

import { useSiteI18n } from '@/i18n/site-i18n'
import Link from 'next/link'

/** Guest prompt on the prayer archive and reader; members never see it. */
export function SignInToSavePrayers() {
  const { t } = useSiteI18n()
  return (
    <Link
      className="inline-flex h-10 w-fit items-center rounded-full bg-primary-500 px-5 text-sm font-semibold text-white transition hover:bg-blue-800"
      href="/login"
    >
      {t('prayerSignInToSave')}
    </Link>
  )
}
