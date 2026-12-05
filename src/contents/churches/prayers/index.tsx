'use client'

import AddButton from '@/components/common/add-button'
import { useAccessPermission } from '@/hooks/data/access-permission'
import { useDeletePrayer, usePrayers } from '@/hooks/data/prayer'
import { useUrlPagination } from '@/hooks/ui/url-pagination'
import { Table, Tabs } from 'antd'
import { useRouter } from 'next/navigation'
import { Fragment, useState } from 'react'
import { PrayerColumns } from './columns'

export default function ContentsChurchesPrayers({ churchId }: { churchId: string }) {
  const router = useRouter()
  const [tab, setTab] = useState<'current' | 'archive'>('current')
  const { page, pageSize, setPage, setPageSize } = useUrlPagination()
  const permission = useAccessPermission()
  const canCreate =
    permission.createAny('prayer_prayer').granted || permission.createOwn('prayer_prayer').granted
  const canDelete =
    permission.deleteAny('prayer_prayer').granted || permission.deleteOwn('prayer_prayer').granted
  const { onDelete, loading: deleteLoading } = useDeletePrayer(churchId)

  const orderBy = tab === 'current' ? 'created_at' : 'published_at'

  const {
    data: prayerData,
    loading: prayerLoading,
    total: prayerTotal,
  } = usePrayers({
    churchId,
    page,
    limit: pageSize,
    orderBy,
    orderDirection: 'desc',
    status: tab,
  })

  const handleTabChange = (key: string) => {
    setTab(key as 'current' | 'archive')
    setPage(1)
  }

  const columns = PrayerColumns({
    page,
    pageSize,
    onOpen: (prayerId) => {
      router.push(`/dashboard/churches/${churchId}/prayers/${prayerId}`)
    },
    onDelete: canDelete ? (prayerId) => onDelete(prayerId) : undefined,
    deleting: deleteLoading,
  })

  return (
    <Fragment>
      <div>
        {canCreate && (
          <AddButton
            label="New Prayer"
            onClick={() => {
              router.push(`/dashboard/churches/${churchId}/prayers/new`)
            }}
          />
        )}
        <Tabs
          activeKey={tab}
          onChange={handleTabChange}
          items={[
            { key: 'current', label: 'Current / Upcoming' },
            { key: 'archive', label: 'Published archive' },
          ]}
        />
        <Table
          columns={columns}
          dataSource={prayerData}
          loading={prayerLoading}
          key={'prayer-table'}
          rowKey={'id'}
          pagination={{
            total: prayerTotal,
            current: page,
            pageSize: pageSize,
            onChange: (current, size) => {
              setPage(current)
              setPageSize(size)
            },
          }}
        />
      </div>
    </Fragment>
  )
}
