import { Prisma } from '@prisma/client'
import { db } from '@/utils/db-connection'
import { GeneralError } from '@/utils/general-error'
import { auditPayload } from '@/utils/audit'
import { hashContent } from '@/utils/hash'
import customSlugify from '@/utils/slugify'
import { mapVersion, PrayerListQuery, PrayerOutput, PrayerVersionOutput } from '@/models/prayer'
import { sanitizePrayerRichText } from '@/utils/sanitize-prayer-rich-text'

/** Newest audio of a version (any status): the editor resumes an in-flight generation from it. */
const LATEST_AUDIO = {
  orderBy: { created_at: 'desc' },
  take: 1,
  select: { id: true, status: true },
} as const

/*
 * Prayer content adapter (Tasks 21/22/25).
 *
 * Discipline: every read is scoped by a resolved `churchIds` set (count AND
 * row). Creates/states are transactional — the business row, version snapshots,
 * pointer updates, outbox job and audit commit atomically.
 *
 * Prayer.version is the concurrency token for every state transition; a write
 * that no longer matches returns 409 STALE_VERSION.
 */

const toIds = (churchIds: Set<string>) => Array.from(churchIds)
const PRAYER_SLUG_MAX_LENGTH = 140

const uniquePrayerSlug = async (title: string, tx: Prisma.TransactionClient): Promise<string> => {
  const normalized = customSlugify({ text: title, isExists: false })
  const base = (normalized || 'prayer').slice(0, PRAYER_SLUG_MAX_LENGTH).replace(/-+$/, '')
  let candidate = base

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const existing = await tx.prayer.findUnique({
      where: { slug: candidate },
      select: { id: true },
    })
    if (!existing) return candidate
    candidate = customSlugify({
      text: base.slice(0, PRAYER_SLUG_MAX_LENGTH - 7),
      isExists: true,
    })
  }

  throw new GeneralError({
    code: 500,
    error: 'INTERNAL_ERROR',
    error_code: 'SLUG_GENERATION_FAILED',
    details: 'Could not generate a unique prayer slug.',
  })
}

const stale = () =>
  new GeneralError({
    code: 409,
    error: 'CONFLICT',
    error_code: 'STALE_VERSION',
    details: 'This prayer has changed. Refresh and try again.',
  })
const notFound = () =>
  new GeneralError({
    code: 404,
    error: 'NOT_FOUND',
    error_code: 'RESOURCE_NOT_FOUND',
    details: 'Prayer not found.',
  })

type VersionRow = {
  id: string
  version_number: number
  pastor_id: string
  title: string
  introduction: string | null
  body: string
  language_code: string
  text_hash: string
  approved_by: string | null
  approved_by_user?: { name: string } | null
  approved_at: Date | null
  selected_audio_id: string | null
  created_at: Date
  audio?: { id: string; status: string }[]
}

const mapSafeVersion = (version: VersionRow): PrayerVersionOutput => ({
  ...mapVersion(version),
  introduction: version.introduction ? sanitizePrayerRichText(version.introduction) || null : null,
  body: sanitizePrayerRichText(version.body),
})

const mapPrayer = (
  p: {
    id: string
    church_id: string
    version: number
    created_at: Date
    featured_asset_id: string | null
    current_version_id: string | null
    published_version_id: string | null
    scheduled_version_id: string | null
    scheduled_at: Date | null
    published_at: Date | null
  },
  current: VersionRow | null,
): PrayerOutput => ({
  id: p.id,
  churchId: p.church_id,
  version: p.version,
  createdAt: p.created_at.toISOString(),
  featuredAssetId: p.featured_asset_id ?? null,
  current: current ? mapSafeVersion(current) : null,
  published:
    p.published_version_id && p.published_at
      ? { prayerVersionId: p.published_version_id, publishedAt: p.published_at.toISOString() }
      : null,
  scheduled:
    p.scheduled_version_id && p.scheduled_at
      ? { prayerVersionId: p.scheduled_version_id, scheduledAt: p.scheduled_at.toISOString() }
      : null,
  textApproved: Boolean(current?.approved_at),
})

/** Content hash for the immutable text payload. */
export const TEXT_HASH = (input: { title: string; introduction: string | null; body: string }) =>
  hashContent(`${input.title}\n${input.introduction ?? ''}\n${input.body}`)

/** GET_CURRENT_VERSION_NUMBER: fetch a scoped version row by id. */
export const GET_VERSION = async ({
  churchIds,
  prayerId,
  versionId,
}: {
  churchIds: Set<string>
  prayerId: string
  versionId: string
}): Promise<{
  prayer: {
    id: string
    version: number
    current_version_id: string | null
    published_version_id: string | null
  }
  version: VersionRow
} | null> => {
  const ids = toIds(churchIds)
  if (ids.length === 0) return null
  const prayer = await db.prayer.findFirst({
    where: { id: prayerId, church_id: { in: ids } },
    select: {
      id: true,
      version: true,
      current_version_id: true,
      published_version_id: true,
    },
  })
  if (!prayer) return null
  const version = await db.prayerVersion.findFirst({
    where: { id: versionId, prayer_id: prayerId },
    select: {
      id: true,
      version_number: true,
      pastor_id: true,
      title: true,
      introduction: true,
      body: true,
      language_code: true,
      text_hash: true,
      approved_by: true,
      approved_by_user: { select: { name: true } },
      approved_at: true,
      selected_audio_id: true,
      created_at: true,
    },
  })
  if (!version) return null
  return { prayer, version }
}

export const GET_PRAYER = async ({
  churchIds,
  prayerId,
}: {
  churchIds: Set<string>
  prayerId: string
}): Promise<PrayerOutput | null> => {
  const ids = toIds(churchIds)
  if (ids.length === 0) return null
  const p = await db.prayer.findFirst({
    where: { id: prayerId, church_id: { in: ids } },
    select: {
      id: true,
      church_id: true,
      version: true,
      created_at: true,
      featured_asset_id: true,
      current_version_id: true,
      published_version_id: true,
      scheduled_version_id: true,
      scheduled_at: true,
      published_at: true,
    },
  })
  if (!p) return null
  let current: VersionRow | null = null
  if (p.current_version_id) {
    current = await db.prayerVersion.findFirst({
      where: { id: p.current_version_id },
      select: {
        id: true,
        version_number: true,
        pastor_id: true,
        title: true,
        introduction: true,
        body: true,
        language_code: true,
        text_hash: true,
        approved_by: true,
        approved_by_user: { select: { name: true } },
        approved_at: true,
        selected_audio_id: true,
        created_at: true,
        audio: LATEST_AUDIO,
      },
    })
  }
  return mapPrayer(p, current)
}

/** Own-row check for a pastor: the prayer was written by this user in scope. */
export const PRAYER_OWNED_BY = async ({
  prayerId,
  userId,
  churchIds,
}: {
  prayerId: string
  userId: string
  churchIds: Set<string>
}): Promise<boolean> => {
  const ids = toIds(churchIds)
  if (ids.length === 0) return false
  const row = await db.prayer.findFirst({
    where: { id: prayerId, created_by: userId, church_id: { in: ids } },
    select: { id: true },
  })
  return Boolean(row)
}

/** Delete a prayer: optional unpublish first, then children, then the row. */
export const DELETE_PRAYER = async ({
  prayerId,
  churchId,
  actorId,
  unpublish,
  requestId,
}: {
  prayerId: string
  churchId: string
  actorId: string
  unpublish: boolean
  requestId: string
}) =>
  db.$transaction(async (tx) => {
    if (unpublish) {
      await tx.prayer.update({
        where: { id: prayerId },
        data: {
          published_version_id: null,
          published_at: null,
          scheduled_version_id: null,
          scheduled_at: null,
        },
      })
    }
    const versions = await tx.prayerVersion.findMany({
      where: { prayer_id: prayerId },
      select: { id: true },
    })
    const versionIds = versions.map((version) => version.id)
    await tx.prayerVersion.updateMany({
      where: { prayer_id: prayerId },
      data: { selected_audio_id: null },
    })
    if (versionIds.length) {
      await tx.prayerAudio.deleteMany({ where: { prayer_version_id: { in: versionIds } } })
    }
    await tx.prayerVersion.deleteMany({ where: { prayer_id: prayerId } })
    await tx.prayer.delete({ where: { id: prayerId } })
    await tx.auditLog.create({
      data: auditPayload({
        actorId,
        churchId,
        action: unpublish ? 'prayer.unpublish_delete' : 'prayer.delete',
        resourceType: 'prayer',
        resourceId: prayerId,
        outcome: 'success',
        requestId,
      }),
    })
  })

export const LIST_PRAYERS = async ({
  churchIds,
  query,
  createdBy,
}: {
  churchIds: Set<string>
  query: PrayerListQuery
  createdBy?: string
}): Promise<{ result: PrayerOutput[]; total: number }> => {
  const ids = toIds(churchIds)
  if (ids.length === 0) return { result: [], total: 0 }
  let idFilter: string[] | undefined
  if (query.search) {
    const matched = await db.prayerVersion.findMany({
      where: {
        prayer: { church_id: { in: ids } },
        title: { contains: query.search, mode: 'insensitive' },
      },
      select: { prayer_id: true },
    })
    idFilter = Array.from(new Set(matched.map((m) => m.prayer_id)))
    if (idFilter.length === 0) return { result: [], total: 0 }
  }
  const now = new Date()
  const where: Prisma.PrayerWhereInput = {
    church_id: { in: ids },
    ...(createdBy ? { created_by: createdBy } : {}),
    ...(idFilter ? { id: { in: idFilter } } : {}),
    ...(query.status === 'archive'
      ? { published_at: { not: null, lte: now } }
      : query.status === 'current'
        ? { OR: [{ published_at: null }, { published_at: { gt: now } }] }
        : {}),
  }
  const orderByMap: Record<string, Prisma.PrayerOrderByWithRelationInput[]> = {
    created_at: [{ created_at: query.order_direction }, { id: 'asc' }],
    published_at: [{ published_at: query.order_direction }, { id: 'asc' }],
  }
  const [total, rows] = await db.$transaction([
    db.prayer.count({ where }),
    db.prayer.findMany({
      where,
      take: query.limit,
      skip: (query.page - 1) * query.limit,
      orderBy: orderByMap[query.order_by],
      select: {
        id: true,
        church_id: true,
        version: true,
        created_at: true,
        featured_asset_id: true,
        current_version_id: true,
        published_version_id: true,
        scheduled_version_id: true,
        scheduled_at: true,
        published_at: true,
      },
    }),
  ])
  const currentIds = rows.map((r) => r.current_version_id).filter((x): x is string => Boolean(x))
  const versions = currentIds.length
    ? await db.prayerVersion.findMany({ where: { id: { in: currentIds } } })
    : []
  const versionById = new Map(versions.map((v) => [v.id, v]))
  const result = rows.map((r) =>
    mapPrayer(
      r,
      r.current_version_id ? ((versionById.get(r.current_version_id) as VersionRow) ?? null) : null,
    ),
  )
  return { result, total }
}

/** Base create (used inside the create transaction). */
export const CREATE_PRAYER = (
  data: Prisma.PrayerUncheckedCreateInput,
  tx: Prisma.TransactionClient = db,
) => tx.prayer.create({ data })

/** Base version create (used inside transactions). */
export const CREATE_PRAYER_VERSION = (
  data: Prisma.PrayerVersionUncheckedCreateInput,
  tx: Prisma.TransactionClient = db,
) => tx.prayerVersion.create({ data })

export const GET_PRAYER_VERSION_COUNT = async (
  prayerId: string,
  tx: Prisma.TransactionClient = db,
): Promise<number> => tx.prayerVersion.count({ where: { prayer_id: prayerId } })

/** Atomically create the Prayer + initial immutable version + set pointer. */
export const CREATE_PRAYER_WITH_VERSION = async ({
  churchId,
  data,
  actorId,
  requestId,
}: {
  churchId: string
  data: {
    pastorId: string
    title: string
    introduction: string | null
    body: string
    languageCode: string
    featuredAssetId?: string | null
  }
  actorId: string
  requestId: string
}): Promise<PrayerOutput> => {
  const textHash = TEXT_HASH(data)
  return db.$transaction(async (tx) => {
    const slug = await uniquePrayerSlug(data.title, tx)
    const prayer = await tx.prayer.create({
      data: {
        slug,
        church_id: churchId,
        created_by: actorId,
        featured_asset_id: data.featuredAssetId ?? null,
      },
    })
    const version = await tx.prayerVersion.create({
      data: {
        prayer_id: prayer.id,
        version_number: 1,
        pastor_id: data.pastorId,
        title: data.title,
        introduction: data.introduction,
        body: data.body,
        language_code: data.languageCode,
        text_hash: textHash,
      },
    })
    const updated = await tx.prayer.update({
      where: { id: prayer.id },
      data: { current_version_id: version.id, version: 1, updated_at: new Date() },
    })
    await tx.auditLog.create({
      data: auditPayload({
        actorId,
        churchId,
        action: 'prayer.create',
        resourceType: 'prayer',
        resourceId: prayer.id,
        outcome: 'success',
        requestId,
      }),
    })
    return mapPrayer(updated, version)
  })
}

/** PATCH: create a NEW immutable snapshot and repoint current, never editing an approved one. */
export const CREATE_VERSION_SNAPSHOT = async ({
  churchIds,
  prayerId,
  expectedVersion,
  data,
  actorId,
  requestId,
}: {
  churchIds: Set<string>
  prayerId: string
  expectedVersion: number
  data: {
    pastorId: string
    title: string
    introduction: string | null
    body: string
    languageCode: string
    featuredAssetId?: string | null
  }
  actorId: string
  requestId: string
}): Promise<PrayerOutput> => {
  const churchId = toIds(churchIds)[0]
  if (!churchId) throw notFound()
  const textHash = TEXT_HASH(data)
  return db.$transaction(async (tx) => {
    const bumped = await tx.prayer.updateMany({
      where: { id: prayerId, church_id: churchId, version: expectedVersion },
      data: { version: { increment: 1 }, updated_at: new Date() },
    })
    if (bumped.count === 0) throw stale()
    const nextNumber =
      (
        await tx.prayerVersion.aggregate({
          where: { prayer_id: prayerId },
          _max: { version_number: true },
        })
      )._max.version_number ?? 0
    const version = await tx.prayerVersion.create({
      data: {
        prayer_id: prayerId,
        version_number: nextNumber + 1,
        pastor_id: data.pastorId,
        title: data.title,
        introduction: data.introduction,
        body: data.body,
        language_code: data.languageCode,
        text_hash: textHash,
      },
    })
    const updated = await tx.prayer.update({
      where: { id: prayerId },
      data: { current_version_id: version.id, featured_asset_id: data.featuredAssetId ?? null },
      select: {
        id: true,
        church_id: true,
        version: true,
        created_at: true,
        featured_asset_id: true,
        current_version_id: true,
        published_version_id: true,
        scheduled_version_id: true,
        scheduled_at: true,
        published_at: true,
      },
    })
    await tx.auditLog.create({
      data: auditPayload({
        actorId,
        churchId,
        action: 'prayer.version.create',
        resourceType: 'prayer',
        resourceId: prayerId,
        outcome: 'success',
        requestId,
      }),
    })
    return mapPrayer(updated, version)
  })
}

/** approve-text: mark the current snapshot approved. */
export const APPROVE_TEXT = async ({
  churchIds,
  prayerId,
  expectedVersion,
  prayerVersionId,
  actorId,
  requestId,
}: {
  churchIds: Set<string>
  prayerId: string
  expectedVersion: number
  prayerVersionId: string
  actorId: string
  requestId: string
}): Promise<PrayerVersionOutput> => {
  const churchId = toIds(churchIds)[0]
  if (!churchId) throw notFound()
  return db.$transaction(async (tx) => {
    const bumped = await tx.prayer.updateMany({
      where: { id: prayerId, church_id: churchId, version: expectedVersion },
      data: { version: { increment: 1 }, updated_at: new Date() },
    })
    if (bumped.count === 0) throw stale()
    const now = new Date()
    const updated = await tx.prayerVersion
      .update({
        where: { id: prayerVersionId, prayer_id: prayerId },
        data: { approved_by: actorId, approved_at: now },
        select: {
          id: true,
          version_number: true,
          pastor_id: true,
          title: true,
          introduction: true,
          body: true,
          language_code: true,
          text_hash: true,
          approved_by: true,
          approved_by_user: { select: { name: true } },
          approved_at: true,
          selected_audio_id: true,
          created_at: true,
        },
      })
      .catch((e) => {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') throw stale()
        throw e
      })
    await tx.auditLog.create({
      data: auditPayload({
        actorId,
        churchId,
        action: 'prayer.text.approve',
        resourceType: 'prayer',
        resourceId: prayerId,
        outcome: 'success',
        requestId,
      }),
    })
    return mapSafeVersion(updated)
  })
}

/** schedule: set scheduled pointer + time (both-or-null) after bumping version. */
export const SCHEDULE_PRAYER = async ({
  churchIds,
  prayerId,
  expectedVersion,
  prayerVersionId,
  scheduledAt,
  actorId,
  requestId,
}: {
  churchIds: Set<string>
  prayerId: string
  expectedVersion: number
  prayerVersionId: string
  scheduledAt: Date | null
  actorId: string
  requestId: string
}): Promise<PrayerOutput> => {
  const churchId = toIds(churchIds)[0]
  if (!churchId) throw notFound()
  return db.$transaction(async (tx) => {
    const bumped = await tx.prayer.updateMany({
      where: { id: prayerId, church_id: churchId, version: expectedVersion },
      data: { version: { increment: 1 }, updated_at: new Date() },
    })
    if (bumped.count === 0) throw stale()
    const updated = await tx.prayer.update({
      where: { id: prayerId },
      data: {
        scheduled_version_id: scheduledAt ? prayerVersionId : null,
        scheduled_at: scheduledAt,
      },
      ...prayerSelect,
    })
    await tx.auditLog.create({
      data: auditPayload({
        actorId,
        churchId,
        action: 'prayer.schedule',
        resourceType: 'prayer',
        resourceId: prayerId,
        outcome: 'success',
        requestId,
      }),
    })
    const current = updated.current_version_id
      ? await tx.prayerVersion.findFirst({
          where: { id: updated.current_version_id },
          select: versionFields,
        })
      : null
    return mapPrayer(updated, current)
  })
}

const versionFields = {
  audio: LATEST_AUDIO,
  id: true,
  version_number: true,
  pastor_id: true,
  title: true,
  introduction: true,
  body: true,
  language_code: true,
  text_hash: true,
  approved_by: true,
  approved_by_user: { select: { name: true } },
  approved_at: true,
  selected_audio_id: true,
  created_at: true,
} as const

const prayerSelect = {
  select: {
    id: true,
    church_id: true,
    version: true,
    created_at: true,
    featured_asset_id: true,
    current_version_id: true,
    published_version_id: true,
    scheduled_version_id: true,
    scheduled_at: true,
    published_at: true,
  },
}

/** publish: set published pointer + now, clear schedule, enqueue prayer.publish, one tx. */
export const PUBLISH_PRAYER = async ({
  churchIds,
  prayerId,
  expectedVersion,
  prayerVersionId,
  actorId,
  requestId,
}: {
  churchIds: Set<string>
  prayerId: string
  expectedVersion: number
  prayerVersionId: string
  actorId: string
  requestId: string
}): Promise<PrayerOutput> => {
  const churchId = toIds(churchIds)[0]
  if (!churchId) throw notFound()
  const now = new Date()
  return db.$transaction(async (tx) => {
    const bumped = await tx.prayer.updateMany({
      where: { id: prayerId, church_id: churchId, version: expectedVersion },
      data: { version: { increment: 1 }, updated_at: new Date() },
    })
    if (bumped.count === 0) throw stale()
    const updated = await tx.prayer.update({
      where: { id: prayerId },
      data: {
        published_version_id: prayerVersionId,
        published_at: now,
        scheduled_version_id: null,
        scheduled_at: null,
      },
      ...prayerSelect,
    })
    await tx.outboxJob.create({
      data: {
        kind: 'prayer.publish',
        dedupe_key: `prayer.publish:${prayerId}:${prayerVersionId}`,
        resource_id: prayerId,
        payload: { prayerVersionId, churchId },
        available_at: now,
      },
    })
    await tx.auditLog.create({
      data: auditPayload({
        actorId,
        churchId,
        action: 'prayer.publish',
        resourceType: 'prayer',
        resourceId: prayerId,
        outcome: 'success',
        requestId,
      }),
    })
    const current = updated.current_version_id
      ? await tx.prayerVersion.findFirst({
          where: { id: updated.current_version_id },
          select: versionFields,
        })
      : null
    return mapPrayer(updated, current)
  })
}

export const GET_PRAYER_FOR_PUBLISH_JOB = async ({ prayerId }: { prayerId: string }) =>
  db.prayer.findUnique({
    where: { id: prayerId },
    select: {
      id: true,
      church_id: true,
      version: true,
      published_version_id: true,
      published_at: true,
      scheduled_version_id: true,
      scheduled_at: true,
      church: { select: { id: true, status: true } },
    },
  })

export const GET_VERSION_APPROVAL = async ({ prayerVersionId }: { prayerVersionId: string }) =>
  db.prayerVersion.findUnique({
    where: { id: prayerVersionId },
    select: { id: true, approved_at: true },
  })

export const PUBLISH_PRAYER_BY_JOB = async ({
  prayerId,
  prayerVersionId,
  churchId,
  expectedVersion,
  requestId,
}: {
  prayerId: string
  prayerVersionId: string
  churchId: string
  expectedVersion: number
  requestId: string
}): Promise<{ count: number }> =>
  db.$transaction(async (tx) => {
    const now = new Date()
    const bumped = await tx.prayer.updateMany({
      where: { id: prayerId, church_id: churchId, version: expectedVersion },
      data: {
        version: { increment: 1 },
        published_version_id: prayerVersionId,
        published_at: now,
        scheduled_version_id: null,
        scheduled_at: null,
        updated_at: now,
      },
    })
    if (bumped.count === 0) return { count: 0 }
    await tx.auditLog.create({
      data: auditPayload({
        actorId: null,
        churchId,
        action: 'prayer.publish.job',
        resourceType: 'prayer',
        resourceId: prayerId,
        outcome: 'success',
        requestId,
      }),
    })
    return { count: 1 }
  })

export const SCAN_DUE_SCHEDULED_PRAYERS = async ({
  now = new Date(),
  limit = 20,
}: { now?: Date; limit?: number } = {}): Promise<
  { id: string; church_id: string; scheduled_version_id: string; scheduled_at: Date }[]
> => {
  const rows = await db.prayer.findMany({
    where: {
      scheduled_at: { lte: now },
      scheduled_version_id: { not: null },
    },
    take: limit,
    orderBy: { scheduled_at: 'asc' },
    select: {
      id: true,
      church_id: true,
      scheduled_version_id: true,
      published_version_id: true,
      scheduled_at: true,
    },
  })
  return rows
    .filter((r) => r.published_version_id !== r.scheduled_version_id)
    .map(({ published_version_id: _, ...rest }) => rest) as {
    id: string
    church_id: string
    scheduled_version_id: string
    scheduled_at: Date
  }[]
}

export const ENQUEUE_DUE_PRAYER_PUBLISH = async ({
  prayerId,
  prayerVersionId,
  churchId,
  availableAt,
}: {
  prayerId: string
  prayerVersionId: string
  churchId: string
  availableAt: Date
}) => {
  const dedupeKey = `prayer.publish:${prayerId}:${prayerVersionId}`
  await db.outboxJob.upsert({
    where: { dedupe_key: dedupeKey },
    create: {
      kind: 'prayer.publish',
      dedupe_key: dedupeKey,
      resource_id: prayerId,
      payload: { prayerVersionId, churchId },
      available_at: availableAt,
    },
    update: {},
  })
  // A previous job for this prayer+version may already be terminal (it failed, then
  // staff fixed the cause and re-scheduled). Reviving it is required, otherwise the
  // schedule silently never fires. The publish job skips a version that already is
  // the published one, so a revived SUCCEEDED row cannot double-publish.
  await db.outboxJob.updateMany({
    where: { dedupe_key: dedupeKey, state: { in: ['SUCCEEDED', 'FAILED'] } },
    data: {
      state: 'PENDING',
      attempts: 0,
      available_at: availableAt,
      last_error_code: null,
      lease_until: null,
    },
  })
}
