// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  ENQUEUE_MAIL_SEND: vi.fn(),
  GET_PUBLIC_CHURCH: vi.fn(),
}))

vi.mock('@/providers/mail-job', () => ({ ENQUEUE_MAIL_SEND: m.ENQUEUE_MAIL_SEND }))
vi.mock('@/providers/mobile', () => ({ GET_PUBLIC_CHURCH: m.GET_PUBLIC_CHURCH }))
vi.mock('@/utils/logger', () => ({ logger: { error: vi.fn() } }))

import { logger } from '@/utils/logger'
import { notifyPrayerRequest } from './prayer-request-mail'

const ack = { id: 'req-1', kind: 'prayer', createdAt: '2026-10-15T12:00:00.000Z' }

const input = {
  kind: 'prayer' as const,
  subject: 'Family peace',
  message: 'Please pray for my family.',
  classification: 'PRIVATE' as const,
  contactMethod: 'email',
}

const user = { name: 'Ann Lee', email: 'ann@example.org' }

const saved = {
  PRAYER_REQUEST_EMAIL: process.env.PRAYER_REQUEST_EMAIL,
  MAIL_FROM: process.env.MAIL_FROM,
  BASE_URL: process.env.BASE_URL,
}

describe('notifyPrayerRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    m.ENQUEUE_MAIL_SEND.mockResolvedValue(undefined)
    m.GET_PUBLIC_CHURCH.mockResolvedValue({ id: 'c1', name: 'St. James Church' })
    delete process.env.PRAYER_REQUEST_EMAIL
    process.env.MAIL_FROM = 'no-reply@prayer365.eu'
    process.env.BASE_URL = 'https://prayer365.eu'
  })

  afterEach(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })

  it('mails the team and acknowledges the sender for a prayer request', async () => {
    await notifyPrayerRequest({ ack, churchId: 'st-james', user, input })

    expect(m.GET_PUBLIC_CHURCH).toHaveBeenCalledWith({ slug: 'st-james' })
    expect(m.ENQUEUE_MAIL_SEND).toHaveBeenCalledTimes(2)

    const [team, sender] = m.ENQUEUE_MAIL_SEND.mock.calls.map((c) => c[0])

    expect(team.dedupeKeySuffix).toBe('prayer-request:req-1:team')
    expect(team.skipDuplicates).toBe(true)
    expect(team.message).toEqual({
      from: 'no-reply@prayer365.eu',
      to: 'prayer@example.com',
      subject: 'Prayer request from Ann Lee',
      template_name: 'prayer-request-team',
      baseUrl: 'https://prayer365.eu',
      payload: {
        senderName: 'Ann Lee',
        senderEmail: 'ann@example.org',
        churchName: 'St. James Church',
        intention: 'Family peace',
        message: 'Please pray for my family.',
        confidential: true,
        submittedAt: '15 October 2026, 12:00 UTC',
      },
    })

    expect(sender.dedupeKeySuffix).toBe('prayer-request:req-1:sender')
    expect(sender.skipDuplicates).toBe(true)
    expect(sender.message).toEqual({
      from: 'no-reply@prayer365.eu',
      to: 'ann@example.org',
      subject: 'We received your prayer request',
      template_name: 'prayer-request-received',
      baseUrl: 'https://prayer365.eu',
      payload: { customerName: 'Ann Lee' },
    })
  })

  it('sends the team mail to PRAYER_REQUEST_EMAIL when configured', async () => {
    process.env.PRAYER_REQUEST_EMAIL = 'team@example.org'

    await notifyPrayerRequest({ ack, churchId: 'c1', user, input })

    const [team, sender] = m.ENQUEUE_MAIL_SEND.mock.calls.map((c) => c[0])
    expect(team.message.to).toBe('team@example.org')
    expect(sender.message.to).toBe('ann@example.org')
  })

  it('strips CR/LF from the sender name in the subject', async () => {
    await notifyPrayerRequest({
      ack,
      churchId: 'c1',
      user: { name: 'Ann\r\nBcc: x@y.z', email: 'ann@example.org' },
      input,
    })

    const subject = m.ENQUEUE_MAIL_SEND.mock.calls[0][0].message.subject
    expect(subject).toBe('Prayer request from Ann Bcc: x@y.z')
    expect(subject).not.toMatch(/[\r\n]/)
  })

  it('enqueues nothing for a non-prayer request', async () => {
    await notifyPrayerRequest({
      ack: { ...ack, kind: 'pastoral' },
      churchId: 'c1',
      user,
      input: { ...input, kind: 'pastoral' },
    })

    expect(m.ENQUEUE_MAIL_SEND).not.toHaveBeenCalled()
    expect(m.GET_PUBLIC_CHURCH).not.toHaveBeenCalled()
  })

  it('never throws when an enqueue fails, and still runs the other leg', async () => {
    m.ENQUEUE_MAIL_SEND.mockRejectedValueOnce(new Error('outbox down'))

    await expect(notifyPrayerRequest({ ack, churchId: 'c1', user, input })).resolves.toBeUndefined()

    expect(m.ENQUEUE_MAIL_SEND).toHaveBeenCalledTimes(2)
    expect(logger.error).toHaveBeenCalledWith('prayer_request_mail_enqueue_failed', {
      request_id: 'req-1',
      leg: 'team',
    })
  })
})
