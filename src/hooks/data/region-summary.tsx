import { RegionSummary } from '@/models/analytics'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'

/*
 * Regional aggregate read (`GET /admin/regions/:regionId/summary`). The server
 * resolves the descendant churches from the caller's assignment, so this hook
 * only passes the region id and renders numbers — never raw rows.
 */

export const useRegionSummary = (regionId?: string) => {
  const { data, isLoading } = useQuery({
    queryKey: ['region-summary', regionId],
    enabled: !!regionId,
    queryFn: async () => {
      const result = await axios.get(`/api/v1/admin/regions/${regionId}/summary`)
      return result.data.result as RegionSummary
    },
  })

  return { data, loading: isLoading }
}
