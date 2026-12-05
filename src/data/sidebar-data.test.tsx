import { AccessControl } from 'accesscontrol'
import { describe, expect, it } from 'vitest'
import { expandPrayerCatalogue } from '../../prisma/seeds/prayer-roles'
import { NAV_ENTRIES } from './sidebar-data'
import { canUseNav, requirementForPath, type NavPermission } from './nav-access'
import { TransformRoleToAccessControl } from '@/utils/role-to-access-control'
import { RoleDataModel } from '@/models/role'

/*
 * The super admin holds the whole catalogue, so nothing may be hidden from it.
 * This caught the real failure where a menu subject was never seeded: the menu
 * was correct, the catalogue was short, and the admin lost an entry.
 */

const catalogueRows = (): RoleDataModel['permission'] =>
  expandPrayerCatalogue().map((grant, index) => ({
    id: `catalogue-${index}`,
    subject: grant.subject,
    actions: grant.actions,
    scope: grant.scope,
    created_at: new Date(),
    updated_at: null,
    deleted_at: null,
  }))

const adminQuery = () =>
  new AccessControl(
    TransformRoleToAccessControl({
      role: { name: 'administrator', permission: catalogueRows() } as RoleDataModel,
    }),
  ).can('administrator') as unknown as NavPermission

const leaves = (entries: typeof NAV_ENTRIES): { label: string; href: string }[] =>
  entries.flatMap((entry) =>
    entry.children?.length
      ? leaves(entry.children as typeof NAV_ENTRIES)
      : [{ label: entry.label, href: entry.href as string }],
  )

describe('sidebar for the super admin', () => {
  it('shows every menu entry the catalogue can grant', () => {
    const permission = adminQuery()
    const hidden = leaves(NAV_ENTRIES).filter(
      (entry) =>
        !canUseNav(permission, requirementForPath(entry.href), { central: true, staff: true }),
    )

    expect(hidden).toEqual([])
  })
})
