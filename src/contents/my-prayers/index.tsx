'use client'

import ContentsChurchesPrayers from '@/contents/churches/prayers'
import { useMyVoiceChurches } from '@/hooks/data/voice'
import { Empty, Skeleton } from 'antd'

/**
 * The pastor's own prayer list. It is the church prayers screen with the
 * caller's linked church; the API limits rows to `created_by = caller` when the
 * grant is OWN, so this page needs no second table or editor.
 */
export default function ContentsMyPrayers() {
  const { data, loading } = useMyVoiceChurches()

  if (loading) return <Skeleton active />
  const churchId = data[0]?.id
  if (!churchId) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-[0px_1px_2px_rgba(0,0,0,0.05)]">
        <Empty description="Your account is not linked to a church yet." />
      </div>
    )
  }
  return <ContentsChurchesPrayers churchId={churchId} />
}
