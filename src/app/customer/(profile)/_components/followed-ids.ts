import type { MobileMyChurch } from '@/models/mobile'

/**
 * Church ids the relations actually keep: every followed row plus the main church.
 * Sorted, so two relation arrays can be compared through `join('|')` regardless of order.
 */
export const followedIds = (churches: MobileMyChurch[], mainId: string | null) =>
  churches
    .filter((church) => church.isFollowed || church.churchId === mainId)
    .map((church) => church.churchId)
    .sort()
