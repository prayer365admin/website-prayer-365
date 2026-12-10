import {
  SiteLoginPrayer,
  SitePrayerArchive,
  SitePrayerArchiveQuery,
  SitePrayerDetail,
} from '@/models/site-prayer'
import {
  COUNT_SITE_PRAYERS,
  GET_LATEST_PLAYABLE_SITE_PRAYER,
  GET_SITE_PRAYER_ARCHIVE,
  GET_SITE_PRAYER_DETAIL,
} from '@/providers/site-prayer'

export const getSitePrayerArchive = ({
  userId,
  query,
  fixedChurchId,
  fixedChurchSlug,
}: {
  userId: string | null
  query: SitePrayerArchiveQuery
  fixedChurchId?: string
  fixedChurchSlug?: string
}): Promise<SitePrayerArchive> =>
  GET_SITE_PRAYER_ARCHIVE({ userId, query, fixedChurchId, fixedChurchSlug })

/** Published prayer of any approved church, or null (page renders 404). */
export const getSitePrayerDetail = ({
  prayerSlug,
}: {
  prayerSlug: string
}): Promise<SitePrayerDetail | null> => GET_SITE_PRAYER_DETAIL({ prayerSlug })

/** Total the /prayers archive lists before filters; drives the home "Sessions Ready" label. */
export const countSitePrayers = ({ userId }: { userId: string }): Promise<number> =>
  COUNT_SITE_PRAYERS({ userId })

/** Latest public prayer with approved audio for the guest Login player. */
export const getLatestPlayableSitePrayer = (): Promise<SiteLoginPrayer | null> =>
  GET_LATEST_PLAYABLE_SITE_PRAYER()
