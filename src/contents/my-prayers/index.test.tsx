import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ContentsMyPrayers from './index'

const prayers = vi.fn((_props: { churchId: string }) => <div>church prayers</div>)
const churches =
  vi.fn<() => { data: { id: string; name: string; languageCodes: string[] }[]; loading: boolean }>()

vi.mock('@/contents/churches/prayers', () => ({
  default: (props: { churchId: string }) => prayers(props),
}))

vi.mock('@/hooks/data/voice', () => ({
  useMyVoiceChurches: () => churches(),
}))

describe('ContentsMyPrayers', () => {
  it('renders the church prayer table for the linked church', () => {
    churches.mockReturnValue({
      data: [{ id: 'c1', name: 'Church', languageCodes: ['en'] }],
      loading: false,
    })

    render(<ContentsMyPrayers />)

    expect(screen.getByText('church prayers')).toBeTruthy()
    expect(prayers).toHaveBeenCalledWith({ churchId: 'c1' })
  })

  it('shows the empty state without a linked church', () => {
    churches.mockReturnValue({ data: [], loading: false })

    render(<ContentsMyPrayers />)

    expect(screen.getByText('Your account is not linked to a church yet.')).toBeTruthy()
    expect(prayers).not.toHaveBeenCalled()
  })
})
