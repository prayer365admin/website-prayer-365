import { renderWithProviders } from '@/test/frontend/render'
import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import RegionSummaryPanel from '.'

vi.mock('@/hooks/data/region-summary', () => ({
  useRegionSummary: () => ({
    loading: false,
    data: {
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
    },
  }),
}))

describe('RegionSummaryPanel', () => {
  it('renders the six regional counters', () => {
    renderWithProviders(<RegionSummaryPanel regionId="r1" name="Estonia Deanery" />)

    expect(screen.getByText('Estonia Deanery')).toBeTruthy()
    expect(screen.getByText('3')).toBeTruthy()
    expect(screen.getByText('120')).toBeTruthy()
    expect(screen.getByText('22')).toBeTruthy()
  })

  it('lists donation totals per currency', () => {
    renderWithProviders(<RegionSummaryPanel regionId="r1" name="Estonia Deanery" />)

    expect(screen.getByText('EUR')).toBeTruthy()
    expect(screen.getByText('EUR 1,250.00')).toBeTruthy()
  })
})
