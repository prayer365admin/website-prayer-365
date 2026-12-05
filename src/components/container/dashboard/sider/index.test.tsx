import { renderWithProviders } from '@/test/frontend/render'
import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import SideBar from '.'

/*
 * The menu is permission-driven. This suite drives the permission object
 * directly so every role's menu can be asserted without a real session.
 */
let allowed: Set<string> | 'all' = 'all'

const permissionFor = () => ({
  readAny: (subject: string) => ({ granted: allowed === 'all' || allowed.has(subject) }),
  readOwn: (subject: string) => ({ granted: allowed === 'all' || allowed.has(subject) }),
  createAny: (subject: string) => ({ granted: allowed === 'all' || allowed.has(subject) }),
  createOwn: (subject: string) => ({ granted: allowed === 'all' || allowed.has(subject) }),
  updateAny: (subject: string) => ({ granted: allowed === 'all' || allowed.has(subject) }),
  updateOwn: (subject: string) => ({ granted: allowed === 'all' || allowed.has(subject) }),
  deleteAny: (subject: string) => ({ granted: allowed === 'all' || allowed.has(subject) }),
  deleteOwn: (subject: string) => ({ granted: allowed === 'all' || allowed.has(subject) }),
})

vi.mock('@/hooks/data/access-permission', () => ({
  useAccessPermission: () => permissionFor(),
}))

let central = true

vi.mock('@/hooks/data/me', () => ({
  useMyScopes: () => ({
    scopes: central ? [{ kind: 'GLOBAL', orgNodeId: 'g', name: 'root' }] : [],
    central,
    loading: false,
  }),
}))

const groups = (container: HTMLElement) =>
  container.querySelectorAll('.ant-menu-submenu > .ant-menu-submenu-title')

describe('dashboard sidebar menu', () => {
  it('keeps an expanded submenu closed when its heading is clicked', () => {
    central = true
    allowed = 'all'
    const { container } = renderWithProviders(<SideBar />)
    const churchSection = container.querySelector(
      '.ant-menu-submenu > .ant-menu-submenu-title[data-menu-id$="-churches"]',
    )

    expect(churchSection?.getAttribute('aria-expanded')).toBe('true')

    fireEvent.click(churchSection!)

    expect(churchSection?.getAttribute('aria-expanded')).toBe('false')
    expect(container.querySelectorAll('.ant-menu-submenu-open')).toHaveLength(2)
  })

  it('collapses and expands the sidebar while keeping section controls available', () => {
    central = true
    allowed = 'all'
    const { container } = renderWithProviders(<SideBar />)

    expect(screen.getAllByText('Churches').length).toBeGreaterThan(0)
    expect(container.querySelector('.ant-layout-sider-collapsed')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))

    expect(container.querySelector('.ant-layout-sider-collapsed')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeTruthy()

    const collapsedSections = container.querySelectorAll(
      '.ant-menu-inline-collapsed > .ant-menu-submenu > .ant-menu-submenu-title',
    )
    expect(collapsedSections).toHaveLength(3)
    expect(collapsedSections[0].querySelector('.layout-icon')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }))

    expect(container.querySelector('.ant-layout-sider-collapsed')).toBeNull()
    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeTruthy()
    expect(container.querySelectorAll('.ant-menu-submenu-open')).toHaveLength(3)
  })

  it('shows every group for a super admin', () => {
    central = true
    allowed = 'all'
    const { container } = renderWithProviders(<SideBar />)

    expect(groups(container)).toHaveLength(3)
    expect(screen.getAllByText('User Management').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Central').length).toBeGreaterThan(0)
    expect(screen.getAllByText('My Voice').length).toBeGreaterThan(0)
  })

  it('hides Central and User Management from a church admin', () => {
    central = false
    allowed = new Set([
      'prayer_church',
      'prayer_prayer',
      'prayer_event',
      'prayer_announcement',
      'prayer_donation',
      'prayer_voice_submission',
    ])
    const { container } = renderWithProviders(<SideBar />)

    expect(groups(container)).toHaveLength(1)
    expect(screen.getAllByText('Churches').length).toBeGreaterThan(0)
    expect(screen.queryByText('Central')).toBeNull()
    expect(screen.queryByText('User Management')).toBeNull()
  })

  it('shows Dashboard and My Voice only for a pastor', () => {
    central = false
    allowed = new Set(['prayer_voice_submission', 'prayer_church', 'prayer_prayer'])
    const { container } = renderWithProviders(<SideBar />)

    expect(groups(container)).toHaveLength(1)
    expect(screen.getAllByText('My Voice').length).toBeGreaterThan(0)
    expect(screen.queryByText('User Management')).toBeNull()
    expect(screen.queryByText('Central')).toBeNull()
  })

  it('shows the church list without write menus for a request reader', () => {
    central = false
    allowed = new Set(['prayer_church', 'prayer_request'])
    const { container } = renderWithProviders(<SideBar />)

    expect(groups(container)).toHaveLength(1)
    expect(screen.getAllByText('Churches').length).toBeGreaterThan(0)
    expect(screen.queryByText('My Voice')).toBeNull()
    expect(screen.queryByText('Central')).toBeNull()
  })
})
