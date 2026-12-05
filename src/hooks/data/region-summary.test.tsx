import { renderHook, waitFor } from '@testing-library/react'
import { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axiosMock, createTestQueryClient, Providers, resolveGet } from '@/test/frontend/render'
import { useRegionSummary } from './region-summary'

const wrapper = ({ children }: { children: ReactNode }) => (
  <Providers client={createTestQueryClient()}>{children}</Providers>
)

const summary = {
  regionId: 'r1',
  from: null,
  to: null,
  churchCount: 3,
  memberCount: 120,
  activeMembers: 90,
  checkInCount: 10,
  eventCount: 4,
  prayerCount: 22,
  donationCount: 7,
  totalGrossByCurrency: [{ currency: 'EUR', grossMinor: '125000' }],
}

describe('useRegionSummary', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('reads the summary for the given region', async () => {
    axiosMock.get.mockResolvedValue({ data: { result: summary } })

    const { result } = renderHook(() => useRegionSummary('r1'), { wrapper })

    await waitFor(() => expect(result.current.data?.churchCount).toBe(3))
    expect(axiosMock.get).toHaveBeenCalledWith('/api/v1/admin/regions/r1/summary')
  })

  it('stays idle without a region id', () => {
    const { result } = renderHook(() => useRegionSummary(undefined), { wrapper })

    expect(result.current.data).toBeUndefined()
    expect(axiosMock.get).not.toHaveBeenCalled()
    expect(resolveGet).toBeTypeOf('function')
  })
})
