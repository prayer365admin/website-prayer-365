import { redirectToApp } from '@/utils/app-return'

/** GET /app-return/give — success and cancel target of a public gift started in the app. */
export const GET = (request: Request) => {
  const source = new URL(request.url).searchParams
  const query = new URLSearchParams()
  const sessionId = source.get('session_id')
  const amountMinor = source.get('amountMinor')
  if (sessionId && /^cs_[A-Za-z0-9_]+$/.test(sessionId)) query.set('session_id', sessionId)
  if (amountMinor && /^\d{1,7}$/.test(amountMinor)) query.set('amountMinor', amountMinor)
  return redirectToApp('give', query)
}
