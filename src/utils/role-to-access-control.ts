import { RoleDataModel } from '@/models/role'

type GrantRule = {
  possession: 'any' | 'own'
  attributes: string[]
}

type PermissionMap = {
  [subject: string]: {
    [action: string]: GrantRule[]
  }
}

/**
 * Add one catalogue row to the map. A subject+action may arrive twice — once
 * for ANY and once for OWN (prayer delete/read/update) — and the second row
 * must extend the grant rules, not replace the first. Replacing made the
 * super admin's ANY prayer grant disappear and hid the Prayers menu.
 */
const addRule = (map: PermissionMap, perm: RoleDataModel['permission'][number]) => {
  if (!map[perm.subject]) map[perm.subject] = {}
  const possession = (perm.scope.toLowerCase() === 'own' ? 'own' : 'any') as 'any' | 'own'
  const rules = map[perm.subject][perm.actions] ?? []
  if (!rules.some((rule) => rule.possession === possession)) {
    rules.push({ possession, attributes: ['*'] })
  }
  map[perm.subject][perm.actions] = rules
}

export const TransformRoleToAccessControl = ({ role }: { role: RoleDataModel }) => {
  const result = {
    [role.name]: role.permission.reduce<PermissionMap>((acc, perm) => {
      // v3 format: action → array of grant rules (ANY and OWN can coexist).
      addRule(acc, perm)
      return acc
    }, {}),
  }

  return result
}

export const TransformRolesToAccessControl = ({ roles }: { roles: RoleDataModel[] }) => {
  type AccessControl = {
    [roleName: string]: PermissionMap
  }

  const result = roles.reduce<AccessControl>((acc, role) => {
    acc[role.name] = role.permission.reduce<PermissionMap>((permAcc, perm) => {
      addRule(permAcc, perm)
      return permAcc
    }, {})

    return acc
  }, {})

  return result
}
