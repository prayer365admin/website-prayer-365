# Prayer365 Website — UAT Guide

| Field      | Value                                         |
| ---------- | --------------------------------------------- |
| Document   | Prayer365 Website — UAT Guide · 18 test items |
| Version    | 1.0                                           |
| Date       | 25 November 2026                              |
| Author     | Hermes Agent                                  |
| Approver   | [TBD]                                         |
| Applies to | local dev build, branch release/v1.0.0        |
| Test site  | http://localhost:3000                         |
| Status     | Draft for review                              |

## About this guide

Eighteen checks for the public website and the member area, one per screen and action, in the order a
tester would walk them. Every check carries a picture of the screen with the controls numbered.

What is in it: the visitor landing page, sign-in, registration, password recovery, the giving page, the
legal pages, the general daily prayer, a public church page, and the signed-in member area — home feed,
church directory, church prayer list, prayer page with audio, profile, affiliations, notification
preferences and privacy.

What is not in it: no technical annex, no API checks, no admin dashboard checks. Card capture, email
delivery and audio generation are covered elsewhere, because they need external services.

## Before you start

- Site: `http://localhost:3000`, started with `bun dev` against the local demo database.
- Accounts: one member account, `believer@example.com`, with the shared test password held by the test
  lead. The visitor checks need no account.
- Data that must exist: six churches with one public church page (`st-johns-church`), at least one
  published prayer with audio, and one member profile with a church affiliation.
- Browser: Chrome or Safari, window at 1440×900 or larger.
- Know the difference: `/churches` and `/prayers` open only for a signed-in member; a visitor is sent to
  the landing page. The single church page opens for everyone.

## How to read a test item

Each check starts with its ID and what you do, then the picture. The red numbers on the picture are the
same numbers as the steps. Steps describe what you click and what should appear. The last two lines are
the pass condition and the result box you tick when you run the check.

## Visiting the public site

#### UAT-WEB-01 — Open the landing page as a visitor

![Open the landing page as a visitor](assets/web/UAT-WEB-01.png)

1. Read the hero headline and subtitle.
2. Read the primary call to action.
3. Use the Sign In to Portal action.
4. Use the Request Prayer action.

**Pass if:** The hero shows the headline, the register and sign-in actions and the prayer request action, all without signing in.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-02 — Read the five pillars section

![Read the five pillars section](assets/web/UAT-WEB-02.png)

1. Scroll to the five pillars section.
2. Read the first pillars card.
3. Read the church discovery card.

**Pass if:** Five pillar cards render in the section, each with a title and a description, and the copy matches the feature it names.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-03 — Sign in to the website

![Sign in to the website](assets/web/UAT-WEB-03.png)

1. Type the member email in the first field.
2. Type the password in the password field.
3. Read the social sign-in options.
4. Click Sign In to Fellowship.

**Pass if:** The form accepts the credentials and the site opens the member home feed with the member name in the header.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-04 — Ask for a password reset link

![Ask for a password reset link](assets/web/UAT-WEB-04.png)

1. Read the page title.
2. Type the registered email address.
3. Click Send Password Reset Link.

**Pass if:** The page confirms that a reset link was sent to the address, and an unknown address does not reveal whether the account exists.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-05 — Start a new profile

![Start a new profile](assets/web/UAT-WEB-05.png)

1. Read the registration title.
2. Type the full legal or baptismal name.
3. Type the email address.
4. Read the Create Sacred Account action.

**Pass if:** The identity step shows the name and email fields, the social registration buttons, and the create action stays disabled until the required fields are filled.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-06 — Choose an amount to support the platform

![Choose an amount to support the platform](assets/web/UAT-WEB-06.png)

1. Read the giving page title.
2. Pick a fixed amount.
3. Type a custom amount.
4. Read the give action below the card fields.

**Pass if:** Fixed amounts and a custom amount are offered, the card fields appear with the chosen amount, and the give action is enabled only with a valid amount.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-07 — Read the legal pages

![Read the legal pages](assets/web/UAT-WEB-07.png)

1. Read the page title and the last updated date.
2. Open the terms section.
3. Open the cookie section.

**Pass if:** The three legal documents open from the same page and each shows its own content with the same last updated date.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-08 — Open the general daily prayer

![Open the general daily prayer](assets/web/UAT-WEB-08.png)

1. Read the page title.
2. Read the sending rule under the title.
3. Read the empty state when no prayer is published.

**Pass if:** The page explains that one prayer is sent daily and shows an honest empty state instead of a blank card when nothing is published.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-09 — Read a church page as a visitor

![Read a church page as a visitor](assets/web/UAT-WEB-09.png)

1. Read the church name and the location line.
2. Open the map directions.
3. Read the denomination badge under the name.

**Pass if:** The church page opens without signing in and shows identity, its denomination badge and a working directions action, with the services and prayer list sections further down the page.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Signed-in member area

#### UAT-WEB-10 — Read the member home feed

![Read the member home feed](assets/web/UAT-WEB-10.png)

1. Read the greeting and the featured prayer block.
2. Read the daily prayer entry.
3. Use the Find Churches action on the page.

**Pass if:** The home feed greets the signed-in member, shows the featured prayer and the daily prayer entry, and Find Churches leads to the directory.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-11 — Browse the church directory

![Browse the church directory](assets/web/UAT-WEB-11.png)

1. Read the directory title.
2. Type a church name in the search field.
3. Read the featured congregations block.

**Pass if:** The directory lists churches with search and filters, and typing a name narrows the list without reloading the page.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-12 — Read a church's prayer list

![Read a church's prayer list](assets/web/UAT-WEB-12.png)

1. Read the prayer list title.
2. Open the first prayer card.

**Pass if:** The church prayer list opens from the member area and each card leads to that prayer's page.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-13 — Read a prayer with its audio

![Read a prayer with its audio](assets/web/UAT-WEB-13.png)

1. Read the prayer title and the audio line.
2. Read the introductions section.
3. Read the related prayers block.

**Pass if:** The prayer page shows the title, the audio length and player, and the introduction and prayer sections in order.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-14 — Read my profile details

![Read my profile details](assets/web/UAT-WEB-14.png)

1. Read the member name and the profile heading.
2. Read the membership line under the name.
3. Read the assigned chaplain block.

**Pass if:** The profile shows the member identity, the verification status and the chaplain assignment, and every profile section is reachable from the left menu.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-15 — Read my church affiliations

![Read my church affiliations](assets/web/UAT-WEB-15.png)

1. Read the affiliations heading.
2. Read the affiliated church card.
3. Open the church page from the card.

**Pass if:** Every affiliated church is listed with its name, and the card opens the public church page.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-16 — Set my notification preferences

![Set my notification preferences](assets/web/UAT-WEB-16.png)

1. Read the preferences heading.
2. Read the explanation under it.
3. Read the daily prayer switch.

**Pass if:** The preferences page lists each notification type with its switch, and the explanation says what each group covers.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-17 — Read my privacy and data settings

![Read my privacy and data settings](assets/web/UAT-WEB-17.png)

1. Read the privacy page heading.
2. Read the protection note.

**Pass if:** The page explains what is stored, who can read pastoral notes, and how a member asks for deletion.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-WEB-18 — Sign out of the website

![Sign out of the website](assets/web/UAT-WEB-18.png)

1. Open the account menu in the header.
2. Read the sign-out entry in the menu.

**Pass if:** The account menu offers a single sign-out entry, and choosing it returns the visitor to the public landing page with no member data on screen.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Known limitations

- Giving stops at the card form: the Stripe test payment is not exercised here, so no donation result
  check exists in this book.
- Registration covers the identity step only. Email verification and the welcome setup flow need a
  mailbox, so they are not checked here.
- The general daily prayer queue is empty in the demo database; that check verifies the honest empty
  state.
- Every screenshot shows a single language; the language selector is visible in the header but no second
  language is loaded in this build.
- Screenshots come from the local demo database, so names, counts and dates differ from production.

## Suggested run order

1. Visiting the public site, items 01 to 09 — about 15 minutes, no account needed. Do this signed out.
2. Signed-in member area, items 10 to 18 — about 15 minutes, signed in as the member account.

One full pass takes roughly 30 minutes including the two account states.

## Sign-off

| Field     | Value                                         |
| --------- | --------------------------------------------- |
| Tester    |                                               |
| Role      |                                               |
| Date      |                                               |
| Build     |                                               |
| Verdict   | ☐ accepted ☐ accepted with defects ☐ rejected |
| Signature |                                               |

## Result log

| ID         | Tester | Date | Pass/Fail | Notes |
| ---------- | ------ | ---- | --------- | ----- |
| UAT-WEB-01 |        |      |           |       |
| UAT-WEB-02 |        |      |           |       |
| UAT-WEB-03 |        |      |           |       |
| UAT-WEB-04 |        |      |           |       |
| UAT-WEB-05 |        |      |           |       |
| UAT-WEB-06 |        |      |           |       |
| UAT-WEB-07 |        |      |           |       |
| UAT-WEB-08 |        |      |           |       |
| UAT-WEB-09 |        |      |           |       |
| UAT-WEB-10 |        |      |           |       |
| UAT-WEB-11 |        |      |           |       |
| UAT-WEB-12 |        |      |           |       |
| UAT-WEB-13 |        |      |           |       |
| UAT-WEB-14 |        |      |           |       |
| UAT-WEB-15 |        |      |           |       |
| UAT-WEB-16 |        |      |           |       |
| UAT-WEB-17 |        |      |           |       |
| UAT-WEB-18 |        |      |           |       |
