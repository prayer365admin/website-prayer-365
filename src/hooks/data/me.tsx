import { MobileChangePassword } from '@/models/mobile'
import { useMutation, useQuery } from '@tanstack/react-query'
import axios from 'axios'

/*
 * Identity + the org scopes the caller holds (`GET /admin/me`). The menu and the
 * page guard use the scope kinds to tell a central account from a church-level
 * one: both can hold the same permission subject, only the scope differs.
 */

export type MeScope = { kind: string; orgNodeId: string; name: string }

export type MeIdentity = {
  id: string
  email: string
  name: string | null
  scopes: MeScope[]
}

const queryKey = 'admin-me'

export const useMyScopes = () => {
  const { data, isLoading } = useQuery({
    queryKey: [queryKey],
    queryFn: async () => {
      const result = await axios.get('/api/v1/admin/me')
      return result.data.result as MeIdentity
    },
  })

  const scopes = data?.scopes ?? []
  const central = scopes.some((scope) => scope.kind === 'global')
  // Any assignment above a church: country, diocese, deanery or global.
  const staff = scopes.some((scope) => scope.kind !== 'church')
  return {
    scopes,
    central,
    staff,
    loading: isLoading,
  }
}

/*
 * `POST /admin/me/password` — the signed-in staff member changes their own password. The current
 * password is verified server side; no error notification here, the modal maps the code to an
 * inline message next to the field it belongs to.
 */
export const useChangeMyPassword = () => {
  const { mutateAsync: onChange, isPending } = useMutation({
    mutationFn: async (payload: MobileChangePassword) =>
      axios.post('/api/v1/admin/me/password', payload),
  })
  return { onChange, loading: isPending }
}
