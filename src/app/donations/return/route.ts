import { redirectToApp } from '@/utils/app-return'

/**
 * GET /donations/return — where a parish gift started in the app comes back to. With a
 * verified universal link the OS opens the app before this runs; otherwise this does.
 */
export const GET = (request: Request) =>
  redirectToApp('donations/return', new URL(request.url).searchParams)
