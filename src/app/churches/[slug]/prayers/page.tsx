import type { Metadata } from 'next'
import PrayerArchive from '@/contents/site/prayers'
import { getSitePrayerArchive } from '@/controller/site-prayer'
import { SitePrayerArchiveQuerySchema } from '@/models/site-prayer'
import requiredWebAuth from '@/utils/required-webauth'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

// Public like the rest of the folder: guests may read it. It stays out of search
// because the church profile is the canonical page.
export const metadata: Metadata = {
  title: 'Prayer archive',
  robots: { index: false, follow: false },
}

export default async function ChurchPrayerArchivePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: SearchParams
}) {
  const web = await requiredWebAuth().catch(() => null)
  const userId = web?.session.user.user_id ?? null

  const [{ slug }, raw] = await Promise.all([params, searchParams])
  const query = SitePrayerArchiveQuerySchema.parse({
    page: first(raw.page),
    limit: 6,
    search: first(raw.search),
    language: first(raw.language),
    format: first(raw.format),
  })
  const archive = await getSitePrayerArchive({ userId, query, fixedChurchSlug: slug })

  return (
    <PrayerArchive
      archive={archive}
      fixedChurchId={archive.churches[0]?.value}
      fixedChurchName={archive.churches[0]?.label}
      initialQuery={query}
      userId={userId}
    />
  )
}
