import { renderHook, waitFor } from '@testing-library/react'
import { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axiosMock, createTestQueryClient, Providers } from '@/test/frontend/render'
import { useMyScopes } from './me'

const wrapper = ({ children }: { children: ReactNode }) => (
  <Providers client={createTestQueryClient()}>{children}</Providers>
)

const identity = (kinds: string[]) => ({
  data: {
    result: {
      id: 'u1',
      email: 'admin@catatia.com',
      name: 'Admin',
      scopes: kinds.map((kind, index) => ({ kind, orgNodeId: `n${index}`, name: `node ${index}` })),
    },
  },
})

describe('useMyScopes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('treats the normalised global scope as central', async () => {
    // GET /admin/me returns lower-case kinds; comparing with 'GLOBAL' hid every
    // central menu entry from the super admin.
    axiosMock.get.mockResolvedValue(identity(['global']))

    const { result } = renderHook(() => useMyScopes(), { wrapper })

    await waitFor(() => expect(result.current.central).toBe(true))
  })

  it('does not treat a church scope as central', async () => {
    axiosMock.get.mockResolvedValue(identity(['church']))

    const { result } = renderHook(() => useMyScopes(), { wrapper })

    await waitFor(() => expect(result.current.scopes).toHaveLength(1))
    expect(result.current.central).toBe(false)
  })
})
