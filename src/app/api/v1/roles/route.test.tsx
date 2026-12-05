// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const m = vi.hoisted(() => ({ granted: false, createRole: vi.fn() }))

vi.mock('@/utils/required-auth', () => ({
  default: async () => ({
    session: { user: { user_id: 'u1', role: { id: 'r1', name: 'prayer_global_admin' } } },
    permission: {
      createAny: (subject: string) => ({ granted: m.granted && subject === 'prayer_role' }),
    },
  }),
}))
vi.mock('@/controller/role', () => ({ createRole: m.createRole }))

import { POST } from './route'

const request = () =>
  new NextRequest('http://localhost/api/v1/roles', {
    method: 'POST',
    body: JSON.stringify({ name: 'prayer_reporter', type: 'USER', permission_list: {} }),
  })

describe('POST /api/v1/roles', () => {
  beforeEach(() => {
    m.granted = false
    m.createRole.mockReset().mockResolvedValue({ id: 'new-role' })
  })

  it('allows a role creator holding prayer_role create', async () => {
    m.granted = true
    const response = await POST(request())
    expect(response.status).toBe(201)
    expect(m.createRole).toHaveBeenCalled()
  })

  it('refuses the legacy staff subject alone', async () => {
    const response = await POST(request())
    expect(response.status).toBe(403)
    expect(m.createRole).not.toHaveBeenCalled()
  })
})
