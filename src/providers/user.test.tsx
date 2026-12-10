import { beforeEach, describe, expect, it, vi } from 'vitest'

const tx = vi.hoisted(() => ({
  role: { findUnique: vi.fn() },
  church: { findFirst: vi.fn() },
  user: { create: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
  userChurch: { create: vi.fn() },
  oAuthAccount: { create: vi.fn(), findUnique: vi.fn() },
  notificationPreference: { createMany: vi.fn() },
}))
const db = vi.hoisted(() => ({
  $transaction: vi.fn(),
  user: { count: vi.fn(), findMany: vi.fn() },
}))

vi.mock('@/utils/db-connection', () => ({ db }))

import {
  COUNT_ACTIVE_CUSTOMERS,
  CREATE_CUSTOMER,
  FIND_OR_CREATE_OAUTH_CUSTOMER,
  GET_CUSTOMERS,
  GET_USERS,
  LIST_ACTIVE_CUSTOMERS,
} from './user'
import { NOT_TEST_EMAIL } from '@/utils/mail-audience'

const payload = {
  email: 'maria@example.com',
  name: 'Maria',
  password: 'hashed',
  locale: 'et',
  main_church_id: 'c1',
  role_name: 'prayer_user',
}

describe('CREATE_CUSTOMER (WB1 signup)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    db.$transaction.mockImplementation(async (fn: (t: typeof tx) => unknown) => fn(tx))
    tx.role.findUnique.mockResolvedValue({ id: 'r-user' })
    tx.church.findFirst.mockResolvedValue({ id: 'c1' })
    tx.user.create.mockResolvedValue({ id: 'u1', email: payload.email, name: 'Maria' })
  })

  it('creates the user with role + locale and its single main church inside one transaction', async () => {
    const result = await CREATE_CUSTOMER(payload)

    expect(db.$transaction).toHaveBeenCalledTimes(1)
    expect(tx.church.findFirst).toHaveBeenCalledWith({
      where: { id: 'c1', status: 'APPROVED', is_platform: false },
      select: { id: true },
    })
    expect(tx.user.create).toHaveBeenCalledWith({
      data: {
        email: payload.email,
        name: 'Maria',
        password: 'hashed',
        locale: 'et',
        role_id: 'r-user',
      },
      omit: { password: true },
    })
    expect(tx.userChurch.create).toHaveBeenCalledWith({
      data: { user_id: 'u1', church_id: 'c1', is_main: true, is_followed: true },
    })
    expect(result.user?.id).toBe('u1')
  })

  it('creates nothing when the role is not seeded', async () => {
    tx.role.findUnique.mockResolvedValue(null)

    expect(await CREATE_CUSTOMER(payload)).toEqual({
      role: null,
      user: null,
      churchNotFound: false,
    })
    expect(tx.user.create).not.toHaveBeenCalled()
  })

  it('creates nothing when the main church is not APPROVED', async () => {
    tx.church.findFirst.mockResolvedValue(null)

    const result = await CREATE_CUSTOMER(payload)

    expect(result.churchNotFound).toBe(true)
    expect(tx.user.create).not.toHaveBeenCalled()
    expect(tx.userChurch.create).not.toHaveBeenCalled()
  })

  it('without a main church: creates the user only, no church lookup or row', async () => {
    const result = await CREATE_CUSTOMER({ ...payload, main_church_id: null })

    expect(result.user?.id).toBe('u1')
    expect(tx.church.findFirst).not.toHaveBeenCalled()
    expect(tx.userChurch.create).not.toHaveBeenCalled()
  })
})

describe('staff vs customer lists (R-01/R-02)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Array form of $transaction: resolve each query.
    db.$transaction.mockImplementation(async (ops: unknown[]) => Promise.all(ops))
    db.user.count.mockResolvedValue(0)
    db.user.findMany.mockResolvedValue([])
  })

  it('staff list excludes the prayer_user customer role (and role-less users)', async () => {
    await GET_USERS({ limit: 10, page: 1 })

    expect(db.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { role: { is: { name: { not: 'prayer_user' } } } },
      }),
    )
  })

  it('keeps a staff account whose only assignment was revoked', async () => {
    await GET_USERS({
      limit: 10,
      page: 1,
      manageableRoleIds: ['r-pastor'],
      orgNodeIds: ['n1'],
    })

    const where = db.user.findMany.mock.calls[0][0].where
    const visibility = where.AND[1].OR

    // A revoked assignment is history. "No ACTIVE assignment" must still match,
    // so revoking a church does not make the person vanish from the staff list.
    expect(visibility[0]).toEqual({ roleAssignments: { none: { revoked_at: null } } })
    expect(visibility[1]).toEqual({
      roleAssignments: { some: { revoked_at: null, org_node_id: { in: ['n1'] } } },
    })
  })

  it('customer list = no role OR prayer_user, combined with the search', async () => {
    await GET_CUSTOMERS({ limit: 10, page: 1, search: 'maria' })

    const where = db.user.findMany.mock.calls[0][0].where
    expect(where.AND[0]).toEqual({
      OR: [{ role_id: null }, { role: { is: { name: 'prayer_user' } } }],
    })
    expect(where.AND[1].OR.length).toBeGreaterThan(0)
  })
  it('filters customers by verified/unverified status', async () => {
    await GET_CUSTOMERS({ limit: 10, page: 1, status: 'verified' })
    const verifiedWhere = db.user.findMany.mock.calls[0][0].where
    expect(verifiedWhere.AND[1]).toEqual({ email_verified_at: { not: null } })

    await GET_CUSTOMERS({ limit: 10, page: 1, status: 'unverified' })
    const unverifiedWhere = db.user.findMany.mock.calls[1][0].where
    expect(unverifiedWhere.AND[1]).toEqual({ email_verified_at: null })
  })

  it('hides erased customers by default and shows them with includeDeleted', async () => {
    await GET_CUSTOMERS({ limit: 10, page: 1 })
    expect(db.user.findMany.mock.calls[0][0].where.AND).toContainEqual({ deleted_at: null })

    await GET_CUSTOMERS({ limit: 10, page: 1, includeDeleted: true })
    expect(db.user.findMany.mock.calls[1][0].where.AND).not.toContainEqual({ deleted_at: null })
  })

  it('joins the latest non-cancelled deletion job, including completed ones (erased rows)', async () => {
    await GET_CUSTOMERS({ limit: 10, page: 1 })
    const inc = db.user.findMany.mock.calls[0][0].include.privacyJobs
    expect(inc.where.state.in).toEqual(['ACCEPTED', 'RUNNING', 'COMPLETED'])
    expect(inc.take).toBe(1)
  })

  it('filters deletion_pending customers', async () => {
    await GET_CUSTOMERS({ limit: 10, page: 1, status: 'deletion_pending' })
    expect(db.user.findMany.mock.calls[0][0].where.AND[1]).toEqual({ status: 'deletion_pending' })
  })

  it('counts only active, non-deleted customer accounts for the public fellowship total', async () => {
    db.user.count.mockResolvedValue(37)

    await expect(COUNT_ACTIVE_CUSTOMERS()).resolves.toBe(37)
    expect(db.user.count).toHaveBeenCalledWith({
      where: {
        deleted_at: null,
        status: 'active',
        OR: [{ role_id: null }, { role: { is: { name: 'prayer_user' } } }],
      },
    })
  })
})

describe('FIND_OR_CREATE_OAUTH_CUSTOMER', () => {
  const input = {
    provider: 'google',
    providerAccountId: 'google-123',
    email: 'maria@example.com',
    name: 'Maria',
    profilePicture: 'https://example.com/maria.png',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    db.$transaction.mockImplementation(async (fn: (t: typeof tx) => unknown) => fn(tx))
    tx.oAuthAccount.findUnique.mockResolvedValue(null)
    tx.role.findUnique.mockResolvedValue({ id: 'r-user' })
  })

  it('creates a verified customer and links the Google subject', async () => {
    tx.user.findUnique.mockResolvedValue(null)
    tx.user.create.mockResolvedValue({
      id: 'u1',
      ...input,
      role: { id: 'r-user', name: 'prayer_user', permission: [] },
      status: 'active',
      auth_version: 1,
    })

    const result = await FIND_OR_CREATE_OAUTH_CUSTOMER(input)

    expect(tx.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: input.email,
          password: null,
          email_verified_at: expect.any(Date),
          role_id: 'r-user',
        }),
      }),
    )
    expect(tx.oAuthAccount.create).toHaveBeenCalledWith({
      data: {
        user_id: 'u1',
        provider: 'google',
        provider_account_id: 'google-123',
      },
    })
    expect(result?.id).toBe('u1')
  })

  it('links an existing customer with the same verified email', async () => {
    const existing = {
      id: 'u1',
      email: input.email,
      name: 'Maria',
      status: 'active',
      role: null,
      email_verified_at: null,
      profile_picture: null,
    }
    tx.user.findUnique.mockResolvedValue(existing)
    tx.user.update.mockResolvedValue({ ...existing, email_verified_at: new Date() })

    await FIND_OR_CREATE_OAUTH_CUSTOMER(input)

    expect(tx.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'u1' },
        data: expect.objectContaining({ email_verified_at: expect.any(Date) }),
      }),
    )
    expect(tx.oAuthAccount.create).toHaveBeenCalled()
  })

  it('does not link a staff account through customer Google login', async () => {
    tx.user.findUnique.mockResolvedValue({
      id: 'staff-1',
      email: input.email,
      status: 'active',
      role: { name: 'prayer_administrator' },
    })

    expect(await FIND_OR_CREATE_OAUTH_CUSTOMER(input)).toBeNull()
    expect(tx.oAuthAccount.create).not.toHaveBeenCalled()
  })
})

describe('daily-prayer audience (D-GP-12)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    db.user.findMany.mockResolvedValue([])
  })

  it('restricts the audience to active customers with no live staff grant', async () => {
    await LIST_ACTIVE_CUSTOMERS({ limit: 500 })

    const where = db.user.findMany.mock.calls[0][0].where
    expect(where).toMatchObject({ status: 'active', deleted_at: null })
    expect(where.role).toEqual({ is: { name: 'prayer_user' } })
    expect(where.roleAssignments).toEqual({
      none: { revoked_at: null, role: { is: { name: { not: 'prayer_user' } } } },
    })
    expect(where.NOT).toEqual(NOT_TEST_EMAIL)
    expect(where.id).toBeUndefined()
  })

  it('pages past the cursor', async () => {
    await LIST_ACTIVE_CUSTOMERS({ cursor: 'u0007', limit: 500 })

    expect(db.user.findMany).toHaveBeenCalledWith({
      where: {
        status: 'active',
        deleted_at: null,
        role: { is: { name: 'prayer_user' } },
        roleAssignments: {
          none: { revoked_at: null, role: { is: { name: { not: 'prayer_user' } } } },
        },
        NOT: NOT_TEST_EMAIL,
        id: { gt: 'u0007' },
      },
      orderBy: { id: 'asc' },
      take: 500,
      select: { id: true, name: true, email: true, locale: true },
    })
  })
})

describe('customer notification defaults (D-GP-5)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    db.$transaction.mockImplementation(async (fn: (t: typeof tx) => unknown) => fn(tx))
    tx.role.findUnique.mockResolvedValue({ id: 'r-user' })
    tx.user.create.mockResolvedValue({ id: 'u-new' })
  })

  it('writes five ON preference rows for a new customer', async () => {
    await CREATE_CUSTOMER(payload)

    expect(tx.notificationPreference.createMany).toHaveBeenCalledWith({
      data: [
        { user_id: 'u-new', type: 'daily_prayer', enabled: true },
        { user_id: 'u-new', type: 'church_prayer', enabled: true },
        { user_id: 'u-new', type: 'church_events', enabled: true },
        { user_id: 'u-new', type: 'announcements', enabled: true },
        { user_id: 'u-new', type: 'donation_reminder', enabled: true },
      ],
      skipDuplicates: true,
    })
  })

  it('writes no preference rows when the customer role is missing', async () => {
    tx.role.findUnique.mockResolvedValue(null)

    const result = await CREATE_CUSTOMER(payload)

    expect(result.role).toBeNull()
    expect(tx.notificationPreference.createMany).not.toHaveBeenCalled()
  })
})
