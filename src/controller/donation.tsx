import { STRIPE, isStripeEnabled, type StripeCheckoutSession } from '@/providers/stripe'
import { withExternalIdempotency } from '@/utils/idempotency'
import { validate } from '@/utils/validate'
import { GeneralError } from '@/utils/general-error'
import {
  GET_DONATIONS,
  GET_DONATIONS_ALL_CHURCHES,
  GET_DONATION_SUBSCRIPTIONS,
  GET_DONATION_SUMMARY,
  GET_DONATION_SUMMARY_BY_TYPE,
  GET_DONATION_SUMMARY_MONTHLY,
  ENSURE_CHURCH_DONATION_ELIGIBLE,
  GET_MY_ACTIVE_GIFT,
  GET_MY_ACTIVE_SUBSCRIPTION,
  GET_CHURCH_LABEL,
  GET_MY_PAID_DONATIONS,
  GET_MY_DONATION_ATTEMPT,
  GET_MY_LATEST_DONATION,
  GET_CHECKOUT_RECEIPT,
  CANCEL_OTHER_CHURCH_SUBSCRIPTIONS,
  GET_PLATFORM_CHURCH,
  GET_DONATION_BY_PAYMENT_ID,
} from '@/providers/donation'
import { RESOLVE_INVOICE_PAYMENT_ID } from '@/utils/stripe-payment-id'
import { UPSERT_DONATION_SUBSCRIPTION, UPSERT_DONATION_PAYMENT } from '@/providers/payment-sync'
import {
  type AdminDonationListQuery,
  type AdminDonationSummary,
  type DonationSubscriptionListQuery,
  type DonationSummary,
  type MonthlySummaryRow,
  DonationInputSchema,
  type DonationStatus,
  type DonationStatusQuery,
  type MyDonationContribution,
  type MyDonationOverview,
  assertNoRawCardData,
  PublicDonationInitiateSchema,
  type PublicDonationStatusQuery,
  type PublicDonationStatusView,
} from '@/models/donation'
import { PLATFORM_GIVE_PATH, PLATFORM_GIVE_THANKS_PATH } from '@/config/platform-church'
import { SITE_URL } from '@/config/site-brand'

/*
 * Donation controller (Tasks 29-30). Routes authenticate + resolve the primary
 * church scope; this controller owns the remaining check that the requested
 * church is inside the resolved grant (404 hides cross-church existence) and
 * delegates scoped reads to the provider. No donor PII ever passes through.
 */

const ensureChurchInScope = (churchId: string, churchIds: Set<string>) => {
  if (!churchIds.has(churchId)) {
    throw new GeneralError({
      code: 404,
      error: 'NOT_FOUND',
      error_code: 'RESOURCE_NOT_FOUND',
      details: 'Church not found.',
    })
  }
}

export const listDonations = async ({
  churchId,
  churchIds,
  query,
}: {
  churchId: string
  churchIds: Set<string>
  query: AdminDonationListQuery
}) => {
  ensureChurchInScope(churchId, churchIds)
  return GET_DONATIONS({ churchIds, query })
}

export const listDonationSubscriptions = async ({
  churchId,
  churchIds,
  query,
}: {
  churchId: string
  churchIds: Set<string>
  query: DonationSubscriptionListQuery
}) => {
  ensureChurchInScope(churchId, churchIds)
  return GET_DONATION_SUBSCRIPTIONS({ churchIds, query })
}

/**
 * All-church recurring list (central Recurring tab). The platform beneficiary's
 * node sits outside the GLOBAL scope walk (T-03), so the provider set is unioned
 * with it here. A `churchId` filter narrows to one church; a church outside the
 * grant answers the same 404 as the per-church route, while the platform id is
 * an allowed target.
 */
export const listAllDonationSubscriptions = async ({
  churchIds,
  query,
}: {
  churchIds: Set<string>
  query: DonationSubscriptionListQuery & { churchId?: string }
}) => {
  const platform = await GET_PLATFORM_CHURCH()
  if (!platform) throw donationsNotReady()
  const { churchId, ...rest } = query
  if (churchId) {
    if (churchId !== platform.id) ensureChurchInScope(churchId, churchIds)
    return GET_DONATION_SUBSCRIPTIONS({ churchIds: new Set([churchId]), query: rest })
  }
  const ids = new Set(churchIds)
  ids.add(platform.id)
  return GET_DONATION_SUBSCRIPTIONS({ churchIds: ids, query: rest })
}

export const getDonationSummary = async ({
  churchId,
  churchIds,
  month,
}: {
  churchId: string
  churchIds: Set<string>
  month: string
}): Promise<DonationSummary> => {
  ensureChurchInScope(churchId, churchIds)
  return GET_DONATION_SUMMARY({ churchIds, month })
}

/*
 * All-church ledger report (dashboard `/dashboard/donations`). The route enforces
 * `central` + `prayer_donation` read before calling in, so `churchIds` is already
 * every church under the GLOBAL root. The platform beneficiary sits outside that
 * tree by design (T-03), so the provider unions it explicitly instead of relying
 * on the walk. A `churchId` filter narrows to one church; any church outside the
 * grant answers the same 404 as the per-church routes (no existence leak), while
 * the platform row itself is an allowed target.
 */
export const listAllDonations = async ({
  churchIds,
  query,
}: {
  churchIds: Set<string>
  query: AdminDonationListQuery
}) => {
  const platform = await GET_PLATFORM_CHURCH()
  if (!platform) throw donationsNotReady()
  if (query.churchId) {
    if (query.churchId !== platform.id) ensureChurchInScope(query.churchId, churchIds)
    return GET_DONATIONS_ALL_CHURCHES({
      churchIds: new Set([query.churchId]),
      platformChurchId: platform.id,
      query,
    })
  }
  return GET_DONATIONS_ALL_CHURCHES({ churchIds, platformChurchId: platform.id, query })
}

export const getDonationSummaryByType = async ({
  churchIds,
  from,
  to,
  churchId,
}: {
  churchIds: Set<string>
  from?: Date
  to?: Date
  churchId?: string
}): Promise<AdminDonationSummary> => {
  const platform = await GET_PLATFORM_CHURCH()
  if (!platform) throw donationsNotReady()
  let ids = churchIds
  if (churchId) {
    if (churchId !== platform.id) ensureChurchInScope(churchId, churchIds)
    ids = new Set([churchId])
  }
  return GET_DONATION_SUMMARY_BY_TYPE({
    churchIds: ids,
    platformChurchId: platform.id,
    from,
    to,
  })
}

/** Monthly rows (one per month + currency) for the central Monthly Summary tab. */
export const getDonationSummaryMonthly = async ({
  churchIds,
  from,
  to,
  churchId,
}: {
  churchIds: Set<string>
  from?: Date
  to?: Date
  churchId?: string
}): Promise<MonthlySummaryRow[]> => {
  const platform = await GET_PLATFORM_CHURCH()
  if (!platform) throw donationsNotReady()
  let ids = churchIds
  if (churchId) {
    if (churchId !== platform.id) ensureChurchInScope(churchId, churchIds)
    ids = new Set([churchId])
  }
  return GET_DONATION_SUMMARY_MONTHLY({ churchIds: ids, from, to })
}

export const initiateDonation = async ({
  churchId,
  userId,
  input,
  idempotencyKey,
}: {
  churchId: string
  userId?: string
  input: unknown
  idempotencyKey?: string
}) => {
  assertNoRawCardData(input)
  const validated = validate(DonationInputSchema, input)
  const church = await ENSURE_CHURCH_DONATION_ELIGIBLE({ churchId })

  const createSession = async () => {
    let customerId: string | undefined
    if (userId && validated.frequency === 'monthly' && isStripeEnabled()) {
      try {
        const activeSub = await GET_MY_ACTIVE_SUBSCRIPTION({ userId })
        if (activeSub) {
          const sub = await STRIPE.retrieveSubscription(activeSub.providerSubscriptionId)
          if (sub.customer) customerId = sub.customer
        }
      } catch {
        // Fallback: create fresh customer in Stripe
      }
    }

    return STRIPE.createCheckoutSession({
      churchId,
      churchName: church.churchName,
      userId,
      amountMinor: validated.amountMinor,
      currency: validated.currency,
      frequency: validated.frequency,
      category: validated.category,
      customerId,
      successUrl:
        validated.successUrl ?? `https://app.prayer.com/churches/${churchId}/donations/success`,
      cancelUrl:
        validated.cancelUrl ?? `https://app.prayer.com/churches/${churchId}/donations/cancel`,
    })
  }

  let session: { sessionId: string; url: string }
  if (idempotencyKey && userId) {
    const idem = await withExternalIdempotency({
      actorKey: userId,
      key: idempotencyKey,
      operation: 'initiate_donation',
      requestBody: input,
      run: async () => {
        const res = await createSession()
        return JSON.stringify(res)
      },
    })
    const raw = idem.resource_id
    if (!raw) {
      throw new GeneralError({
        code: 500,
        error: 'INTERNAL_ERROR',
        error_code: 'IDEMPOTENCY_REPLAY_FAILED',
        details: 'Idempotency record has no session data.',
      })
    }
    try {
      const parsed = JSON.parse(raw)
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        typeof parsed.sessionId === 'string' &&
        typeof parsed.url === 'string'
      ) {
        session = parsed
      } else {
        throw new Error('Invalid session format')
      }
    } catch {
      throw new GeneralError({
        code: 500,
        error: 'INTERNAL_ERROR',
        error_code: 'IDEMPOTENCY_REPLAY_FAILED',
        details: 'Stored idempotency session payload is corrupt.',
      })
    }
  } else {
    session = await createSession()
  }
  return {
    sessionId: session.sessionId,
    url: session.url,
    churchId,
    amountMinor: validated.amountMinor,
    currency: validated.currency,
    frequency: validated.frequency,
  }
}

/**
 * Mobile "start over" (F11): close the caller's OPEN checkout session so the old hosted page can no
 * longer be paid, which is what makes minting a replacement session safe (no double charge).
 *
 *  - the session must carry the caller's `userId` in its metadata (anything else is 404, so a
 *    session id never reveals whose it is);
 *  - `completed` means the money already moved (or is moving): the app must read the status, NOT
 *    start a second payment. A race between our read and Stripe's expire resolves the same way.
 */
export const expireDonationAttempt = async ({
  userId,
  sessionId,
}: {
  userId: string
  sessionId: string
}): Promise<{ state: 'expired' | 'completed' }> => {
  const notFound = () =>
    new GeneralError({
      code: 404,
      error: 'NOT_FOUND',
      error_code: 'DONATION_ATTEMPT_NOT_FOUND',
      details: 'Donation attempt not found.',
    })

  const session = await STRIPE.retrieveCheckoutSession(sessionId).catch(() => null)
  if (!session || session.metadata?.userId !== userId) throw notFound()

  if (session.status === 'expired') return { state: 'expired' }
  if (session.status === 'complete' || session.paymentStatus === 'paid') {
    return { state: 'completed' }
  }

  try {
    await STRIPE.expireCheckoutSession(sessionId)
    return { state: 'expired' }
  } catch (error) {
    // Lost the race: the giver paid between our read and the expire call.
    const again = await STRIPE.retrieveCheckoutSession(sessionId).catch(() => null)
    if (again?.status === 'complete' || again?.paymentStatus === 'paid') {
      return { state: 'completed' }
    }
    if (again?.status === 'expired') return { state: 'expired' }
    throw error
  }
}

export const getMyActiveGift = async ({ userId }: { userId: string }) =>
  GET_MY_ACTIVE_GIFT({ userId })

/** A fresh checkout can only produce a row within this window; older rows are a different attempt. */
const DONATION_ATTEMPT_WINDOW_MS = 30 * 60 * 1000

/**
 * Short-lived cache of Stripe session reads, so a polling app (or two) cannot turn every poll into a
 * Stripe API call. Only UNPAID answers are cached: a paid session must be acted on immediately.
 * ponytail: per-instance memory (no shared store); move to Redis if instances multiply.
 */
const SESSION_CACHE_MS = 3_000
const sessionCache = new Map<string, { at: number; session: StripeCheckoutSession | null }>()

export const clearDonationSessionCache = () => sessionCache.clear()

const retrieveSessionThrottled = async (
  sessionId: string,
): Promise<StripeCheckoutSession | null> => {
  const now = Date.now()
  const hit = sessionCache.get(sessionId)
  if (hit && now - hit.at < SESSION_CACHE_MS) return hit.session
  const session = await STRIPE.retrieveCheckoutSession(sessionId).catch(() => null)
  sessionCache.forEach((entry, key) => {
    if (now - entry.at >= SESSION_CACHE_MS) sessionCache.delete(key)
  })
  if (session?.paymentStatus !== 'paid') sessionCache.set(sessionId, { at: now, session })
  return session
}

/**
 * W12 result-page outcome. Read from our own records, NEVER from the redirect
 * URL: `confirmed` requires a PAID donation row. Everything we cannot prove —
 * including a session Stripe has not reported yet — stays `pending`.
 */
export const getDonationStatus = async ({
  userId,
  query,
}: {
  userId: string
  query: DonationStatusQuery
}): Promise<DonationStatus> => {
  const church = await GET_CHURCH_LABEL({ churchId: query.churchId })
  if (!church) {
    throw new GeneralError({
      code: 404,
      error: 'NOT_FOUND',
      error_code: 'CHURCH_NOT_FOUND',
      details: 'Church not found.',
    })
  }

  const [attempt, receipt] = await Promise.all([
    GET_MY_DONATION_ATTEMPT({
      userId,
      churchId: church.id,
      amountMinor: query.amountMinor,
      currency: query.currency,
      frequency: query.frequency,
      since: new Date(Date.now() - DONATION_ATTEMPT_WINDOW_MS),
    }),
    GET_CHECKOUT_RECEIPT({ sessionId: query.sessionId }),
  ])

  // The ledger already proves the gift (webhook landed): answer from it, no Stripe call at all.
  // This is the common case, so the polling path stays database-only.
  const base = {
    churchId: church.id,
    churchSlug: church.slug,
    churchName: church.name,
    amountMinor: query.amountMinor,
    currency: query.currency.toUpperCase(),
    frequency: query.frequency,
    receiptSeen: receipt !== null,
  }
  if (attempt?.status === 'PAID' || attempt?.status === 'REFUNDED') {
    return { ...base, state: 'confirmed', paidAt: attempt.paidAt }
  }

  // A checkout session that is still live outranks the ledger: Stripe can report
  // `payment_intent.payment_failed` and then succeed on the SAME intent a minute
  // later (payer retry / late 3-D Secure). Reading the transient FAILED row as a
  // final answer parked paid givers on the "Failed" screen (observed live
  // 2026-11-10: failed event T, succeeded event T+78s, one ledger row).
  let stillSettling = false
  // A paid session is proof on its own; once Stripe names the payment, the ledger
  // is read by that id, so the age of the row cannot demote a settled gift.
  let sessionPaid = false
  let settledProviderPaymentId: string | null = null
  if (query.sessionId && isStripeEnabled()) {
    const session = await retrieveSessionThrottled(query.sessionId)
    // `paid` only: a completed session with an async payment method (bank debit)
    // reports payment_status `unpaid` while the money is still moving.
    const isPaid = session?.paymentStatus === 'paid'
    sessionPaid = isPaid
    stillSettling = Boolean(session) && !isPaid && session?.status !== 'expired'

    if (session && isPaid) {
      // One ledger key per payment. A monthly session carries no payment_intent
      // (Stripe sets it only in `payment` mode), so the invoice's settled payment
      // intent is the id `invoice.payment_succeeded` writes too; without it this
      // page wrote a second `cs_…` row for the same gift.
      const invoice =
        session.mode === 'subscription' && session.invoice
          ? await STRIPE.retrieveInvoice(session.invoice).catch(() => null)
          : null
      const providerPaymentId =
        session.payment_intent ?? RESOLVE_INVOICE_PAYMENT_ID(invoice, { invoiceIdFallback: false })
      settledProviderPaymentId = providerPaymentId ?? null

      // Ledger first. Metadata is bookkeeping for the parish's Stripe view, so a
      // failure there must never cost the giver their receipt.
      try {
        if (session.mode === 'subscription' && session.subscription) {
          await UPSERT_DONATION_SUBSCRIPTION({
            churchId: church.id,
            userId,
            providerSubscriptionId: session.subscription,
            amountMinor: query.amountMinor,
            currency: query.currency,
            providerStatus: 'active',
            eventCreated: Math.floor(Date.now() / 1000),
          })
          if (providerPaymentId) {
            await UPSERT_DONATION_PAYMENT({
              churchId: church.id,
              userId,
              providerPaymentId,
              amountMinor: query.amountMinor,
              currency: query.currency,
              status: 'PAID',
              paidAt: new Date(),
              providerSubscriptionId: session.subscription,
            })
          }
          await CANCEL_OTHER_CHURCH_SUBSCRIPTIONS({
            userId,
            churchId: church.id,
            currentSubscriptionId: session.subscription,
          })
        } else if (providerPaymentId) {
          await UPSERT_DONATION_PAYMENT({
            churchId: church.id,
            userId,
            providerPaymentId,
            amountMinor: query.amountMinor,
            currency: query.currency,
            status: 'PAID',
            paidAt: new Date(),
          })
        }
      } catch {
        // Best-effort immediate sync; the webhook worker is the eventual backup.
      }

      try {
        const metadataToSync: Record<string, string> = {
          churchId: church.id,
          userId,
        }
        if (session.metadata?.category) metadataToSync.category = session.metadata.category
        if (providerPaymentId) {
          await STRIPE.updatePaymentIntentMetadata(providerPaymentId, metadataToSync)
        }
        if (session.mode === 'subscription' && session.subscription) {
          const sub = await STRIPE.retrieveSubscription(session.subscription).catch(() => null)
          if (sub?.customer) {
            await STRIPE.cancelOtherChurchSubscriptions({
              customerId: sub.customer,
              churchId: church.id,
              currentSubscriptionId: session.subscription,
            })
          }
        }
      } catch {
        // Provider-side metadata and duplicate-subscription cleanup are optional.
      }
    }
  }

  /*
   * Stripe says the money moved. The windowed attempt read above only exists to
   * bind an *unordered* attempt to a row; once the session names the payment, the
   * ledger is read by that id, with no age limit. Before this, refreshing a
   * confirmed receipt past the 30-minute window re-ran the windowed read, found
   * nothing, and dropped the giver back to "Your gift is being confirmed" even
   * though their PAID row was sitting in the ledger.
   */
  if (sessionPaid) {
    const ledgerRow = settledProviderPaymentId
      ? await GET_DONATION_BY_PAYMENT_ID({ providerPaymentId: settledProviderPaymentId })
      : null
    // Another giver's session id must not turn into their receipt details: only a
    // row that belongs to this user is echoed back.
    const settled = ledgerRow?.user_id === userId ? ledgerRow : null
    return {
      ...base,
      state: 'confirmed',
      amountMinor: settled ? Number(settled.amount_minor) : base.amountMinor,
      currency: settled ? settled.currency.toUpperCase() : base.currency,
      paidAt: settled?.paid_at ?? null,
    }
  }

  // Re-read attempt if it was just upserted above
  const finalAttempt =
    attempt ??
    (await GET_MY_DONATION_ATTEMPT({
      userId,
      churchId: church.id,
      amountMinor: query.amountMinor,
      currency: query.currency,
      frequency: query.frequency,
      since: new Date(Date.now() - DONATION_ATTEMPT_WINDOW_MS),
    }))

  if (finalAttempt?.status === 'PAID' || finalAttempt?.status === 'REFUNDED') {
    return { ...base, state: 'confirmed', paidAt: finalAttempt.paidAt }
  }
  // A live session outranks a FAILED row: that row can still flip to PAID for the
  // same payment intent, so it is not an answer yet.
  if (stillSettling) {
    return { ...base, state: 'pending', paidAt: null }
  }
  if (finalAttempt?.status === 'FAILED') {
    return { ...base, state: 'failed', paidAt: null }
  }
  return { ...base, state: 'pending', paidAt: null }
}

/**
 * Same wall-clock day next month (UTC), clamped to the shorter month. Used only
 * as a next-charge estimate for an active pledge: the provider owns the real
 * billing date, which we do not store yet.
 */
const nextMonthlyCharge = (from: Date) => {
  const monthStart = new Date(
    Date.UTC(
      from.getUTCFullYear(),
      from.getUTCMonth() + 1,
      1,
      from.getUTCHours(),
      from.getUTCMinutes(),
    ),
  )
  const daysInMonth = new Date(
    Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0),
  ).getUTCDate()
  monthStart.setUTCDate(Math.min(from.getUTCDate(), daysInMonth))
  return monthStart
}

/** W11 right column: the signed-in giver's own stewardship for the current year, per currency. */
export const getMyDonationOverview = async ({
  userId,
}: {
  userId: string
}): Promise<MyDonationOverview> => {
  const year = new Date().getUTCFullYear()
  const [activeGift, latestTransaction, rows] = await Promise.all([
    GET_MY_ACTIVE_GIFT({ userId }),
    GET_MY_LATEST_DONATION({ userId }),
    GET_MY_PAID_DONATIONS({
      userId,
      from: new Date(Date.UTC(year, 0, 1)),
      to: new Date(Date.UTC(year + 1, 0, 1)),
    }),
  ])

  const byCurrency = new Map<string, MyDonationContribution>()
  for (const row of rows) {
    const entry = byCurrency.get(row.currency) ?? {
      currency: row.currency,
      totalMinor: 0,
      count: 0,
      months: [],
    }
    entry.totalMinor += row.amountMinor
    entry.count += 1
    const month = row.paidAt?.getUTCMonth()
    if (month !== undefined && !entry.months.includes(month)) entry.months.push(month)
    byCurrency.set(row.currency, entry)
  }
  const contributions = Array.from(byCurrency.values()).sort(
    (a, b) => b.count - a.count || a.currency.localeCompare(b.currency),
  )

  // Rows arrive newest first, so the first match is the latest gift to that parish.
  const lastPaidAt =
    activeGift === null
      ? null
      : (rows.find((row) => row.churchId === activeGift.churchId)?.paidAt ?? null)

  return {
    year,
    activeGift,
    latestTransaction,
    contributions,
    lastPaidAt,
    nextGiftAt: lastPaidAt ? nextMonthlyCharge(lastPaidAt) : null,
  }
}

/**
 * W11 "Pause or Modify Monthly Pledge": hands the giver to Stripe's own billing
 * portal, where the subscription is actually paused or changed. We never mutate
 * a subscription here, and a giver with no active pledge has nothing to manage.
 */
export const openBillingPortal = async ({
  userId,
  returnUrl,
}: {
  userId: string
  returnUrl: string
}): Promise<{ url: string }> => {
  const subscription = await GET_MY_ACTIVE_SUBSCRIPTION({ userId })
  if (!subscription) {
    throw new GeneralError({
      code: 404,
      error: 'NOT_FOUND',
      error_code: 'NO_ACTIVE_SUBSCRIPTION',
      details: 'There is no active monthly pledge to manage.',
    })
  }

  const provider = await STRIPE.retrieveSubscription(subscription.providerSubscriptionId)
  if (!provider.customer) {
    throw new GeneralError({
      code: 502,
      error: 'PAYMENT_ERROR',
      error_code: 'STRIPE_CUSTOMER_MISSING',
      details: 'The provider subscription has no customer to open a portal for.',
    })
  }

  return STRIPE.createBillingPortalSession({ customerId: provider.customer, returnUrl })
}

/*
 * Public (unauthenticated) giving — PD-API-02 / PD-API-05.
 *
 * A guest gift is always addressed to Prayer 365 itself. The beneficiary is
 * resolved server-side from the seeded platform row (D-15), the amount ladder and
 * the return URLs come from server config (D-12), and no idempotency record is
 * created because a guest has no actor to key one on (D-13).
 */

const donationsNotReady = () =>
  new GeneralError({
    code: 503,
    error: 'SERVICE_UNAVAILABLE',
    error_code: 'DONATIONS_NOT_READY',
    details: 'Donations are not ready yet. Please try again later.',
  })

export const initiatePublicDonation = async ({ input }: { input: unknown }) => {
  const validated = validate(PublicDonationInitiateSchema, input)
  const platform = await GET_PLATFORM_CHURCH()
  if (!platform) throw donationsNotReady()

  return initiateDonation({
    churchId: platform.id,
    // No giver: this is what bypasses `withExternalIdempotency` and leaves
    // `donations.user_id` NULL (Stripe owns the receipt, D-03).
    userId: undefined,
    input: {
      amountMinor: validated.amountMinor,
      currency: 'eur',
      frequency: 'one_time',
      // Built here, never accepted from the browser: an unauthenticated endpoint
      // taking free-form URLs is an open-redirect and a spoofed-return hole.
      // An app gift never shows a web page: the app plays the film and the receipt itself.
      ...(validated.source === 'app'
        ? {
            successUrl: `${SITE_URL}/app-return/give?session_id={CHECKOUT_SESSION_ID}&amountMinor=${validated.amountMinor}`,
            cancelUrl: `${SITE_URL}/app-return/give`,
          }
        : {
            successUrl: `${SITE_URL}${PLATFORM_GIVE_THANKS_PATH}?session_id={CHECKOUT_SESSION_ID}`,
            cancelUrl: `${SITE_URL}${PLATFORM_GIVE_PATH}?canceled=1`,
          }),
    },
  })
}

/**
 * Outcome read for one guest checkout (PD-API-02).
 *
 * The same rules as `getDonationStatus` apply — a live session outranks a FAILED
 * ledger row, and only `paymentStatus === 'paid'` counts as paid — because a paid
 * giver must never land on a failure screen. The one addition is D-14: a session
 * that is not the platform's own answers 404, so an anonymous caller cannot probe
 * another giver's outcome by session id.
 */
export const getPublicDonationStatus = async ({
  query,
}: {
  query: PublicDonationStatusQuery
}): Promise<PublicDonationStatusView> => {
  const platform = await GET_PLATFORM_CHURCH()
  if (!platform) throw donationsNotReady()

  const notFound = () =>
    new GeneralError({
      code: 404,
      error: 'NOT_FOUND',
      error_code: 'RESOURCE_NOT_FOUND',
      details: 'Checkout session not found.',
    })

  // A disabled integration is not a missing session: answering 404 would tell
  // the giver their checkout does not exist, so the page cannot tell the two
  // apart. 503 is the only honest answer here.
  if (!isStripeEnabled()) throw donationsNotReady()

  const session = await STRIPE.retrieveCheckoutSession(query.sessionId).catch(() => null)

  if (!session || session.metadata?.churchId !== platform.id || session.mode !== 'payment') {
    throw notFound()
  }

  const isPaid = session.paymentStatus === 'paid'
  // `one_time` only, so the session is always `payment` mode and the money
  // movement is its payment intent (never an invoice).
  const providerPaymentId = session.payment_intent ?? null
  const ledger = providerPaymentId ? await GET_DONATION_BY_PAYMENT_ID({ providerPaymentId }) : null

  // A refund outranks the session: Stripe keeps `paymentStatus = 'paid'` after a
  // refund, so the ledger row is the only place the reversal is visible.
  const refunded = ledger?.status === 'REFUNDED'
  const confirmed = !refunded && (isPaid || ledger?.status === 'PAID')
  // A live session outranks a FAILED row: the same intent can still settle
  // (payer retry / late 3-D Secure).
  const stillSettling = !isPaid && session.status !== 'expired'
  const state: PublicDonationStatusView['state'] = refunded
    ? 'refunded'
    : confirmed
      ? 'confirmed'
      : stillSettling
        ? 'pending'
        : 'failed'

  // The ledger row is written by the webhook, which can land after the giver does.
  // The session already holds what Stripe charged, and the page stops polling once
  // confirmed, so waiting for the row would leave the amount blank for good.
  const amountMinor = ledger ? Number(ledger.amount_minor) : (session.amountTotal ?? null)
  const currency = ledger?.currency ?? session.currency ?? null

  return {
    state,
    amountMinor,
    currency: currency?.toUpperCase() ?? null,
    // Only what the provider recorded: a timestamp minted here would dress a
    // receipt-less confirmation up as a receipt.
    paidAt: confirmed || refunded ? (ledger?.paid_at ?? null) : null,
  }
}
