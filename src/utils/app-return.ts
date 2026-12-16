import { PLATFORM_APP_SCHEME } from '@/config/platform-church'

/**
 * Hands a finished checkout straight back to the mobile app. The scheme and path are
 * fixed here; only the query travels, so this cannot be used as an open redirect.
 */
export const redirectToApp = (path: string, query: URLSearchParams) => {
  const search = query.toString()
  return new Response(null, {
    status: 302,
    headers: {
      Location: `${PLATFORM_APP_SCHEME}://${path}${search ? `?${search}` : ''}`,
      'Cache-Control': 'no-store',
    },
  })
}
