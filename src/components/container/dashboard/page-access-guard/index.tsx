'use client'

import { canUseNav, requirementForPath } from '@/data/nav-access'
import { useNavAccess } from '@/hooks/data/access-permission'
import { useMyScopes } from '@/hooks/data/me'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'

/*
 * Page entry guard. It reads the same map the sidebar reads, so an address a
 * role cannot use never renders: the caller is sent back to the dashboard with
 * a short notice. The API refuses the same request anyway — this is the screen
 * half of the rule, not the security half.
 */
export default function PageAccessGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { permission, loading } = useNavAccess()
  const { central, staff, loading: scopeLoading } = useMyScopes()
  const allowed = canUseNav(permission, requirementForPath(pathname), { central, staff })

  useEffect(() => {
    if (!loading && !scopeLoading && !allowed) router.replace('/dashboard?notice=no_access')
  }, [allowed, loading, router, scopeLoading])

  if (loading || scopeLoading || !allowed) return null
  return <>{children}</>
}
