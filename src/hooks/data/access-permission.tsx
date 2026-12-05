import { RoleDataModel } from '@/models/role'
import { TransformRoleToAccessControl } from '@/utils/role-to-access-control'
import { AccessControl } from 'accesscontrol'
import { useSession } from 'next-auth/react'
import { useRole } from './role'

/**
 * Session role plus its permission rows, with a loading flag. The menu and the
 * page guard wait for the role before hiding or redirecting anything: acting on
 * the empty fallback would flash a "no access" state on every first paint.
 */
export const useNavAccess = () => {
  const { data: session, status } = useSession()
  const { data: role, loading } = useRole(session?.user.role?.id)

  const grantObject = TransformRoleToAccessControl({
    role: role
      ? role
      : ({
          name: 'non-user',
          permission: [{ subject: 'nothing', actions: 'read', scope: 'ANY' }],
        } as RoleDataModel),
  })
  const accessPermission = new AccessControl(grantObject)

  return {
    permission: accessPermission.can(role ? role.name : 'non-user'),
    loading: status === 'loading' || loading,
  }
}

export const useAccessPermission = () => useNavAccess().permission
