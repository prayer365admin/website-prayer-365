'use client'

import {
  REMOTE_OPTION_PAGE_SIZE,
  useRemoteOptions,
  type RemoteOption,
  type RemoteOptionKind,
} from '@/hooks/data/remote-options'
import { Select, Spin } from 'antd'
import type { SelectProps } from 'antd'
import { CSSProperties, useMemo, useState } from 'react'

/*
 * Select over a server-paginated list. Loads the first page on open, refetches
 * with the typed search (debounced) and appends the next page when the popup is
 * scrolled to the bottom — so a row that sits past the first page is always
 * reachable, either by scrolling or by typing its name.
 */

type OptionValue = string

type Props = Omit<
  SelectProps<OptionValue>,
  'options' | 'onSearch' | 'showSearch' | 'filterOption' | 'loading' | 'notFoundContent'
> & {
  id: string
  kind: RemoteOptionKind
  pageSize?: number
  enabled?: boolean
  loading?: boolean
  /** Rows that must render before any page arrives (an already-selected value). */
  pinnedOptions?: RemoteOption[]
  /** Values to keep out of the list (e.g. one already chosen in a sibling field). */
  excludeValues?: string[]
  /** Inline style applied to each rendered option label. */
  labelStyle?: CSSProperties
  /** Append a non-approved church's status to its label, e.g. `Grace (pending)`. */
  showChurchStatus?: boolean
}

const withStatus = (option: RemoteOption, showChurchStatus: boolean) => {
  if (!showChurchStatus || !option.status || option.status === 'APPROVED') return option.label
  return `${option.label} (${option.status.toLowerCase()})`
}

const SCROLL_LOAD_THRESHOLD_PX = 32

export default function RemoteSelect({
  id,
  kind,
  pageSize = REMOTE_OPTION_PAGE_SIZE,
  enabled = true,
  loading: externalLoading,
  pinnedOptions,
  excludeValues,
  labelStyle,
  showChurchStatus = false,
  onChange,
  onOpenChange,
  ...rest
}: Props) {
  const [opened, setOpened] = useState(false)
  // Labels for values the user already picked, so a value stays legible after
  // the search that found it is gone.
  const [pickedLabels, setPickedLabels] = useState<Record<string, string>>({})

  const { options, setSearch, loading, hasMore, loadMore } = useRemoteOptions({
    id,
    kind,
    pageSize,
    enabled: enabled && opened,
  })

  const merged = useMemo(() => {
    const excluded = new Set(excludeValues ?? [])
    const seen = new Set<string>()
    const rows: RemoteOption[] = []
    for (const option of [...(pinnedOptions ?? []), ...options]) {
      if (excluded.has(option.value) || seen.has(option.value)) continue
      seen.add(option.value)
      rows.push({ ...option, label: withStatus(option, showChurchStatus) })
    }
    for (const [value, label] of Object.entries(pickedLabels)) {
      if (excluded.has(value) || seen.has(value)) continue
      seen.add(value)
      rows.push({ value, label })
    }
    return rows
  }, [options, pinnedOptions, excludeValues, pickedLabels, showChurchStatus])

  const mergedOptions = useMemo(
    () =>
      merged.map((option) => ({
        value: option.value,
        label: labelStyle ? <span style={labelStyle}>{option.label}</span> : option.label,
      })),
    [merged, labelStyle],
  )

  const labelByValue = useMemo(() => {
    const lookup = new Map<string, string>()
    for (const option of merged) lookup.set(option.value, option.label)
    return lookup
  }, [merged])

  return (
    <Select<OptionValue>
      {...rest}
      filterOption={false}
      loading={Boolean(externalLoading) || loading}
      notFoundContent={loading ? <Spin size="small" /> : undefined}
      onChange={(value, option) => {
        const label = value ? labelByValue.get(value) : undefined
        if (value && label) setPickedLabels((current) => ({ ...current, [value]: label }))
        onChange?.(value, option)
      }}
      onOpenChange={(open) => {
        setOpened((current) => current || open)
        if (!open) setSearch('')
        onOpenChange?.(open)
      }}
      onPopupScroll={(event) => {
        const list = event.currentTarget
        const remaining = list.scrollHeight - list.scrollTop - list.clientHeight
        if (hasMore && remaining <= SCROLL_LOAD_THRESHOLD_PX) loadMore()
      }}
      onSearch={(value) => setSearch(value)}
      options={mergedOptions}
      showSearch
    />
  )
}
