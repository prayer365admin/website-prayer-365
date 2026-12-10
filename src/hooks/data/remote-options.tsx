'use client'

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'

/*
 * Options for a select whose backing list is paginated on the server.
 * The picker loads one page, then refetches with `search` while the user types
 * and appends further pages on scroll, so every row stays reachable — a static
 * `limit: 100` fetch silently drops everything past the first page.
 */

export type RemoteOption = {
  value: string
  label: string
  /** Lifecycle status for church rows, rendered as a suffix when asked for. */
  status?: string
}

/**
 * Which paginated list feeds the picker.
 * - church: scoped `/admin/churches` (the caller's own churches)
 * - central-church: `/admin/central/churches` (every church an admin may read)
 * - pastor-staff: `/users?pastor_linked=true`
 */
export type RemoteOptionKind = 'church' | 'central-church' | 'pastor-staff'

export type RemoteOptionSource = (args: {
  search: string
  page: number
  limit: number
}) => Promise<{ items: RemoteOption[]; total: number }>

export const REMOTE_OPTION_PAGE_SIZE = 50

const SEARCH_DEBOUNCE_MS = 300

const churchOptionSource = (url: string): RemoteOptionSource => {
  return async ({ search, page, limit }) => {
    const response = await axios.get(url, {
      params: {
        page,
        limit,
        order_by: 'name',
        order_direction: 'asc',
        ...(search ? { search } : {}),
      },
    })
    const rows = (response.data?.result ?? []) as Array<{
      id: string
      name: string
      status?: string
    }>
    return {
      items: rows.map((row) => ({ value: row.id, label: row.name, status: row.status })),
      total: Number(response.data?.total) || rows.length,
    }
  }
}

const pastorStaffOptionSource: RemoteOptionSource = async ({ search, page, limit }) => {
  const response = await axios.get('/api/v1/users', {
    params: {
      page,
      limit,
      order_by: 'name',
      order_direction: 'asc',
      pastor_linked: 'true',
      ...(search ? { search } : {}),
    },
  })
  const rows = (response.data?.result ?? []) as Array<{ id: string; name: string; email: string }>
  return {
    items: rows.map((row) => ({ value: row.id, label: `${row.name} (${row.email})` })),
    total: Number(response.data?.total) || rows.length,
  }
}

export const remoteOptionSource = (kind: RemoteOptionKind): RemoteOptionSource => {
  if (kind === 'pastor-staff') return pastorStaffOptionSource
  if (kind === 'central-church') return churchOptionSource('/api/v1/admin/central/churches')
  return churchOptionSource('/api/v1/admin/churches')
}

export const useRemoteOptions = ({
  id,
  kind,
  pageSize = REMOTE_OPTION_PAGE_SIZE,
  enabled = true,
}: {
  id: string
  kind: RemoteOptionKind
  pageSize?: number
  enabled?: boolean
}) => {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [search])

  const query = useInfiniteQuery({
    queryKey: ['remote-options', id, debouncedSearch],
    queryFn: ({ pageParam }) =>
      remoteOptionSource(kind)({ search: debouncedSearch, page: pageParam, limit: pageSize }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((total, page) => total + page.items.length, 0)
      return loaded < lastPage.total ? pages.length + 1 : undefined
    },
    enabled,
    // Keep the current rows on screen while the next search resolves instead of
    // flashing an empty list on every keystroke.
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })

  const options = useMemo(() => {
    const seen = new Set<string>()
    const merged: RemoteOption[] = []
    for (const page of query.data?.pages ?? []) {
      for (const item of page.items) {
        if (seen.has(item.value)) continue
        seen.add(item.value)
        merged.push(item)
      }
    }
    return merged
  }, [query.data])

  return {
    options,
    search,
    setSearch,
    loading: query.isLoading || query.isFetching,
    hasMore: Boolean(query.hasNextPage),
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage()
    },
  }
}
