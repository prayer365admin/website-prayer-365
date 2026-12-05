import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import PageAccessGuard from '.'

const replace = vi.fn()
let pathname = '/dashboard/user-management/role'
let loading = false
let central = false
let granted: string[] = []

vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({ replace }),
}))

vi.mock('@/hooks/data/access-permission', () => ({
  useNavAccess: () => ({
    permission: {
      readAny: (subject: string) => ({ granted: granted.includes(subject) }),
      readOwn: () => ({ granted: false }),
      createAny: () => ({ granted: false }),
      createOwn: () => ({ granted: false }),
      updateAny: () => ({ granted: false }),
      updateOwn: () => ({ granted: false }),
      deleteAny: () => ({ granted: false }),
      deleteOwn: () => ({ granted: false }),
    },
    loading,
  }),
}))

vi.mock('@/hooks/data/me', () => ({
  useMyScopes: () => ({ scopes: [], central, loading: false }),
}))

describe('PageAccessGuard', () => {
  it('renders the page when the role holds the permission', () => {
    pathname = '/dashboard/churches'
    granted = ['prayer_church']
    loading = false
    render(
      <PageAccessGuard>
        <p>church list</p>
      </PageAccessGuard>,
    )
    expect(screen.getByText('church list')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
  })

  it('sends a refused address back to the dashboard', async () => {
    pathname = '/dashboard/user-management/role'
    granted = ['prayer_church']
    loading = false
    render(
      <PageAccessGuard>
        <p>role list</p>
      </PageAccessGuard>,
    )
    expect(screen.queryByText('role list')).toBeNull()
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard?notice=no_access'))
  })

  it('waits for the role before deciding anything', () => {
    replace.mockClear()
    pathname = '/dashboard/user-management/role'
    granted = []
    loading = true
    render(
      <PageAccessGuard>
        <p>role list</p>
      </PageAccessGuard>,
    )
    expect(screen.queryByText('role list')).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })

  it('refuses a central page for an account without a platform scope', async () => {
    replace.mockClear()
    pathname = '/dashboard/central/churches'
    granted = ['prayer_church']
    central = false
    loading = false
    render(
      <PageAccessGuard>
        <p>central churches</p>
      </PageAccessGuard>,
    )
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard?notice=no_access'))
  })
})
