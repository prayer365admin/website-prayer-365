'use client'

import RemoteSelect from '@/components/common/remote-select'
import ContentsChurchesPrayersEditor from '@/contents/churches/prayers/editor'
import { useCentralPrayer } from '@/hooks/data/prayer'
import { Form, Result } from 'antd'
import { useState } from 'react'
import styles from './editor.module.scss'

export default function ContentsCentralPrayerEditor({ prayerId }: { prayerId?: string }) {
  const isEdit = !!prayerId
  const [selectedChurchId, setSelectedChurchId] = useState<string>()
  const { data: prayer, loading: prayerLoading, error } = useCentralPrayer(prayerId ?? '')
  const churchId = prayer?.churchId ?? selectedChurchId ?? ''
  const pinnedChurchOptions = prayer ? [{ value: prayer.churchId, label: prayer.churchName }] : []

  const churchField = (
    <Form.Item label="Church" required>
      <RemoteSelect
        aria-label="Church"
        className={`${styles.churchSelect} prayer-form-select`}
        disabled={isEdit}
        id="central-prayer-church"
        kind="church"
        loading={isEdit && prayerLoading}
        onChange={setSelectedChurchId}
        pinnedOptions={pinnedChurchOptions}
        placeholder="Select church"
        size="large"
        value={churchId || undefined}
      />
    </Form.Item>
  )

  if (isEdit && error) {
    return <Result status="404" title="Prayer not found" subTitle="This prayer is unavailable." />
  }

  return (
    <ContentsChurchesPrayersEditor
      key={churchId}
      churchContext={churchField}
      churchId={churchId}
      createdPrayerPath={(id) => `/dashboard/central/prayers/${id}`}
      formDisabled={!churchId}
      prayerId={prayerId}
    />
  )
}
