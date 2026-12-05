# Email — keep the daily prayer out of spam

**Builds:** core journey step W09 — the daily prayer reaches the customer's inbox instead of the spam folder.

**Size:**

- 📦 6 tasks — one per Task index row.
- 📄 3 new files — the plain-text helper, the address filter and the small email logo.
- 🧪 2 new test files — one per new helper, plus the cases added to the existing suites.
- 🔌 5 source edits — two mailing lists, the mailer, the notification job and the mail request shape.
- ✍️ 7 template edits — unsubscribe wording on the two prayer emails and the logo line in all seven.

**Gate:** `bun run test src/utils/html-to-text.test.ts src/utils/mail-audience.test.ts src/controller/mail.test.ts` — the helper and the headers stop the work.

**Decisions:**

| Question                                       | Answer                                                                                                                                                                                                                        | Status                        |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| How do the demo addresses stop bouncing?       | Skip test domains in the two bulk mailing lists; the 11 demo accounts stay active so UAT logins keep working.                                                                                                                 | answered by owner, 2026-12-03 |
| What does the unsubscribe link open?           | The existing notification settings page; no new public page.                                                                                                                                                                  | answered by owner, 2026-12-03 |
| Does the plain-text version remove the design? | No — the text rides beside the designed HTML as the fallback part; the HTML design is untouched.                                                                                                                              | answered by owner, 2026-12-03 |
| Which small fixes ride along?                  | Shrink the email logo and add Reply-To info@prayer365.eu.                                                                                                                                                                     | answered by owner, 2026-12-03 |
| Do we advertise one-click unsubscribe?         | No — one-click needs a POST target and the settings page is sign-in gated, so only the link header goes out; reason: a false one-click promise fails Gmail's own check; cost: a slightly weaker signal than a true one-click. | taken without asking          |
| Is AWS SES the backup sender?                  | No — the account is still in the sandbox with production access DENIED; the mail path stays on Brevo.                                                                                                                         | answered by owner, 2026-12-03 |

**Check these:**

1. Live mail is sent by the consumer Lambda, so this code only reaches production after the worker redeploy in the handover — a Vercel deploy changes nothing.
2. The address filter must stay OUT of the shared active-customer condition, or demo accounts vanish from the app's own screens.
3. Biggest unknown: the bounce and complaint history Brevo already holds for this account — only their dashboard shows it, and it decides whether the code fix alone is enough.

**Skills:**

- 🛠 `catatia-prayer-365` — T1–T6, the mail worker path, the audiences and the worker deploy.
- 🛠 `plan` — this format.

say execute, or name a line to change.

## Task Breakdown

| T#  | Task                                                   | Currently                                                                                                     | We will                                                                           |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| T1  | Skip addresses that can never receive mail             | Daily prayer and church notice lists → demo accounts with fake addresses are queued on every send and bounce. | Same lists → those addresses are never queued; 3 cases pass.                      |
| T2  | Turn a designed email into readable plain text         | Every email → design only, so a client that blocks pictures shows an empty mail.                              | Same email → text sits beside the design; 6 cases pass.                           |
| T3  | Add the unsubscribe and reply lines to the email       | Every email → no unsubscribe line in the header, and replies go to a dead address.                            | Same email → one unsubscribe line plus Reply-To info@prayer365.eu; 5 cases pass.  |
| T4  | Say unsubscribe in the footer of the two prayer emails | Daily prayer footer → points at settings without ever saying unsubscribe.                                     | Same footer → plain "unsubscribe or change" wording and a working link.           |
| T5  | Shrink the logo inside every email                     | Email logo → a 1.2 MB picture on a 58 px slot, downloaded on every open.                                      | Same slot → 20 KB version, and all seven emails point at it.                      |
| T6  | Run the gates                                          | Nothing measured after the edits → no proof the suite still passes.                                           | Same suite → typecheck 0, lint 0, every case green, numbers written into the log. |

## Task index

| #   | Finishes (plain words)                             | Files                                                                                                                                                  | Verify                                      | Needs          | Gate |
| --- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- | -------------- | ---- |
| T1  | Test addresses never enter a bulk send             | `src/utils/mail-audience.ts`, `src/utils/mail-audience.test.ts`, `src/providers/user.tsx`, `src/providers/mobile.tsx`                                  | 3 cases pass                                | —              | yes  |
| T2  | A plain-text twin for every email                  | `src/utils/html-to-text.ts`, `src/utils/html-to-text.test.ts`                                                                                          | 6 cases pass                                | —              | yes  |
| T3  | Text part, unsubscribe header and reply address    | `src/controller/mail.tsx`, `src/models/send-mail.tsx`, `src/controller/mail.test.ts`                                                                   | 5 new cases pass                            | T2             | yes  |
| T4  | Unsubscribe wording and link in the prayer footers | `public/templates/mail/notification-prayer.html`, `public/templates/mail/notification-general-prayer.html`, `src/controller/notification-send-job.tsx` | 1 case passes, template renders             | T3             | —    |
| T5  | A light email logo                                 | `public/images/logo-email.png`, 7 templates under `public/templates/mail/`                                                                             | file under 40 KB, 7 hits                    | —              | —    |
| T6  | Green gates with measured numbers                  | —                                                                                                                                                      | 410 files / 3008 cases, typecheck 0, lint 0 | T1 T2 T3 T4 T5 | yes  |

## Header

| Field         | Value                                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| Row           | none — the work comes from a live spam report, not a TASK row                                            |
| Design        | none — the designed HTML stays; plain text is the fallback part                                          |
| Spec          | `docs/website/DESIGN.md` customer journey (W09), mail worker notes                                       |
| DB / API rows | no schema change; 2 audience queries, 1 mailer, 1 job payload                                            |
| Acceptance    | no test address is queued; every email carries plain text, an unsubscribe line and a reply address       |
| Status        | planning, 2026-12-03 · branch `release/v1.0.0` · nothing implemented                                     |
| Baseline gate | `bun run typecheck` 0 · `bun run lint` 0 · **408 files / 2991 tests passed** (measured 2026-12-03 22:19) |
| Pins          | 7 mail templates, 4 controllers that enqueue mail, 2 bulk audiences                                      |
| Blast radius  | daily prayer audience, church notice mail, all seven templates                                           |
| Related plans | `.hermes/plans/041-daily-prayer-customer-only-audience.md`                                               |

## Evidence (measured on this tree and live, 2026-12-03)

| #   | Claim                                                     | How it was measured                                           | Result                                                                                            |
| --- | --------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | Live mail goes out through Brevo from the worker          | `aws lambda get-function-configuration` on the consumer       | `MAIL_PROVIDER=brevo`, `MAIL_FROM=do-not-reply@prayer365.eu`, `BASE_URL=https://www.prayer365.eu` |
| E2  | Daily volume is tiny and every job reports success        | `outbox_jobs` read on the prod database                       | `mail.send` 305 rows / 30 days, all `SUCCEEDED`; newest template `notification-general-prayer`    |
| E3  | A sixth of those sends go to a domain with no mail server | same query, grouped by recipient domain                       | `example.com` 48 of 305; `dig MX example.com` → `0 .` (null MX, RFC 7505)                         |
| E4  | 11 accounts hold those addresses and are all live         | `user` table read on the prod database                        | `status=active`, verified, `@example.com` 11 rows                                                 |
| E5  | Brevo signing and the domain policy are healthy           | `dig` on `brevo1/brevo2._domainkey`, `_dmarc`, SESv2 identity | DKIM CNAMEs resolve, DMARC `p=none` single record, SES domain + MAIL FROM `SUCCESS`               |
| E6  | The mailer sends HTML only, with no extra headers         | `src/controller/mail.tsx`                                     | `SendMailOptions` carries `from/to/subject/html/attachments` only                                 |
| E7  | Only the daily prayer has a settings link in the footer   | grep of the templates                                         | `preferencesLink` in `notification-general-prayer.html`; the church-notice prayer has none        |
| E8  | The email logo is 1.2 MB on a 58 px slot                  | `ls -l public/images/logo.png`, `sips -Z 116`                 | 1 265 883 bytes → 20 712 bytes at 116 px                                                          |

## Hypotheses / decision logic

1. **Bounces, not DNS, are the first lever.** Signing and policy already pass (E5), so the cheapest reputation win is not composing a mail we know will hard-bounce (E3). Filtering in the audience also keeps the fix in one place instead of inside four job controllers.
2. **The burn rate is what matters, not the raw count.** 14 sends a day on a shared pool means one bad address is a large share of the volume; a fixed domain list removes it from the arithmetic without touching the accounts the UAT book still uses.
3. **Plain text is a second part, not a replacement.** A `multipart/alternative` message keeps the designed HTML for every normal client and gives filters a text body to read; dropping HTML would break the client requirement.
4. **Headers are the cheapest trust signal.** `List-Unsubscribe` plus a real `Reply-To` costs four lines in the mailer and covers every template at once, which is why they belong in one task rather than per template.

## Shape of the change

```mermaid
flowchart LR
  A[Daily prayer sweep] --> B{audience query}
  B -- test domain --> X[skipped, never queued]
  B -- real address --> C[mail.send job]
  C --> D[consumer Lambda]
  D --> E[sendMail]
  E --> F[plain text twin]
  E --> G[List-Unsubscribe + Reply-To]
  E --> H[Brevo]
```

## File manifest

| Path                                            | Action                                     |
| ----------------------------------------------- | ------------------------------------------ |
| `src/utils/mail-audience.ts`                    | create                                     |
| `src/utils/mail-audience.test.ts`               | create                                     |
| `src/utils/html-to-text.ts`                     | create                                     |
| `src/utils/html-to-text.test.ts`                | create                                     |
| `src/providers/user.tsx`                        | modify — active customer list              |
| `src/providers/mobile.tsx`                      | modify — church notice recipients          |
| `src/controller/mail.tsx`                       | modify — text part, headers, reply address |
| `src/models/send-mail.tsx`                      | modify — optional unsubscribe URL          |
| `src/controller/notification-send-job.tsx`      | modify — footer link in the payload        |
| `src/providers/user.test.tsx`                   | modify — one case                          |
| `src/providers/mobile.test.tsx`                 | modify — one case                          |
| `src/controller/mail.test.ts`                   | modify — five cases                        |
| `src/controller/notification-send-job.test.tsx` | modify — one case                          |
| `public/images/logo-email.png`                  | create                                     |
| `public/templates/mail/*.html` (7)              | modify — logo line; footer copy on two     |

## Test coverage

| File                                            | Cases | Covers                                                                                                              |
| ----------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------- |
| `src/utils/mail-audience.test.ts`               | 3     | list contents, Prisma fragment shape, no mutation of the shared condition                                           |
| `src/utils/html-to-text.test.ts`                | 6     | style block dropped, `<br>` becomes a line, entities decoded, spaces collapsed, empty input, blank-line collapse    |
| `src/controller/mail.test.ts`                   | +5    | text part present, header present, header absent without an origin, reply address default, `MAIL_REPLY_TO` override |
| `src/providers/user.test.tsx`                   | +1    | where clause carries the NOT filter                                                                                 |
| `src/providers/mobile.test.tsx`                 | +1    | church notice recipients carry the NOT filter                                                                       |
| `src/controller/notification-send-job.test.tsx` | +1    | payload carries the settings link                                                                                   |

Predicted end state: ≈ 410 files / ≈ 3008 cases (baseline 408 / 2991, plus 2 files and 17 cases).

## SonarQube / repo compliance

- [ ] No hardcoded secret: the reply address is a constant, credentials stay in env
- [ ] No TODO/FIXME comments
- [ ] No new dependency — the text helper is plain string work
- [ ] Regex helpers carry the ceiling comment naming when to replace them
- [ ] Null handling: a missing origin leaves the header off instead of writing `<undefined>`
- [ ] New helpers live under `src/utils` beside their tests

## 6. Implementation tasks (run in order)

## Task 1 — Skip addresses that can never receive mail

**Objective:** a bulk send never queues a test domain, without hiding demo accounts from the app.

**Files:** `src/utils/mail-audience.ts`, `src/utils/mail-audience.test.ts`, `src/providers/user.tsx`, `src/providers/mobile.tsx`

Step 1 — create the list and the Prisma fragment.

```ts
/**
 * Addresses that can never receive mail: the demo and UAT accounts, plus any
 * placeholder a later import may add. A hard bounce costs sender reputation and
 * the daily prayer is the send that repeats, so the bulk audiences skip them.
 */
export const TEST_EMAIL_DOMAINS = [
  '@example.com',
  '@example.org',
  '@example.net',
  '@test.com',
  '@localhost',
] as const

/** Prisma `where` fragment: every address except the test domains (ANDed NOTs). */
export const NOT_TEST_EMAIL = TEST_EMAIL_DOMAINS.map((domain) => ({
  email: { endsWith: domain },
}))
```

Step 2 — `src/providers/user.tsx`: spread the filter into `LIST_ACTIVE_CUSTOMERS` only, never into `ACTIVE_CUSTOMER_WHERE`.

```ts
import { NOT_TEST_EMAIL } from '@/utils/mail-audience'
// ...
db.user.findMany({
  where: {
    ...ACTIVE_CUSTOMER_WHERE,
    NOT: NOT_TEST_EMAIL,
    ...(cursor ? { id: { gt: cursor } } : {}),
  },
  // unchanged select / orderBy / take
})
```

Step 3 — `src/providers/mobile.tsx`: same spread in `GET_NOTIFICATION_RECIPIENTS`, beside `user: ACTIVE_CUSTOMER_WHERE`.

```ts
      user: { ...ACTIVE_CUSTOMER_WHERE, NOT: NOT_TEST_EMAIL },
```

Step 4 — `src/utils/mail-audience.test.ts`.

```ts
import { describe, expect, it } from 'vitest'
import { NOT_TEST_EMAIL, TEST_EMAIL_DOMAINS } from './mail-audience'

describe('NOT_TEST_EMAIL', () => {
  it('lists every test domain once', () => {
    expect(TEST_EMAIL_DOMAINS).toContain('@example.com')
    expect(new Set(TEST_EMAIL_DOMAINS).size).toBe(TEST_EMAIL_DOMAINS.length)
  })

  it('builds one endsWith condition per domain', () => {
    expect(NOT_TEST_EMAIL).toEqual(
      TEST_EMAIL_DOMAINS.map((domain) => ({ email: { endsWith: domain } })),
    )
  })

  it('matches addresses by domain suffix, not by substring', () => {
    const fake = 'maria@example.com'
    expect(NOT_TEST_EMAIL.some((f) => fake.endsWith(f.email.endsWith))).toBe(true)
    expect('maria@example.company'.endsWith('@example.com')).toBe(false)
  })
})
```

Step 5 — extend the provider suites: `src/providers/user.test.tsx` asserts `where.NOT` inside the `LIST_ACTIVE_CUSTOMERS` case; `src/providers/mobile.test.tsx` asserts the `user` filter in the recipients case.

```ts
expect(where.NOT).toEqual(NOT_TEST_EMAIL)
```

**Verify:** `bun run test src/utils/mail-audience.test.ts src/providers/user.test.tsx src/providers/mobile.test.tsx`
**Expected:** 3 new cases pass, both provider suites still green

## Task 2 — Turn a designed email into readable plain text

**Objective:** one helper turns rendered HTML into a text body, so every template gets a fallback without its own copy.

**Files:** `src/utils/html-to-text.ts`, `src/utils/html-to-text.test.ts`

Step 1 — create the helper.

```ts
const ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&middot;': '·',
  '&copy;': '©',
  '&#8594;': '→',
}

/**
 * Text twin of a rendered HTML email, for the multipart/alternative part.
 *
 * ponytail: tag stripping with regexes, not a parser — the input is our own
 * templates, which never nest comments and never carry a raw `<` in body copy.
 * Swap for a real parser only if a template ever renders untrusted HTML.
 */
export function htmlToPlainText(html: string): string {
  const withoutCode = html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')

  const withBreaks = withoutCode
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|td|h1|h2|h3|table)>/gi, '\n')

  return withBreaks
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? ' ')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line, index, all) => line.length > 0 || all[index - 1] !== '')
    .join('\n')
    .trim()
}
```

Step 2 — create the test file.

```ts
import { describe, expect, it } from 'vitest'
import { htmlToPlainText } from './html-to-text'

describe('htmlToPlainText', () => {
  it('drops the style block', () => {
    expect(htmlToPlainText('<style>p{color:red}</style><p>Hi</p>')).toBe('Hi')
  })

  it('turns a break into a new line', () => {
    expect(htmlToPlainText('one<br />two')).toBe('one\ntwo')
  })

  it('decodes the entities our templates use', () => {
    expect(htmlToPlainText('Sent &middot; Prayer 365 &copy; 2026')).toBe('Sent · Prayer 365 © 2026')
  })

  it('collapses runs of spaces', () => {
    expect(htmlToPlainText('<p>a   b</p>')).toBe('a b')
  })

  it('collapses blank lines', () => {
    expect(htmlToPlainText('<p>a</p><p></p><p></p><p>b</p>')).toBe('a\nb')
  })

  it('returns an empty string for empty input', () => {
    expect(htmlToPlainText('')).toBe('')
  })
})
```

**Verify:** `bun run test src/utils/html-to-text.test.ts`
**Expected:** 6 cases pass

## Task 3 — Text part, unsubscribe header and reply address

**Objective:** the mailer sends the plain-text twin beside the design, adds one unsubscribe line and a reply address that reaches a human.

**Files:** `src/controller/mail.tsx`, `src/models/send-mail.tsx`, `src/controller/mail.test.ts`

Step 1 — `src/models/send-mail.tsx`: one optional field so a caller can override the link.

```ts
  /** Overrides the default notification-settings link in the unsubscribe header. */
  unsubscribeUrl?: string
```

Step 2 — `src/controller/mail.tsx`: import the helper and build the options.

```ts
import { htmlToPlainText } from '@/utils/html-to-text'
// ...
const origin = (baseUrl ?? process.env.BASE_URL ?? '').replace(/\/$/, '')
const unsubscribeUrl =
  request.unsubscribeUrl ??
  process.env.MAIL_UNSUBSCRIBE_URL ??
  (origin ? `${origin}/customer/notifications` : undefined)

const mailOptions: SendMailOptions = {
  from,
  to,
  subject,
  html: template_name && mailContent,
  // The design stays; this is the fallback part a text-only client reads.
  text: htmlToPlainText(mailContent),
  replyTo: process.env.MAIL_REPLY_TO || 'info@prayer365.eu',
  // No List-Unsubscribe-Post: one-click (RFC 8058) requires a POST target and
  // the settings page is sign-in gated, so only the plain link is advertised.
  headers: unsubscribeUrl ? { 'List-Unsubscribe': `<${unsubscribeUrl}>` } : undefined,
  attachments: attachment && attachment,
}
```

Step 3 — `src/controller/mail.test.ts`: five cases. Reset the module per case so the cached transport rebuilds, point the mocked `sendMail` at the real `notification-prayer` template, then read the captured options.

```ts
const send = vi.fn()
// per case: vi.resetModules(); vi.stubEnv(...); const { default: sendMail } = await import('@/controller/mail')
await sendMail({
  from: 'do-not-reply@prayer365.eu',
  to: 'maria@example.org',
  subject: 'A new prayer',
  template_name: 'notification-prayer',
  payload: {
    churchName: 'St Mary',
    customerName: 'Maria',
    body: 'Peace',
    ctaLink: 'https://www.prayer365.eu',
  },
  baseUrl: 'https://www.prayer365.eu',
})

expect(send.mock.calls[0][0].text).toContain('A new prayer is waiting')
expect(send.mock.calls[0][0].headers).toEqual({
  'List-Unsubscribe': '<https://www.prayer365.eu/customer/notifications>',
})
expect(send.mock.calls[0][0].replyTo).toBe('info@prayer365.eu')
```

Cases: text present; header present; header absent when there is no origin and no env; `MAIL_REPLY_TO` override; `unsubscribeUrl` request override.

**Verify:** `bun run test src/controller/mail.test.ts`
**Expected:** 5 new cases pass, the transport cases still pass

## Task 4 — Unsubscribe wording and link in the prayer footers

**Objective:** both prayer emails say the word unsubscribe and link to the settings page; the church notice mail gets the link it never had.

**Files:** `public/templates/mail/notification-prayer.html`, `public/templates/mail/notification-general-prayer.html`, `src/controller/notification-send-job.tsx`, `src/controller/notification-send-job.test.tsx`

Step 1 — `notification-prayer.html`, the paragraph at the footer.

```html
You receive this email because you follow <strong style="color: #031530">{{churchName}}</strong> in
Prayer 365.
<a href="{{preferencesLink}}" style="color: #596579; text-decoration: underline"
  >Unsubscribe or change which emails you get</a
>.
```

Step 2 — `notification-send-job.tsx`: add the link to the payload beside `ctaLink`.

```ts
              ctaLink,
              preferencesLink: `${baseUrl}/customer/notifications`,
```

Step 3 — `notification-general-prayer.html`: same wording swap in its footer paragraph, keeping the existing `{{preferencesLink}}` variable.

Step 4 — `notification-send-job.test.tsx`: assert the payload carries the link.

```ts
expect(enqueue).toHaveBeenCalledWith(
  expect.objectContaining({
    message: expect.objectContaining({
      payload: expect.objectContaining({
        preferencesLink: 'https://www.prayer365.eu/customer/notifications',
      }),
    }),
  }),
)
```

**Verify:** `bun run test src/controller/notification-send-job.test.tsx`
**Expected:** 1 new case passes, suite green

## Task 5 — Shrink the logo inside every email

**Objective:** the 1.2 MB picture becomes a 20 KB file built for the 58 px slot, and all seven templates point at it.

**Files:** `public/images/logo-email.png`, 7 templates under `public/templates/mail/`

Step 1 — build the asset (116 px = 2x the 58 px slot).

```bash
sips -Z 116 public/images/logo.png --out public/images/logo-email.png
ls -l public/images/logo-email.png
```

Step 2 — point every template at it (leaves `logo.png` untouched for the site).

```bash
cd public/templates/mail && sed -i '' 's#/images/logo.png#/images/logo-email.png#g' *.html
```

**Verify:** `ls -l public/images/logo-email.png && grep -c 'logo-email.png' public/templates/mail/*.html`
**Expected:** 20 712 bytes; 1 hit in each of the 7 templates, 0 hits for `logo.png`

## Task 6 — Run the gates

**Objective:** one measurement proving the change keeps the suite green, recorded for the log.

**Files:** none

Step 1 — typecheck, lint, suite.

```bash
bun run typecheck && bun run lint && bun run test
```

Step 2 — write the real numbers into the Execution log row of T6 (files, cases, timestamp).

**Verify:** `bun run typecheck && bun run lint && bun run test 2>&1 | tail -6`
**Expected:** typecheck exit 0, lint exit 0, ≈ 410 files / ≈ 3008 cases passed

## Verification matrix

| #   | Command                                                      | Expected                                               |
| --- | ------------------------------------------------------------ | ------------------------------------------------------ |
| 1   | `bun run test src/utils/mail-audience.test.ts`               | 3 cases pass                                           |
| 2   | `bun run test src/utils/html-to-text.test.ts`                | 6 cases pass                                           |
| 3   | `bun run test src/controller/mail.test.ts`                   | 5 new cases pass                                       |
| 4   | `bun run test src/controller/notification-send-job.test.tsx` | 1 new case passes                                      |
| 5   | `grep -c 'logo-email.png' public/templates/mail/*.html`      | 1 per file, 7 files                                    |
| 6   | `bun run typecheck`                                          | exit 0                                                 |
| 7   | `bun run lint`                                               | exit 0, no warnings                                    |
| 8   | `bun run test`                                               | ≈ 410 files / ≈ 3008 cases passed — step 8 is the gate |
| 9   | prod read after the worker redeploy: newest `mail.send` rows | no `@example.com` recipient among them                 |

## Acceptance checklist

- [ ] No bulk send queues `@example.com`, `@example.org`, `@example.net`, `@test.com` or `@localhost`
- [ ] Demo accounts still appear in the admin and app screens (the shared active-customer condition is unchanged)
- [ ] Every email carries a `text/plain` part beside the designed HTML
- [ ] Every email carries `List-Unsubscribe` and `Reply-To: info@prayer365.eu`
- [ ] Both prayer emails carry an unsubscribe link in the footer
- [ ] All seven templates point at the 20 KB logo
- [ ] typecheck 0, lint 0, suite green with numbers written into the log
- [ ] Worker redeployed and the first live daily prayer shows no test-domain recipient

## Rollback

| Failure mode                           | Rollback                                                                                                 |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Text part renders badly in one client  | The HTML part is untouched, so readers still see the design; revert the `text:` line in `mail.tsx` alone |
| Audience filter hides a real recipient | Remove the `NOT: NOT_TEST_EMAIL` spread from that one query; no data is changed by the filter            |
| Header causes a Brevo rejection        | Brevo accepts custom headers; if it does not, revert the `headers:` block, the text part stays           |
| Logo looks soft on retina              | Rebuild at 232 px with the same command; the slot size in the markup moves with it                       |
| Any regression in the suite            | `git restore` the edited files; no migration and no data write are involved                              |

## Risks

| #   | Item                                                        | Status      | Resolution                                                                                                |
| --- | ----------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| 1   | Brevo's existing bounce and complaint rate for this account | ❓ Open     | Only the Brevo dashboard shows it; check it before deciding whether the code fix alone is enough          |
| 2   | Gmail may still spam a cold sender after these fixes        | ❓ Open     | Reputation needs volume and engagement over days; the handover names the check to run in a week           |
| 3   | Worker deploy rewrites the Lambda environment               | ❓ Open     | No env var is required by this plan; defaults come from `BASE_URL`, so the deploy carries no new variable |
| 4   | `example.com` users lose daily prayer by design             | ✅ Resolved | Owner chose code-only skip, so demo logins keep working and the accounts stay in the list                 |

## Handover / runbook

1. Hand the changed files back; the owner commits.
2. Redeploy the worker so the consumer Lambda runs the new mailer: `bash infra/scripts/deploy.sh --env prayer-365`, then menu 3 (workers). A Vercel deploy does not change mail output.
3. After the next daily send, read the prod database: newest `mail.send` rows must contain no `@example.com` recipient.
4. Ask one real Gmail recipient for "Show original" and confirm: `SPF` or `DKIM` pass, `DMARC` pass, `List-Unsubscribe` present, both `text/plain` and `text/html` parts.
5. Open the Brevo dashboard a week later: bounce rate under 2 percent, complaint rate near zero, no blocklist warning.

## Later (not v1)

- AWS SES production access as a second sender — the account is still sandbox with the request DENIED.
- A real one-click unsubscribe page with a signed link (RFC 8058) — needs a public route and a token, and the current link already satisfies the human.
- A Brevo bounce and complaint webhook that suppresses the address in our own database.

## Execution log

| T#  | Status  | Evidence |
| --- | ------- | -------- |
| T1  | pending | —        |
| T2  | pending | —        |
| T3  | pending | —        |
| T4  | pending | —        |
| T5  | pending | —        |
| T6  | pending | —        |

Baseline before the first edit: typecheck 0 · lint 0 · 408 files / 2991 tests (2026-12-03 22:19).

## Execution notes (discovered while executing)

_(empty until the plan is executed)_
