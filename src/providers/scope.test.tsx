// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { db } = vi.hoisted(() => ({
  db: {
    roleAssignment: { findMany: vi.fn() },
    orgNode: { findMany: vi.fn() },
  },
}))

vi.mock('@/utils/db-connection', () => ({ db }))

import { GET_USER_SCOPE_DATA } from './scope'

const nodes = [
  { id: 'n_country', kind: 'COUNTRY', parent_id: null },
  { id: 'n_diocese', kind: 'DIOCESE', parent_id: 'n_country' },
  { id: 'n_church', kind: 'CHURCH', parent_id: 'n_diocese' },
]

const role = (name: string) => ({ id: `r_${name}`, name, permission: [] })

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(db.orgNode.findMany).mockResolvedValue(nodes as never)
})

describe('GET_USER_SCOPE_DATA tenancy', () => {
  it('drops an ancestor-node pastor assignment but keeps the church one', async () => {
    vi.mocked(db.roleAssignment.findMany).mockResolvedValue([
      { role_id: 'r_pastor', role: role('prayer_pastor'), org_node_id: 'n_diocese' },
      { role_id: 'r_pastor', role: role('prayer_pastor'), org_node_id: 'n_church' },
      { role_id: 'r_admin', role: role('prayer_church_admin'), org_node_id: 'n_diocese' },
    ] as never)

    const data = await GET_USER_SCOPE_DATA({ userId: 'u1' })

    expect(data.assignments).toEqual([
      { role_id: 'r_pastor', role_name: 'prayer_pastor', org_node_id: 'n_church' },
      { role_id: 'r_admin', role_name: 'prayer_church_admin', org_node_id: 'n_diocese' },
    ])
    expect(data.roles.map((r) => r.name)).toEqual(['prayer_pastor', 'prayer_church_admin'])
    expect(data.ancestors.get('n_church')).toEqual(['n_church', 'n_diocese', 'n_country'])
  })
})
