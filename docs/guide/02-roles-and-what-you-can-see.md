# 02. Roles and what you can see

> Part of: Admin Guidebook v1.0

## What this page is for

Every staff account has one role. The role decides which part of the organization you can open, which data you can read, and which buttons work. This chapter shows the ten roles that ship with the platform and the rule behind the menus: **the sidebar shows only what your role can use, and the data inside it is limited the same way.**

## Who can use it

| Role        | Uses this chapter to                                      |
| ----------- | --------------------------------------------------------- |
| All staff   | Understand why a menu entry or a button is missing        |
| Super admin | Decide which role to give a staff member (chapter 12)     |
| Area admin  | Confirm which staff roles you may create inside your area |

## Before you start

- Sign in first (chapter 01).
- Know your own role. It is shown next to your name in the header, for example `Church Admin` or `Administrator`.
- A role is always tied to an organization node: a church, a deanery, a diocese, a country, or the global root.

## Step by step

### Step 1 — Understand the three levels of reach

| Level             | What it means                                              | Example roles                           |
| ----------------- | ---------------------------------------------------------- | --------------------------------------- |
| Own work          | You see only records you created or submitted              | Pastor                                  |
| One church        | You run every feature of the church bound to your account  | Church admin                            |
| An area or global | You run everything inside your node, or the whole platform | Deanery, diocese, country, global admin |

The level is enforced on the server, not only by hiding menus. Typing the address of a record outside your level returns a "not found" or "no access" answer.

### Step 2 — Compare the main roles

| Role (system name)                                       | What the person can do                                                                                                                                                                                                                                               |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Customer (`prayer_user`)                                 | Use the mobile app and the public website. No dashboard access.                                                                                                                                                                                                      |
| Pastor (`prayer_pastor`)                                 | My Prayers: create, edit and delete only their own prayers. My Voice: submit and track their own voice samples. Generate audio for their own prayer. Read the pastor list needed by the prayer form.                                                                 |
| Church admin (`prayer_church_admin`)                     | Everything inside one church: profile, pastors, prayers (including delete), text review, audio generation, publication, events, announcements, service times, requests, donations, numbers, media. No staff accounts, no church create/delete, no platform settings. |
| Deanery admin (`prayer_deanery_admin`)                   | The church admin work for every church in the deanery, plus staff accounts below their level and the church lifecycle. Cannot grant a role above their own level.                                                                                                    |
| Diocese admin (`prayer_diocese_admin`)                   | The same work for every church in the diocese.                                                                                                                                                                                                                       |
| Country admin (`prayer_country_admin`)                   | The same work for every church in the country.                                                                                                                                                                                                                       |
| Global admin (`prayer_global_admin`)                     | The whole platform: every node, every church, every staff account, and platform settings.                                                                                                                                                                            |
| Super admin (`administrator`)                            | Everything the global admin can do, plus role and permission definitions.                                                                                                                                                                                            |
| Request reader (`prayer_request_reader`)                 | Read standard prayer requests for the bound church.                                                                                                                                                                                                                  |
| Private request reader (`prayer_private_request_reader`) | Read standard and private prayer requests for the bound church.                                                                                                                                                                                                      |

### Step 3 — Know what stays super-admin only

These actions are never available to a church or area admin:

| Area                      | Examples                                                     |
| ------------------------- | ------------------------------------------------------------ |
| Role definitions          | Creating a custom role, changing a built-in role             |
| Organization hierarchy    | Creating or moving countries, dioceses, deaneries            |
| Platform settings         | Countries and languages, general prayers, notification rules |
| Built-in role permissions | The ten shipped roles are read-only; the seed is the source  |

Area admins can read the hierarchy and the role list so the staff form can show a node picker and a role picker. They cannot change either.

### Step 4 — Read an empty table correctly

| What you see                             | What it means                                                       |
| ---------------------------------------- | ------------------------------------------------------------------- |
| The menu opens, the table says "No data" | You have no records in your scope, or no permission for that data   |
| A menu entry is missing                  | Your role is not allowed that page                                  |
| "You don't have access to that church."  | The church exists, but your role is not bound to it                 |
| A button is missing                      | Your role is not allowed that action                                |
| A page shows only counters with `—`      | No church is selected yet; open one from **Churches → My Churches** |

## Fields explained

| Field                     | What it means                                                                        | Required               |
| ------------------------- | ------------------------------------------------------------------------------------ | ---------------------- |
| Role                      | The single role assigned to a staff account                                          | Yes                    |
| Jurisdiction              | The org node a staff account is bound to (church, deanery, diocese, country, global) | Yes                    |
| Permitted modules         | Per-account toggles on top of the role (chapter 12)                                  | No                     |
| Sensitive-data permission | Extra grant needed to read private requests                                          | Only for request staff |

## What changes on the website

Nothing. Roles only change what **staff** see. A visitor always sees the same public pages.

One indirect effect is worth knowing: when a role has no permission to publish, nothing reaches the website even if the record is saved as a draft. The publish step is always a separate action (chapters 06 and 08).

## Common problems

| Symptom                                      | Cause                                    | Fix                                                           |
| -------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------- |
| "You don't have access to that church."      | Your role is not bound to that church    | Ask a super admin or area admin to change your jurisdiction   |
| A pastor sees other people's prayers         | The account still holds an old role      | Ask an admin to re-apply the pastor role, then sign in again  |
| Private requests are missing from the list   | Your role reads standard requests only   | A super admin must give the private role or the private grant |
| Central pages show empty counters            | Your account has no scope over that node | Normal for church-level roles                                 |
| You type a page address your role cannot use | The page belongs to another role         | You are sent back to the dashboard with a short notice        |

Next: [03. My churches](03-my-churches.md)
