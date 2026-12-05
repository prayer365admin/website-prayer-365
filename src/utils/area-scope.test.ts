import { beforeEach, describe, expect, it, vi } from 'vitest'
import { assertChurchInArea, assertNodeInArea, resolveArea } from './area-scope'
import type { ResolvedUserScope } from '@/models/scope'

const GLOBAL = { id: 'n-global', parent_id: null, kind: 'GLOBAL' as const, name: 'Global' }
const COUNTRY = { id: 'n-country', parent_id: 'n-global', kind: 'COUNTRY' as const, name: 'EE' }
const D1 = { id: 'n-d1', parent_id: 'n-country', kind: 'DIOCESE' as const, name: 'D1' }
const D2 = { id: 'n-d2', parent_id: 'n-country', kind: 'DIOCESE' as const, name: 'D2' }
const C1 = { id: 'n-c1', parent_id: 'n-d1', kind: 'CHURCH' as const, name: 'C1' }
const C2 = { id: 'n-c2', parent_id: 'n-d2', kind: 'CHURCH' as const, name: 'C2' }

const ancestors = new Map<string, string[]>([
  [C1.id, [C1.id, D1.id, COUNTRY.id, GLOBAL.id]],
  [C2.id, [C2.id, D2.id, COUNTRY.id, GLOBAL.id]],
  [D1.id, [D1.id, COUNTRY.id, GLOBAL.id]],
  [D2.id, [D2.id, COUNTRY.id, GLOBAL.id]],
  [COUNTRY.id, [COUNTRY.id, GLOBAL.id]],
  [GLOBAL.id, [GLOBAL.id]],
])

const role = (name: string, grant: { subject: string; actions: string; scope: 'ANY' | 'OWN' }) => ({
  id: `role-${name}`,
  name,
  type: 'SYSTEM' as const,
  version: 1,
  permission: grant.actions.split(',').map((action) => ({
    id: `p-${name}-${action}`,
    subject: grant.subject,
    actions: action,
    scope: grant.scope,
  })),
})

const scope = (assignments: ResolvedUserScope['assignments']): ResolvedUserScope => ({
  assignments,
  roles: assignments.map((a) => (a as unknown as { role: ReturnType<typeof role> }).role as never),
  ancestors,
  _orgNodes: [GLOBAL, COUNTRY, D1, D2, C1, C2],
})

const assigning = (roleName: string, nodeId: string, grant: Parameters<typeof role>[1]) => ({
  role_id: `role-${roleName}`,
  role_name: roleName,
  org_node_id: nodeId,
  role: role(roleName, grant),
})

let data: ResolvedUserScope

vi.mock('@/providers/scope', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/providers/scope')>()),
  GET_USER_SCOPE_DATA: vi.fn(async () => data),
}))

const churchRows: Record<string, string> = {}
const orgNodeByChurch: Record<string, string> = {}

vi.mock('@/utils/db-connection', () => ({
  db: {
    church: {
      findMany: vi.fn(async ({ where }: { where: { org_node_id: { in: string[] } } }) =>
        where.org_node_id.in
          .filter((nodeId) => churchRows[nodeId])
          .map((nodeId) => ({ id: churchRows[nodeId] })),
      ),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
        orgNodeByChurch[where.id] ? { org_node_id: orgNodeByChurch[where.id] } : null,
      ),
    },
    role: { findMany: vi.fn(async () => []) },
  },
}))

beforeEach(() => {
  vi.clearAllMocks()
  churchRows['n-c1'] = 'c1'
  churchRows['n-c2'] = 'c2'
  orgNodeByChurch.c1 = 'n-c1'
  orgNodeByChurch.c2 = 'n-c2'
  data = scope([])
})

describe('resolveArea', () => {
  it('returns the union of two assignments under one country', async () => {
    data = scope([
      assigning('prayer_diocese_admin', D1.id, {
        subject: 'prayer_church',
        actions: 'read',
        scope: 'ANY',
      }),
      assigning('prayer_diocese_admin', D2.id, {
        subject: 'prayer_church',
        actions: 'read',
        scope: 'ANY',
      }),
    ])

    const area = await resolveArea({ userId: 'u1', subject: 'prayer_church', action: 'read' })

    expect(area.churchIds).toEqual(new Set(['c1', 'c2']))
    expect(area.nodeIds.has(D1.id)).toBe(true)
    expect(area.nodeIds.has(D2.id)).toBe(true)
  })

  it('contains the church nodes themselves', async () => {
    data = scope([
      assigning('prayer_country_admin', COUNTRY.id, {
        subject: 'prayer_church',
        actions: 'read',
        scope: 'ANY',
      }),
    ])

    const area = await resolveArea({ userId: 'u1', subject: 'prayer_church', action: 'read' })

    expect(area.nodeIds.has(C1.id)).toBe(true)
    expect(area.nodeIds.has(C2.id)).toBe(true)
    expect(area.scope.kind).toBe('country')
    expect(area.scope.name).toBe('EE')
  })

  it('refuses a node outside the area', () => {
    expect(() => assertNodeInArea({ nodeId: D1.id, nodeIds: new Set([D2.id]) })).toThrow()
    expect(assertNodeInArea({ nodeId: D2.id, nodeIds: new Set([D2.id]) })).toBeUndefined()
  })

  it('refuses an account with no granting assignment', async () => {
    data = scope([
      assigning('prayer_request_reader', C1.id, {
        subject: 'prayer_request',
        actions: 'read',
        scope: 'ANY',
      }),
    ])

    await expect(
      resolveArea({ userId: 'u1', subject: 'prayer_church', action: 'read' }),
    ).rejects.toMatchObject({ code: 403, error_code: 'NOT_ALLOWED' })
  })

  it('lets a global assignment reach every node and church', async () => {
    data = scope([
      assigning('prayer_global_admin', GLOBAL.id, {
        subject: 'prayer_church',
        actions: 'read',
        scope: 'ANY',
      }),
    ])

    const area = await resolveArea({ userId: 'u1', subject: 'prayer_church', action: 'read' })

    expect(area.nodeIds.size).toBe(6)
    expect(area.churchIds).toEqual(new Set(['c1', 'c2']))
    expect(area.scope.kind).toBe('global')
  })

  it('returns 404 for a church outside the area', async () => {
    await expect(
      assertChurchInArea({ churchId: 'c2', nodeIds: new Set([C1.id]) }),
    ).rejects.toMatchObject({ code: 404 })
    await expect(assertChurchInArea({ churchId: 'c1', nodeIds: new Set([C1.id]) })).resolves.toBe(
      C1.id,
    )
  })

  it('does not accept an own-only grant unless asked', async () => {
    data = scope([
      assigning('prayer_pastor', C1.id, {
        subject: 'prayer_prayer',
        actions: 'read',
        scope: 'OWN',
      }),
    ])

    await expect(
      resolveArea({ userId: 'u1', subject: 'prayer_prayer', action: 'read' }),
    ).rejects.toMatchObject({ code: 403 })
    await expect(
      resolveArea({ userId: 'u1', subject: 'prayer_prayer', action: 'read', allowOwn: true }),
    ).resolves.toMatchObject({ churchIds: new Set(['c1']) })
  })
})
