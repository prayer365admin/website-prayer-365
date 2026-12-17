import crypto from 'node:crypto'
import { GeneralError } from '@/utils/general-error'
import { logger } from '@/utils/logger'
import { CLAIM_PENDING_JOBS, GET_JOB, MARK_JOB_STATE } from '@/providers/outbox-job'
import {
  GET_PAYMENT_SYNC_CONTEXT,
  GET_DONATION_SUBSCRIPTION_OWNER,
  UPSERT_DONATION_SUBSCRIPTION,
  UPSERT_DONATION_PAYMENT,
  APPLY_DONATION_REFUND,
  FINALIZE_PAYMENT_SYNC_JOB,
} from '@/providers/payment-sync'
import { RESOLVE_INVOICE_PAYMENT_ID } from '@/utils/stripe-payment-id'
import { STRIPE, isStripeEnabled } from '@/providers/stripe'
import { CANCEL_OTHER_CHURCH_SUBSCRIPTIONS } from '@/providers/donation'
import { notifyDonationThanks } from '@/controller/donation-thanks'
import { withDbRetry } from '@/utils/db-resilience'

const MAX_ATTEMPTS = 3
const REFUND_MAX_ATTEMPTS = 10
const backoff = (attempts: number) => new Date(Date.now() + 30_000 * 2 ** attempts)
export type JobOutcome = 'succeeded' | 'failed' | 'requeued' | 'skipped'
export type JobSummary = {
  claimed: number
  succeeded: number
  failed: number
  requeued: number
  skipped: number
}

const requeueOrFail = async (
  job: { id: string; attempts: number; resource_id: string | null },
  errorCode: string,
): Promise<JobOutcome> => {
  if (job.attempts >= MAX_ATTEMPTS) {
    await FINALIZE_PAYMENT_SYNC_JOB({
      jobId: job.id,
      receiptId: job.resource_id ?? undefined,
      state: 'FAILED',
      errorCode,
    })
    return 'failed'
  }
  await MARK_JOB_STATE({
    jobId: job.id,
    state: 'PENDING',
    errorCode,
    availableAt: backoff(job.attempts),
  })
  return 'requeued'
}

export const processPaymentSyncJob = async (
  jobId: string,
  _requestId: string,
): Promise<JobOutcome> => {
  /*
   * A dead connection here used to abort the job before its own try block, so the
   * consumer logged only CONSUMER_ERROR and the paid gift never reached the ledger
   * (prod, 2026-12-10). Both reads are read-only, so retrying them is safe —
   * `DB_RETRY_ATTEMPTS` on the worker sets the budget.
   */
  const job = await withDbRetry(GET_JOB)({ jobId })
  if (!job || job.state !== 'RUNNING') return 'skipped'
  if (!job.payload) return requeueOrFail(job, 'MISSING_PAYLOAD')

  const payload = job.payload as {
    eventId: string
    eventType: string
    objectId: string
    eventCreated?: number
    dataObject?: Record<string, unknown>
  }

  const { receipt } = await withDbRetry(GET_PAYMENT_SYNC_CONTEXT)({
    receiptId: job.resource_id ?? undefined,
  })

  if (receipt?.state === 'PROCESSED') {
    await FINALIZE_PAYMENT_SYNC_JOB({ jobId: job.id, state: 'SUCCEEDED' })
    return 'succeeded'
  }

  try {
    let obj = payload.dataObject
    if (!obj && isStripeEnabled()) {
      // Spread into a fresh literal: the adapter projects each Stripe object, and the
      // branches below read the provider's own field names off the record.
      if (payload.eventType.startsWith('payment_intent.')) {
        obj = { ...(await STRIPE.retrievePaymentIntent(payload.objectId)) }
      } else if (payload.eventType.startsWith('charge.')) {
        obj = { ...(await STRIPE.retrieveCharge(payload.objectId)) }
      } else if (payload.eventType.startsWith('customer.subscription.')) {
        obj = { ...(await STRIPE.retrieveSubscription(payload.objectId)) }
      } else if (payload.eventType.startsWith('checkout.session.')) {
        obj = { ...(await STRIPE.retrieveCheckoutSession(payload.objectId)) }
      } else if (payload.eventType.startsWith('invoice.')) {
        obj = { ...(await STRIPE.retrieveInvoice(payload.objectId)) }
      }
    }

    if (!obj) return requeueOrFail(job, 'MISSING_EVENT_OBJECT')

    // Helper to safely extract metadata across Stripe object shapes
    const metadata = (() => {
      if (!obj || typeof obj !== 'object') return null
      const o = obj as Record<string, unknown>
      if (o.metadata && typeof o.metadata === 'object' && Object.keys(o.metadata).length > 0) {
        return o.metadata as Record<string, unknown>
      }
      const parent =
        o.parent && typeof o.parent === 'object' ? (o.parent as Record<string, unknown>) : null
      const parentSub =
        parent?.subscription_details && typeof parent.subscription_details === 'object'
          ? (parent.subscription_details as Record<string, unknown>)
          : null
      if (
        parentSub?.metadata &&
        typeof parentSub.metadata === 'object' &&
        Object.keys(parentSub.metadata).length > 0
      ) {
        return parentSub.metadata as Record<string, unknown>
      }
      const subDetails =
        o.subscription_details && typeof o.subscription_details === 'object'
          ? (o.subscription_details as Record<string, unknown>)
          : null
      if (
        subDetails?.metadata &&
        typeof subDetails.metadata === 'object' &&
        Object.keys(subDetails.metadata).length > 0
      ) {
        return subDetails.metadata as Record<string, unknown>
      }
      const lines =
        o.lines && typeof o.lines === 'object' ? (o.lines as Record<string, unknown>) : null
      const firstLine =
        Array.isArray(lines?.data) && typeof lines.data[0] === 'object'
          ? (lines.data[0] as Record<string, unknown>)
          : null
      if (
        firstLine?.metadata &&
        typeof firstLine.metadata === 'object' &&
        Object.keys(firstLine.metadata).length > 0
      ) {
        return firstLine.metadata as Record<string, unknown>
      }
      return null
    })()

    let churchId = metadata && typeof metadata.churchId === 'string' ? metadata.churchId : ''
    let payerUserId = metadata && typeof metadata.userId === 'string' ? metadata.userId : undefined

    const extractSubscriptionId = (raw: unknown): string | undefined => {
      if (!raw || typeof raw !== 'object') return undefined
      const o = raw as Record<string, unknown>
      if (typeof o.subscription === 'string') return o.subscription
      const parent =
        o.parent && typeof o.parent === 'object' ? (o.parent as Record<string, unknown>) : null
      const parentSub =
        parent?.subscription_details && typeof parent.subscription_details === 'object'
          ? (parent.subscription_details as Record<string, unknown>)
          : null
      if (typeof parentSub?.subscription === 'string') {
        return parentSub.subscription
      }
      const subDetails =
        o.subscription_details && typeof o.subscription_details === 'object'
          ? (o.subscription_details as Record<string, unknown>)
          : null
      if (typeof subDetails?.subscription === 'string') {
        return subDetails.subscription
      }
      const lines =
        o.lines && typeof o.lines === 'object' ? (o.lines as Record<string, unknown>) : null
      const firstLine =
        Array.isArray(lines?.data) && typeof lines.data[0] === 'object'
          ? (lines.data[0] as Record<string, unknown>)
          : null
      if (typeof firstLine?.subscription === 'string') {
        return firstLine.subscription
      }
      const lineParent =
        firstLine?.parent && typeof firstLine.parent === 'object'
          ? (firstLine.parent as Record<string, unknown>)
          : null
      const lineSubItem =
        lineParent?.subscription_item_details &&
        typeof lineParent.subscription_item_details === 'object'
          ? (lineParent.subscription_item_details as Record<string, unknown>)
          : null
      if (typeof lineSubItem?.subscription === 'string') {
        return lineSubItem.subscription
      }
      return undefined
    }

    const subscriptionRef = extractSubscriptionId(obj)
    if (!churchId && typeof subscriptionRef === 'string') {
      const owner = await GET_DONATION_SUBSCRIPTION_OWNER({
        providerSubscriptionId: subscriptionRef,
      })
      if (owner) {
        churchId = owner.church_id
        payerUserId ??= owner.user_id ?? undefined
      }
    }

    if (!churchId) {
      await FINALIZE_PAYMENT_SYNC_JOB({
        jobId: job.id,
        receiptId: job.resource_id ?? undefined,
        state: 'SUCCEEDED',
      })
      return 'skipped'
    }
    const eventCreated = payload.eventCreated || Math.floor(Date.now() / 1000)
    /** Provider event time; processing time would bucket events into the wrong
     * monthly summary when a backlog drains after a month boundary. */
    const providerPaidAt = new Date(eventCreated * 1000)

    if (payload.eventType === 'payment_intent.succeeded') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pi = obj as any
      const subscriptionId =
        pi.subscription ??
        (pi.invoice
          ? pi.subscription || (pi.metadata && pi.metadata.subscription_id)
          : undefined) ??
        (pi.metadata && pi.metadata.subscription_id)
      await UPSERT_DONATION_PAYMENT({
        churchId,
        userId: payerUserId,
        providerPaymentId: String(pi.id),
        amountMinor: Number(pi.amount),
        currency: String(pi.currency),
        status: 'PAID',
        paidAt: providerPaidAt,
        providerSubscriptionId: subscriptionId ? String(subscriptionId) : undefined,
      })
      await notifyDonationThanks({
        amountMinor: Number(pi.amount),
        currency: String(pi.currency),
        frequency: metadata?.frequency,
        userId: payerUserId,
        churchId,
        providerPaymentId: String(pi.id),
      })
    } else if (payload.eventType === 'payment_intent.payment_failed') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pi = obj as any
      await UPSERT_DONATION_PAYMENT({
        churchId,
        userId: payerUserId,
        providerPaymentId: String(pi.id),
        amountMinor: Number(pi.amount),
        currency: String(pi.currency),
        status: 'FAILED',
        paidAt: null,
      })
    } else if (payload.eventType === 'charge.succeeded') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ch = obj as any
      await UPSERT_DONATION_PAYMENT({
        churchId,
        userId: payerUserId,
        providerPaymentId:
          typeof ch.payment_intent === 'string'
            ? ch.payment_intent
            : ch.payment_intent?.id || ch.id,
        amountMinor: Number(ch.amount),
        currency: String(ch.currency),
        status: 'PAID',
        paidAt: providerPaidAt,
        invoiceUrl: typeof ch.receipt_url === 'string' ? ch.receipt_url : undefined,
      })
      await notifyDonationThanks({
        amountMinor: Number(ch.amount),
        currency: String(ch.currency),
        frequency: metadata?.frequency,
        userId: payerUserId,
        churchId,
        providerPaymentId:
          typeof ch.payment_intent === 'string'
            ? ch.payment_intent
            : ch.payment_intent?.id || ch.id,
      })
      if (isStripeEnabled() && metadata && Object.keys(metadata).length > 0) {
        await STRIPE.updateChargeMetadata(ch.id, metadata as Record<string, string>)
      }
    } else if (payload.eventType === 'charge.failed') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ch = obj as any
      if (ch.payment_intent != null) {
        const providerPaymentId =
          typeof ch.payment_intent === 'string' ? ch.payment_intent : ch.payment_intent?.id || ch.id
        await UPSERT_DONATION_PAYMENT({
          churchId,
          userId: payerUserId,
          providerPaymentId: String(providerPaymentId),
          amountMinor: Number(ch.amount ?? 0),
          currency: String(ch.currency ?? 'usd'),
          status: 'FAILED',
          paidAt: null,
        })
      }
    } else if (payload.eventType === 'charge.refunded') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ch = obj as any
      const primaryId =
        typeof ch.payment_intent === 'string' ? ch.payment_intent : ch.payment_intent?.id || ch.id
      const fallbackId = ch.id
      await APPLY_DONATION_REFUND({
        providerPaymentId: primaryId,
        fallbackPaymentId: fallbackId !== primaryId ? fallbackId : undefined,
        refundedMinor: Number(ch.amount_refunded),
      })
    } else if (
      payload.eventType === 'customer.subscription.created' ||
      payload.eventType === 'customer.subscription.updated'
    ) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sub = obj as any
      const amount = Number(sub.plan?.amount ?? sub.items?.data?.[0]?.price?.unit_amount ?? 0)
      const currency = String(sub.plan?.currency ?? sub.items?.data?.[0]?.price?.currency ?? 'usd')
      const isCanceled =
        sub.status === 'canceled' ||
        Boolean(sub.canceled_at) ||
        Boolean(sub.cancel_at) ||
        Boolean(sub.cancel_at_period_end)
      await UPSERT_DONATION_SUBSCRIPTION({
        churchId,
        userId: payerUserId,
        providerSubscriptionId: String(sub.id),
        amountMinor: amount,
        currency: currency,
        providerStatus: isCanceled ? 'canceled' : String(sub.status),
        eventCreated,
      })
    } else if (payload.eventType === 'customer.subscription.deleted') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sub = obj as any
      const amount = Number(sub.plan?.amount ?? sub.items?.data?.[0]?.price?.unit_amount ?? 0)
      const currency = String(sub.plan?.currency ?? sub.items?.data?.[0]?.price?.currency ?? 'usd')
      await UPSERT_DONATION_SUBSCRIPTION({
        churchId,
        userId: payerUserId,
        providerSubscriptionId: String(sub.id),
        amountMinor: amount,
        currency: currency,
        providerStatus: 'canceled',
        eventCreated,
      })
    } else if (payload.eventType === 'checkout.session.completed') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const session = obj as any
      if (session.mode === 'subscription' && session.subscription && payerUserId && churchId) {
        const subId =
          typeof session.subscription === 'string' ? session.subscription : session.subscription.id
        await CANCEL_OTHER_CHURCH_SUBSCRIPTIONS({
          userId: payerUserId,
          churchId,
          currentSubscriptionId: String(subId),
        })
      }
    } else if (
      payload.eventType === 'invoice.payment_succeeded' ||
      payload.eventType === 'invoice.payment_failed'
    ) {
      // The resolver owns the ledger key: the redirect page resolves the same id,
      // and the invoice's own `payment_intent` field no longer exists. The payments
      // list is expand-only, so a webhook payload can carry no payment intent; ask
      // Stripe instead of falling back to the invoice id and splitting the row.
      let paymentId = RESOLVE_INVOICE_PAYMENT_ID(obj, { invoiceIdFallback: false })
      if (!paymentId && isStripeEnabled() && typeof obj.id === 'string') {
        const invoice = await STRIPE.retrieveInvoice(obj.id).catch((err: unknown) => {
          // Swallowing this turned a config error into "no payment id" (every
          // subscription invoice failed as INVOICE_PAYMENT_ID_UNRESOLVED for weeks).
          logger.warn('payment_sync_invoice_retrieve_failed', {
            invoice_id: String(obj.id),
            error_message: err instanceof Error ? err.message : String(err),
          })
          return null
        })
        paymentId = RESOLVE_INVOICE_PAYMENT_ID(invoice, { invoiceIdFallback: false })
      }
      // Never key a ledger row on the invoice id: the redirect page uses the payment
      // intent, so an `in_…` row here would be the second row for the same gift.
      if (!paymentId) return requeueOrFail(job, 'INVOICE_PAYMENT_ID_UNRESOLVED')

      if (payload.eventType === 'invoice.payment_failed') {
        const dueAmount = obj.amount_due ?? obj.total ?? 0
        await UPSERT_DONATION_PAYMENT({
          churchId,
          userId: payerUserId,
          providerPaymentId: String(paymentId),
          amountMinor: typeof dueAmount === 'number' ? dueAmount : 0,
          currency: typeof obj.currency === 'string' ? obj.currency : 'usd',
          status: 'FAILED',
          paidAt: null,
          providerSubscriptionId: extractSubscriptionId(obj),
        })
      } else {
        const paidAmount = obj.amount_paid ?? obj.total ?? 0
        await UPSERT_DONATION_PAYMENT({
          churchId,
          userId: payerUserId,
          providerPaymentId: String(paymentId),
          amountMinor: typeof paidAmount === 'number' ? paidAmount : 0,
          currency: typeof obj.currency === 'string' ? obj.currency : 'usd',
          status: 'PAID',
          paidAt: providerPaidAt,
          providerSubscriptionId: extractSubscriptionId(obj),
          invoiceUrl:
            typeof obj.hosted_invoice_url === 'string' ? obj.hosted_invoice_url : undefined,
        })
        await notifyDonationThanks({
          amountMinor: typeof paidAmount === 'number' ? paidAmount : 0,
          currency: typeof obj.currency === 'string' ? obj.currency : undefined,
          frequency: metadata?.frequency,
          userId: payerUserId,
          churchId,
          providerPaymentId: String(paymentId),
        })
        if (
          isStripeEnabled() &&
          metadata &&
          Object.keys(metadata).length > 0 &&
          typeof paymentId === 'string' &&
          paymentId.startsWith('pi_')
        ) {
          await STRIPE.updatePaymentIntentMetadata(paymentId, metadata as Record<string, string>)
        }
      }
    }

    await FINALIZE_PAYMENT_SYNC_JOB({
      jobId: job.id,
      receiptId: job.resource_id ?? undefined,
      state: 'SUCCEEDED',
    })
    return 'succeeded'
  } catch (e: unknown) {
    if (
      e instanceof GeneralError &&
      e.error_code === 'DONATION_NOT_FOUND' &&
      job.attempts < REFUND_MAX_ATTEMPTS
    ) {
      await MARK_JOB_STATE({
        jobId: job.id,
        state: 'PENDING',
        errorCode: 'DONATION_NOT_FOUND',
        availableAt: backoff(Math.min(job.attempts, 5)),
      })
      return 'requeued'
    }
    const code =
      e instanceof GeneralError
        ? e.error_code
        : e instanceof Error && 'code' in e
          ? String(e.code)
          : 'INTERNAL_JOB_ERROR'
    logger.error('payment_sync_job_error', {
      job_id: job.id,
      error_code: code,
      error_name: e instanceof Error ? e.name : typeof e,
      error_message: e instanceof Error ? e.message : String(e),
    })
    return requeueOrFail(job, code)
  }
}

export const runPaymentSyncTick = async ({
  limit = 5,
}: { limit?: number } = {}): Promise<JobSummary> => {
  const claimed = await CLAIM_PENDING_JOBS({ kind: 'payment.sync', limit })
  const summary: JobSummary = {
    claimed: claimed.length,
    succeeded: 0,
    failed: 0,
    requeued: 0,
    skipped: 0,
  }
  for (const job of claimed) {
    try {
      const outcome = await processPaymentSyncJob(job.id, crypto.randomUUID())
      summary[outcome]++
    } catch {
      summary.skipped++
      await MARK_JOB_STATE({
        jobId: job.id,
        state: 'PENDING',
        errorCode: 'INTERNAL_JOB_ERROR',
        availableAt: backoff(0),
      }).catch(() => undefined)
    }
  }
  return summary
}
