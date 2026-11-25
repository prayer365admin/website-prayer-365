# Prayer365 Dashboard — UAT Guide

| Field      | Value                                           |
| ---------- | ----------------------------------------------- |
| Document   | Prayer365 Dashboard — UAT Guide · 25 test items |
| Version    | 1.0                                             |
| Date       | 24 November 2026                                |
| Author     | Hermes Agent                                    |
| Approver   | [TBD]                                           |
| Applies to | local dev build, branch release/v1.0.0          |
| Test site  | http://localhost:3000 (local demo database)     |
| Status     | Draft for review                                |

## About this guide

Twenty-five checks for the Prayer365 admin dashboard, one per screen and action, in the order a tester
would walk them. Every check carries a picture of the screen with the controls numbered.

What is in it: staff sign-in, the church chooser and church overview, the church profile, prayers,
prayer and pastoral requests, events, announcements, the donations report, the central administration
pages, voice profiles, staff and roles, and the customer list.

What is not in it: no technical annex, no API checks, no mobile app checks. Email delivery, Stripe
payment capture and AI audio generation are covered elsewhere.

## Before you start

- Site: `http://localhost:3000`, started with `bun dev` against the local demo database.
- Accounts: one per role, all with the same test password held by the test lead.
  Administrator `admin@catatia.com` · Church administrator `prayer_church_admin@example.com` ·
  Request reader `prayer_private_request_reader@example.com` · Pastor `prayer_pastor@example.com`.
- Data that must exist: five churches, one with prayers, events and announcements (Tallinn Demo Church),
  four donations, ten staff accounts, ten roles.
- Browser: Chrome or Safari, window at 1440×900 or larger.

## How to read a test item

Each check starts with its ID and what you do, then the picture. The red numbers on the picture are the
same numbers as the steps. Steps describe what you click and what should appear. The last two lines are
the pass condition and the result box you tick when you run the check.

## Staff sign-in and access

#### UAT-ADM-03 — Reject a wrong staff password

![Reject a wrong staff password](assets/admin/UAT-ADM-03.png)

1. Type the staff email in the first field.
2. Type a wrong password in the second field.
3. Click the sign-in button.
4. Read the error message above the form.

**Pass if:** You stay on the staff sign-in page and a clear error message says the email or password is wrong.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-01 — Sign in to the admin suite as an administrator

![Sign in to the admin suite as an administrator](assets/admin/UAT-ADM-01.png)

1. Open the staff sign-in page and read the title.
2. Type the administrator email in the first field.
3. Type the password in the second field.
4. Click the sign-in button.

**Pass if:** The dashboard opens, the sidebar shows every group, and the account menu shows the administrator name.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-04 — Sign out from the account menu

![Sign out from the account menu](assets/admin/UAT-ADM-04.png)

1. Open the account menu at the top right.
2. Choose Logout to end the session.

**Pass if:** You land back on the staff sign-in page and the dashboard no longer opens without signing in.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-02 — A church administrator lands on their own church

![A church administrator lands on their own church](assets/admin/UAT-ADM-02.png)

1. Sign in as the church administrator and open My Churches.
2. Read the church name and the role in the top bar.
3. Check the three counters under the name.

**Pass if:** The dashboard opens directly on the assigned church, with no church chooser and no other church visible.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Prayers

#### UAT-ADM-20 — Read the prayer list and its two tabs

![Read the prayer list and its two tabs](assets/admin/UAT-ADM-20.png)

1. Open Prayers from the church sidebar.
2. Read the empty message on the Current / Upcoming tab.
3. Click Published archive to see the prayers already live.

**Pass if:** The Current / Upcoming tab says there is no data and the Published archive tab lists the published prayers with an Open action.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-21 — Open a published prayer and read its details

![Open a published prayer and read its details](assets/admin/UAT-ADM-21.png)

1. Click Published archive on the Prayers page.
2. Read the first row: number, title, publish date and status.
3. Click Open on that row to read the prayer.

**Pass if:** The prayer detail opens with the full text, its language and its publication state, and the back link returns to the list.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-22 — Start a new prayer

![Start a new prayer](assets/admin/UAT-ADM-22.png)

1. Click New Prayer on the Prayers page, then type a title in the first field.
2. Open the Audio & Publication block and read its options.
3. Save the prayer with the Save action.

**Pass if:** The form opens with the title field, the audio and publication block and a Save action, and saving adds the prayer to the list.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Prayer and pastoral requests

#### UAT-ADM-30 — Read the request list as a request reader

![Read the request list as a request reader](assets/admin/UAT-ADM-30.png)

1. Open Requests for the church.
2. Read the two classification tabs.
3. Check the filters above the table.

**Pass if:** Both classification tabs are present, the table lists requests with subject, classification and received date, and the filters narrow the list.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-31 — Open one request and read the sender details

![Open one request and read the sender details](assets/admin/UAT-ADM-31.png)

1. Open Requests and stay on the Prayer requests tab.
2. Read the first data row: subject, classification and received date.
3. Click the row action to open the request.

**Pass if:** The request detail shows the message, the sender and the received date, and nothing the reader's role is not allowed to see appears.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Events and announcements

#### UAT-ADM-40 — Review the events of a church

![Review the events of a church](assets/admin/UAT-ADM-40.png)

1. Open Events from the church sidebar.
2. Read the category and registration filters.
3. Read the first event row: category, title, start and location.

**Pass if:** The events table lists the church's events with category, start time and location, and the filters sit above the table.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-41 — Review the announcements of a church

![Review the announcements of a church](assets/admin/UAT-ADM-41.png)

1. Open Announcements from the church sidebar.
2. Read the status filter above the table.
3. Read the first announcement row: title, status and published date.

**Pass if:** The announcements table shows each announcement with its status and published date, and Create announcement is offered to the church administrator.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Churches and profile

#### UAT-ADM-12 — Edit the church profile

![Edit the church profile](assets/admin/UAT-ADM-12.png)

1. Open the church profile from the overview and read the first block.
2. Read the Location & Contact block under it.
3. Add a service time with the block button.
4. Save at the bottom of the page.

**Pass if:** The form saves and the overview shows the changed church name or service time after a reload.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-10 — Find a church in the church chooser

![Find a church in the church chooser](assets/admin/UAT-ADM-10.png)

1. Open My Churches from the sidebar.
2. Read the location and status filters.
3. Read a church entry and its Open action.
4. Type a church name to narrow the list.

**Pass if:** The list narrows to the typed church, each row shows location, approval status and an Open action.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-11 — Read the church overview

![Read the church overview](assets/admin/UAT-ADM-11.png)

1. Open a church from My Churches.
2. Read the three counters under the church name.
3. Read the Today's Prayer card.
4. Open the events list from the overview card.

**Pass if:** The overview shows the church identity, the counters, the current prayer and one card per area, each opening its page.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Voice profiles

#### UAT-ADM-71 — Check the My Voice page for a pastor without a church

![Check the My Voice page for a pastor without a church](assets/admin/UAT-ADM-71.png)

1. Open My Voice from the sidebar.
2. Read the empty state of the submission list.
3. Read the submission status card.
4. Read the Add new voice action.

**Pass if:** The page explains that a pastor must be assigned to a church before submitting, and the submission status shows nothing submitted.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-70 — Read the AI voice profile queue

![Read the AI voice profile queue](assets/admin/UAT-ADM-70.png)

1. Open Central then Voice Profiles.
2. Read the two tabs.
3. Read the search field above the table.

**Pass if:** Both review tabs are present, the table lists pastor, church and submitted samples, and an empty queue says so instead of showing blank rows.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Donations

#### UAT-ADM-50 — Read the donations report for a period

![Read the donations report for a period](assets/admin/UAT-ADM-50.png)

1. Open Donations from the sidebar.
2. Read the two stat cards at the top.
3. Open the Monthly Summary tab.
4. Read the currency filter.

**Pass if:** The report shows the confirmed amount and count for the chosen period, keeps each currency separate, and the Monthly Summary tab shows a month by month table.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Central administration

#### UAT-ADM-60 — Read the central overview

![Read the central overview](assets/admin/UAT-ADM-60.png)

1. Open Central then Overview.
2. Read the four review counters.
3. Read the Navigate to shortcuts.

**Pass if:** The page shows the church count, the approval, voice and prayer queues, and four shortcut cards that open their pages.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-61 — Find a church in central administration

![Find a church in central administration](assets/admin/UAT-ADM-61.png)

1. Open Central then Churches.
2. Read the status column of the first row.
3. Read the New Church action.

**Pass if:** Every church is listed with country, organization and approval status, and New Church is available to the administrator.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-62 — Read the organization structure

![Read the organization structure](assets/admin/UAT-ADM-62.png)

1. Open Central then Hierarchy.
2. Read the country and diocese nodes under the root.
3. Open a church node inside the deanery.

**Pass if:** The tree shows Global, Country, Diocese, Deanery and Church levels in order, and each church node opens its church.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-63 — Search the country registry

![Search the country registry](assets/admin/UAT-ADM-63.png)

1. Open Central then Countries.
2. Read the first rows with code and status.
3. Type a country name to narrow the table.

**Pass if:** The table lists countries with code and status, and typing a name or code narrows it without changing the order of the ID column.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-64 — Read the general prayer queue

![Read the general prayer queue](assets/admin/UAT-ADM-64.png)

1. Open Central then Prayers.
2. Read the sending rule under the title.
3. Check the empty state or the first row.
4. Read the New Prayer action.

**Pass if:** The page states when the daily prayer is sent, shows the queue or an honest empty state, and offers New Prayer.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Staff and roles

#### UAT-ADM-80 — Read the staff list

![Read the staff list](assets/admin/UAT-ADM-80.png)

1. Open Users under User Management.
2. Read the role filter.
3. Read the first staff row: name, role and status.
4. Read the search field.

**Pass if:** The table lists staff with role, jurisdictions and last activity, and Add Staff Member is available to the administrator.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

#### UAT-ADM-81 — Read the role list

![Read the role list](assets/admin/UAT-ADM-81.png)

1. Open Roles under User Management.
2. Read the first rows: number, name and type.
3. Read the action column of a system role.

**Pass if:** Every role is listed with its name and type, system roles are marked as such, and Create Role is offered only where the administrator may use it.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Customers

#### UAT-ADM-90 — Read the customer list

![Read the customer list](assets/admin/UAT-ADM-90.png)

1. Open Customers from the sidebar.
2. Read the columns of the table.
3. Read the first customer row.
4. Search for a customer by email.

**Pass if:** The table lists registered customers with type, login method, status and last activity, and the search narrows it by name or email.

**Result:** ☐ not tested ✔ pass ✘ fail — defect #____
**Notes:**

## Known limitations

- `/dashboard/regions/<region>` and `/dashboard/churches/<church>/analytics` are placeholders in this
  build: they show only the page title, so they carry no checks here and are marked not applicable.
- The church administrator cannot open Requests without request access; the request checks use the
  request reader account and say so in Before you start.
- The donations report is limited to platform administrators; a church administrator sees the
  restricted notice instead.
- The voice profile queue, the general prayer queue and some tables are empty in the demo database.
  Those checks verify the honest empty state, not rows.
- Screenshots come from the local demo database, so names, counts and dates differ from production.

## Suggested run order

1. Staff sign-in and access, items 01 to 04 — about 6 minutes. Everything else needs a session.
2. Churches and profile, items 10 to 12 — about 7 minutes, using the administrator and the church
   administrator accounts.
3. Prayers, items 20 to 22 — about 8 minutes, church administrator.
4. Prayer and pastoral requests, items 30 to 31 — about 5 minutes, request reader account.
5. Events and announcements, items 40 to 41 — about 5 minutes, church administrator.
6. Donations, item 50 — about 4 minutes, administrator.
7. Central administration, items 60 to 64 — about 10 minutes, administrator.
8. Voice profiles, items 70 and 71 — about 5 minutes, administrator then pastor.
9. Staff and roles, items 80 to 81 — about 5 minutes, administrator.
10. Customers, item 90 — about 4 minutes, administrator.

One full pass takes roughly 70 minutes including sign-in switches between accounts.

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
| UAT-ADM-03 |        |      |           |       |
| UAT-ADM-01 |        |      |           |       |
| UAT-ADM-04 |        |      |           |       |
| UAT-ADM-02 |        |      |           |       |
| UAT-ADM-20 |        |      |           |       |
| UAT-ADM-21 |        |      |           |       |
| UAT-ADM-22 |        |      |           |       |
| UAT-ADM-30 |        |      |           |       |
| UAT-ADM-31 |        |      |           |       |
| UAT-ADM-40 |        |      |           |       |
| UAT-ADM-41 |        |      |           |       |
| UAT-ADM-12 |        |      |           |       |
| UAT-ADM-10 |        |      |           |       |
| UAT-ADM-11 |        |      |           |       |
| UAT-ADM-71 |        |      |           |       |
| UAT-ADM-70 |        |      |           |       |
| UAT-ADM-50 |        |      |           |       |
| UAT-ADM-60 |        |      |           |       |
| UAT-ADM-61 |        |      |           |       |
| UAT-ADM-62 |        |      |           |       |
| UAT-ADM-63 |        |      |           |       |
| UAT-ADM-64 |        |      |           |       |
| UAT-ADM-80 |        |      |           |       |
| UAT-ADM-81 |        |      |           |       |
| UAT-ADM-90 |        |      |           |       |
