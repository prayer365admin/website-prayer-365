import MaskIcon from '@/components/site/mask-icon'
import Link from 'next/link'

/**
 * The pastoral care ask shown in the prayer section once the care agreement is signed.
 *
 * Deliberately NOT `DonationBanner`: that is the giving ask (navy card, hand-heart icon), and a
 * care offer wearing the same card reads as a second donation request. This one uses the site's
 * plain card, the listening headset glyph, and a quiet button, so the two asks cannot be confused.
 */
export function PastoralCareBanner({
  body,
  ctaLabel,
  eyebrow,
  href,
  title,
}: {
  body: string
  ctaLabel: string
  href: string
  title: string
  eyebrow?: string
}) {
  return (
    <section className="rounded-2xl border border-primary-150 bg-white p-6 shadow-[0_8px_30px_rgba(24,74,140,0.08)]">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-150">
            <MaskIcon className="bg-blue-800" size={20} src="/icons/icon-user-headset.svg" />
          </span>
          <div className="max-w-xl">
            {eyebrow && (
              <p className="text-[10px] font-semibold uppercase tracking-[2px] text-neutral-600">
                {eyebrow}
              </p>
            )}
            <h2 className="text-xl font-semibold text-primary-900">{title}</h2>
            <p className="mt-1 text-sm leading-6 text-neutral-600">{body}</p>
          </div>
        </div>
        <Link
          className="inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-xl bg-primary-150 px-6 text-sm font-medium text-blue-800 transition-colors hover:bg-primary-300/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 sm:w-auto"
          href={href}
        >
          {ctaLabel}
        </Link>
      </div>
    </section>
  )
}
