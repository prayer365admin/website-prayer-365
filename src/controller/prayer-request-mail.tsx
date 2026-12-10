import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import type { MobileRequestAck, MobileRequestInput } from '@/models/mobile'
import { ENQUEUE_MAIL_SEND } from '@/providers/mail-job'
import { GET_PUBLIC_CHURCH } from '@/providers/mobile'
import { logger } from '@/utils/logger'

dayjs.extend(utc)

/**
 * Inbox that receives website prayer requests. It is deployment configuration
 * (`PRAYER_REQUEST_EMAIL`), and every environment must set it: the default is a
 * dead placeholder, so a forgotten variable can never mail a real team by
 * accident. That also means a production deploy with the variable missing
 * delivers nowhere — the outbox still reports the send as successful, so the
 * variable belongs in the deploy checklist.
 */
export const PRAYER_REQUEST_EMAIL_DEFAULT = 'prayer@example.com'

/**
 * Mails a website prayer request to the team inbox and acknowledges the sender.
 *
 * Called after the request row is saved, so it never throws: a 500 would make
 * the user resubmit and create a second row. Idempotency comes from the outbox
 * dedupe keys (`ack.id` is stable for a replayed Idempotency-Key).
 */
export const notifyPrayerRequest = async ({
  ack,
  churchId,
  user,
  input,
}: {
  ack: MobileRequestAck
  /** Slug or id from the request path; resolved to a display name for the mail. */
  churchId: string
  user: { name: string; email: string }
  input: MobileRequestInput
}): Promise<void> => {
  // Pastoral and meeting requests are not prayer mail.
  if (input.kind !== 'prayer') return

  const church = await GET_PUBLIC_CHURCH({ slug: churchId }).catch((error: unknown) => {
    // A failed lookup must never turn a saved request into an error: the visitor
    // would submit again and create a second row.
    logger.warn('prayer_request_church_lookup_failed', {
      church: churchId,
      error_message: error instanceof Error ? error.message : String(error),
    })
    return null
  })
  const churchName = church?.name ?? churchId
  // Collapse whitespace: a header cannot carry CR/LF, so a name like
  // `"Ann\r\nBcc: x@y.z"` cannot inject a recipient into the subject line.
  const senderName = user.name.replace(/\s+/g, ' ').trim()
  const from = process.env.MAIL_FROM || 'info@example.com'
  const baseUrl = process.env.BASE_URL || ''

  const [team, sender] = await Promise.allSettled([
    ENQUEUE_MAIL_SEND({
      skipDuplicates: true,
      dedupeKeySuffix: `prayer-request:${ack.id}:team`,
      message: {
        from,
        to: process.env.PRAYER_REQUEST_EMAIL || PRAYER_REQUEST_EMAIL_DEFAULT,
        subject: `Prayer request from ${senderName}`,
        template_name: 'prayer-request-team',
        baseUrl,
        payload: {
          senderName,
          senderEmail: user.email,
          churchName,
          intention: input.subject ?? '',
          message: input.message,
          confidential: input.classification === 'PRIVATE',
          // UTC so the team reads one unambiguous time, whatever the server zone.
          submittedAt: dayjs.utc(ack.createdAt).format('DD MMMM YYYY, HH:mm [UTC]'),
        },
      },
    }),
    ENQUEUE_MAIL_SEND({
      skipDuplicates: true,
      dedupeKeySuffix: `prayer-request:${ack.id}:sender`,
      message: {
        from,
        to: user.email,
        subject: 'We received your prayer request',
        template_name: 'prayer-request-received',
        baseUrl,
        payload: { customerName: senderName },
      },
    }),
  ])

  // Only the leg and the request id: the logger redacts `message`/`email`, but not
  // every contact field, so nothing user-written goes into the line.
  if (team.status === 'rejected') {
    logger.error('prayer_request_mail_enqueue_failed', { request_id: ack.id, leg: 'team' })
  }
  if (sender.status === 'rejected') {
    logger.error('prayer_request_mail_enqueue_failed', { request_id: ack.id, leg: 'sender' })
  }
}
