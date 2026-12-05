import { AccessControl } from 'accesscontrol'
import { db } from '@/utils/db-connection'
import { GeneralError } from '@/utils/general-error'
import { GET_USER_SCOPE_DATA, scopeKind } from '@/providers/scope'
import { TransformRolesToAccessControl } from '@/utils/role-to-access-control'
import type { AreaScopeResult } from '@/models/scope'

/*
 * Area authorization for lists and staff work (plan 046).
 *
 * `requiredScope` answers for ONE target church or node. A country, diocese or
 * deanery admin works across every node under their own assignment, so lists
 * need the union of their granted subtrees instead of a single target.
 */

export const notAllowed = () =>
  new GeneralError({
    code: 403,
    error: 'UNAUTHORIZED',
    error_code: 'NOT_ALLOWED',
    details: 'This account is not allowed for this action.',
  })

const notFound = () =>
  new GeneralError({
    code: 404,
    error: 'NOT_FOUND',
    error_code: 'RESOURCE_NOT_FOUND',
    details: 'Resource not found.',
  })

type QueryMethod = (subject: string) => { granted: boolean }

/** True when the role holds `action` on `subject`; any wins, own only on request. */
export const roleGrants = ({
  ac,
  roleName,
  subject,
  action,
  allowOwn = false,
}: {
  ac: AccessControl
  roleName: string
  subject: string
  action: string
  allowOwn?: boolean
}): boolean => {
  const q = ac.can(roleName) as unknown as Record<string, QueryMethod>
  if (q[`${action}Any`](subject).granted) return true
  return allowOwn && q[`${action}Own`](subject).granted
}

export const resolveArea = async ({
  userId,
  subject,
  action,
  allowOwn = false,
}: {
  userId: string
  subject: string
  action: string
  allowOwn?: boolean
}): Promise<AreaScopeResult> => {
  const scopeData = await GET_USER_SCOPE_DATA({ userId })
  const ac = new AccessControl(TransformRolesToAccessControl({ roles: scopeData.roles }))

  const granting = scopeData.assignments.filter((a) =>
    roleGrants({ ac, roleName: a.role_name, subject, action, allowOwn }),
  )
  if (granting.length === 0) throw notAllowed()

  const children = new Map<string, string[]>()
  for (const node of scopeData._orgNodes) {
    if (!node.parent_id) continue
    const list = children.get(node.parent_id) ?? []
    list.push(node.id)
    children.set(node.parent_id, list)
  }
  const nodeById = new Map(scopeData._orgNodes.map((node) => [node.id, node]))

  const nodeIds = new Set<string>()
  for (const assignment of granting) {
    const stack = [assignment.org_node_id]
    while (stack.length) {
      const current = stack.pop() as string
      if (nodeIds.has(current)) continue
      nodeIds.add(current)
      children.get(current)?.forEach((child) => stack.push(child))
    }
  }

  const churchNodeIds = Array.from(nodeIds).filter((id) => nodeById.get(id)?.kind === 'CHURCH')
  const churches = churchNodeIds.length
    ? await db.church.findMany({
        where: { org_node_id: { in: churchNodeIds } },
        select: { id: true },
      })
    : []

  // Shortest ancestor chain = the highest node the caller holds: the area name.
  const topNodeId = granting
    .map((assignment) => assignment.org_node_id)
    .sort(
      (left, right) =>
        (scopeData.ancestors.get(left)?.length ?? 0) -
        (scopeData.ancestors.get(right)?.length ?? 0),
    )[0]
  const topNode = nodeById.get(topNodeId)

  return {
    churchIds: new Set(churches.map((church) => church.id)),
    nodeIds,
    scope: {
      kind: scopeKind((topNode?.kind ?? 'GLOBAL') as Parameters<typeof scopeKind>[0]),
      orgNodeId: topNodeId,
      name: topNode?.name ?? '',
    },
  }
}

/** A church whose org node sits outside the caller's area is a 404, not a hint. */
export const assertChurchInArea = async ({
  churchId,
  nodeIds,
}: {
  churchId: string
  nodeIds: Set<string>
}): Promise<string> => {
  const church = await db.church.findUnique({
    where: { id: churchId },
    select: { org_node_id: true },
  })
  if (!church || !nodeIds.has(church.org_node_id)) throw notFound()
  return church.org_node_id
}

export const assertNodeInArea = ({ nodeId, nodeIds }: { nodeId: string; nodeIds: Set<string> }) => {
  if (!nodeIds.has(nodeId)) throw notAllowed()
}

/**
 * Roles a region admin may hand out: strictly below their own level. A custom
 * role still needs every one of its grants inside the actor's set.
 */
const AREA_ASSIGNABLE_ROLES = [
  'prayer_church_admin',
  'prayer_pastor',
  'prayer_request_reader',
  'prayer_private_request_reader',
]

export const manageableRoleIds = async ({ userId }: { userId: string }): Promise<Set<string>> => {
  const [scopeData, roles] = await Promise.all([
    GET_USER_SCOPE_DATA({ userId }),
    db.role.findMany({ where: { deleted_at: null }, include: { permission: true } }),
  ])
  const held = new Set(
    scopeData.roles.flatMap((role) =>
      role.permission.map((p) => `${p.subject}|${p.actions}|${p.scope}`),
    ),
  )
  const out = new Set<string>()
  for (const role of roles) {
    const belowOwnLevel = AREA_ASSIGNABLE_ROLES.includes(role.name)
    const inside = role.permission.every((p) => held.has(`${p.subject}|${p.actions}|${p.scope}`))
    if (belowOwnLevel || inside) out.add(role.id)
  }
  return out
}
