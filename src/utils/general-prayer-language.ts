import {
  GENERAL_PRAYER_DEFAULT_USER_LANGUAGE,
  GENERAL_PRAYER_FALLBACK_LANGUAGE,
} from '@/config/general-prayer'

/*
 * Language selection for the multi-language general prayer content.
 *
 * One row per language per cycle position: the readers of a position are the
 * rows that share its `sequence`/`slug`. Two rules apply everywhere:
 *   - a missing translation falls back to the Estonian row;
 *   - a customer with no saved locale gets English (D-GP-11).
 *
 * `CHAR(5)` language columns come back space-padded, so every comparison trims.
 */

/** The row in `languageCode`, else the Estonian row, else null. */
export const pickGeneralPrayerRow = <T extends { language_code: string }>(
  rows: readonly T[],
  languageCode: string,
): T | null => {
  const wanted = languageCode.trim()
  return (
    rows.find((row) => row.language_code.trim() === wanted) ??
    rows.find((row) => row.language_code.trim() === GENERAL_PRAYER_FALLBACK_LANGUAGE) ??
    null
  )
}

/** `user.locale` trimmed, or GENERAL_PRAYER_DEFAULT_USER_LANGUAGE when empty/null. */
export const recipientLanguage = (locale: string | null | undefined): string => {
  const trimmed = locale?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : GENERAL_PRAYER_DEFAULT_USER_LANGUAGE
}
