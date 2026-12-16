import { describe, expect, it } from 'vitest'
import { GET as give } from './give/route'
import { GET as parish } from '../donations/return/route'

const location = (res: Response) => res.headers.get('location')

describe('app return routes', () => {
  it('sends a parish gift back to the app with its query', () => {
    const res = parish(
      new Request('https://x.test/donations/return?outcome=success&session_id=cs_1'),
    )
    expect(res.status).toBe(302)
    expect(location(res)).toBe('prayer-365://donations/return?outcome=success&session_id=cs_1')
  })

  it('passes only well-formed public-gift params on', () => {
    expect(
      location(give(new Request('https://x.test/app-return/give?session_id=cs_1&amountMinor=500'))),
    ).toBe('prayer-365://give?session_id=cs_1&amountMinor=500')
    expect(
      location(give(new Request('https://x.test/app-return/give?session_id=<b>&next=evil'))),
    ).toBe('prayer-365://give')
  })
})
