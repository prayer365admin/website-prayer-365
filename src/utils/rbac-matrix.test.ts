import { describe, expect, it } from 'vitest'
import { expandPrayerCatalogue, PRAYER_ROLES, roleGrantRows } from '../../prisma/seeds/prayer-roles'

const rowsFor = (name: string) => {
  const role = PRAYER_ROLES.find((r) => r.name === name)
  if (!role) throw new Error(`missing role ${name}`)
  return roleGrantRows(role)
}

describe('role matrix', () => {
  it('catalogue has 85 rows over 33 subjects', () => {
    const rows = expandPrayerCatalogue()
    expect(rows).toHaveLength(85)
    expect(new Set(rows.map((r) => r.subject)).size).toBe(33)
  })

  it('global admin holds the whole catalogue', () => {
    expect(rowsFor('prayer_global_admin')).toHaveLength(85)
  })

  it('area admin holds 51 rows', () => {
    for (const name of ['prayer_country_admin', 'prayer_diocese_admin', 'prayer_deanery_admin']) {
      expect(rowsFor(name)).toHaveLength(51)
    }
  })

  it('church admin holds 39 rows', () => {
    expect(rowsFor('prayer_church_admin')).toHaveLength(39)
  })

  it('pastor holds 9 rows, own work plus the pastor list and voice generation', () => {
    const rows = rowsFor('prayer_pastor')
    expect(rows).toHaveLength(9)
    expect(rows.filter((r) => r.scope === 'OWN')).toHaveLength(7)
  })

  it('global, area and church admins hold a church-wide prayer delete', () => {
    for (const role of PRAYER_ROLES) {
      if (
        [
          'prayer_global_admin',
          'prayer_church_admin',
          'prayer_country_admin',
          'prayer_diocese_admin',
          'prayer_deanery_admin',
        ].includes(role.name)
      )
        continue
      const deleteAny = roleGrantRows(role).some(
        (r) => r.subject === 'prayer_prayer' && r.actions === 'delete' && r.scope === 'ANY',
      )
      expect(deleteAny, role.name).toBe(false)
    }
  })
})
