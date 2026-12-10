import { axiosMock, Providers, renderWithProviders } from '@/test/frontend/render'
import { useRemoteOptions } from '@/hooks/data/remote-options'
import { act, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RemoteSelect from '.'

// Request params passed to axios.get(url, config); config is loosely typed in the
// shared axios mock, so narrow it once here instead of at every call site.
const requestParams = (call: unknown[]): Record<string, unknown> => {
  const config = call[1]
  if (config && typeof config === 'object' && 'params' in config) {
    const params = config.params
    if (params && typeof params === 'object') return params as Record<string, unknown>
  }
  return {}
}

const VIimsi = { id: 'church-viimsi', name: 'Viimsi Püha Jaakobi kogudus', status: 'APPROVED' }

const rows = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => ({
    id: `church-${from + index}`,
    name: `Church ${from + index}`,
    status: 'APPROVED',
  }))

describe('RemoteSelect', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    axiosMock.get.mockImplementation(async (_url: string, config?: unknown) => {
      const params = requestParams([_url, config])
      if (params.search) return { data: { result: [VIimsi], total: 1 } }
      // 60 rows over two pages: page 2 holds church-50..church-59.
      return { data: { result: params.page === 2 ? rows(50, 60) : rows(0, 50), total: 60 } }
    })
  })

  it('refetches from the server with the typed term instead of filtering the loaded page', async () => {
    const user = userEvent.setup()
    renderWithProviders(<RemoteSelect aria-label="Pick church" id="test-church" kind="church" />)

    const combobox = screen.getByRole('combobox', { name: 'Pick church' })
    await user.click(combobox)

    await screen.findByText('Church 0')
    expect(requestParams(axiosMock.get.mock.calls[0])).toMatchObject({
      page: 1,
      limit: 50,
      order_by: 'name',
    })

    await user.type(combobox, 'viimsi')

    // A row outside the first page is only reachable through the server search.
    expect(await screen.findByText('Viimsi Püha Jaakobi kogudus')).toBeTruthy()
    const searched = axiosMock.get.mock.calls.map(requestParams)
    expect(searched).toContainEqual(expect.objectContaining({ page: 1, search: 'viimsi' }))
  })

  it('appends the next page so rows past the first page stay reachable', async () => {
    const { result } = renderHook(() => useRemoteOptions({ id: 'paging', kind: 'church' }), {
      wrapper: ({ children }) => <Providers>{children}</Providers>,
    })

    await waitFor(() => expect(result.current.options).toHaveLength(50))
    expect(result.current.hasMore).toBe(true)

    act(() => result.current.loadMore())

    await waitFor(() => expect(result.current.options).toHaveLength(60))
    expect(result.current.options[59]).toMatchObject({ value: 'church-59' })
    expect(result.current.hasMore).toBe(false)
    expect(
      axiosMock.get.mock.calls.map((call) => requestParams(call)).map((params) => params.page),
    ).toContain(2)
  })
})
