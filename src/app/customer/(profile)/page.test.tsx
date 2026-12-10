import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Page from './page'

const m = vi.hoisted(() => ({
  requiredWebAuth: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT ${url}`)
  }),
  getMe: vi.fn(),
  listMyChurches: vi.fn(),
}))

vi.mock('@/utils/required-webauth', () => ({ default: m.requiredWebAuth }))
vi.mock('next/navigation', () => ({ redirect: m.redirect }))
vi.mock('@/controller/mobile', () => ({
  getMe: m.getMe,
  listMyChurches: m.listMyChurches,
}))
vi.mock('./_components/personal-profile', () => ({
  default: ({
    emailVerified,
    initialMe,
    mainChurchMissing,
  }: {
    emailVerified: boolean
    initialMe: { name: string }
    mainChurchMissing: boolean
  }) => (
    <div>
      Server profile: {initialMe.name}; verified: {String(emailVerified)}; missing church:{' '}
      {String(mainChurchMissing)}
    </div>
  ),
}))

describe('/customer page server guard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('redirects before reading or rendering profile data when unauthenticated', async () => {
    m.requiredWebAuth.mockRejectedValue(new Error('UNAUTHORIZED'))

    await expect(Page()).rejects.toThrow('REDIRECT /login')
    expect(m.getMe).not.toHaveBeenCalled()
  })

  it('passes server-loaded customer data to the client profile', async () => {
    m.requiredWebAuth.mockResolvedValue({
      session: { user: { user_id: 'u1' } },
      user: { email_verified_at: new Date('2024-10-01T00:00:00.000Z') },
    })
    m.getMe.mockResolvedValue({ id: 'u1', name: 'Maria', locale: 'en', mainChurchId: 'c1' })
    m.listMyChurches.mockResolvedValue([{ churchId: 'c1', churchName: 'Primary Church' }])

    render(await Page())

    expect(
      screen.getByText('Server profile: Maria; verified: true; missing church: false'),
    ).toBeTruthy()
    expect(m.getMe).toHaveBeenCalledWith({ userId: 'u1' })
  })

  it('flags a stored main church that left the approved list', async () => {
    m.requiredWebAuth.mockResolvedValue({
      session: { user: { user_id: 'u1' } },
      user: { email_verified_at: new Date('2024-10-01T00:00:00.000Z') },
    })
    m.getMe.mockResolvedValue({ id: 'u1', name: 'Maria', locale: 'en', mainChurchId: 'c1' })
    m.listMyChurches.mockResolvedValue([{ churchId: 'c2', churchName: 'Other Church' }])

    render(await Page())

    expect(
      screen.getByText('Server profile: Maria; verified: true; missing church: true'),
    ).toBeTruthy()
  })

  it('skips the church lookup when no main church is stored', async () => {
    m.requiredWebAuth.mockResolvedValue({
      session: { user: { user_id: 'u1' } },
      user: { email_verified_at: null },
    })
    m.getMe.mockResolvedValue({ id: 'u1', name: 'Maria', locale: 'en', mainChurchId: null })

    render(await Page())

    expect(
      screen.getByText('Server profile: Maria; verified: false; missing church: false'),
    ).toBeTruthy()
    expect(m.listMyChurches).not.toHaveBeenCalled()
  })
})
