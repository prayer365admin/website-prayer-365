'use client'

import RegionSummaryPanel from '@/contents/dashboard/region-summary'
import { useMyScopes } from '@/hooks/data/me'
import { useParams } from 'next/navigation'

export default function Page() {
  const { regionId } = useParams<{ regionId: string }>()
  const { scopes } = useMyScopes()
  const scope = scopes.find((item) => item.orgNodeId === regionId)

  return <RegionSummaryPanel regionId={regionId} name={scope?.name ?? 'Region overview'} />
}
