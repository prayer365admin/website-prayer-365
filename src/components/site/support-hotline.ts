/**
 * Pastoral care contact shown across the website.
 *
 * `number`: a real, verified phone number; '' while none exists (no placeholder is ever rendered).
 * `email`: always shown on /support.
 * `agreementSigned`: flip to true once the agreement is signed; it reveals the pastoral care
 * CTA in the prayer section (prayer detail sidebar, /prayers archive). Nothing else depends on it.
 */
export const PASTORAL_CARE = { number: '', email: 'prayer@prayer365.eu', agreementSigned: false }

export const PASTORAL_CARE_PATH = '/support'

/** `tel:` href built from the displayed number, so the text and the link cannot drift. */
export const dialHref = (number: string) => `tel:${number.replace(/[^\d+]/g, '')}`

/** The one rule for every surface: verified number → tel link showing it; else the /support page. */
export const pastoralCareAction = (): { href: string; number: string | null } =>
  PASTORAL_CARE.number
    ? { href: dialHref(PASTORAL_CARE.number), number: PASTORAL_CARE.number }
    : { href: PASTORAL_CARE_PATH, number: null }
