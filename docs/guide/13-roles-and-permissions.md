# 13. Roles and permissions

> Part of: Admin Guidebook v1.0

## What this page is for

A role is a named set of permissions. This page lists the roles, shows the full permission tree of one role, and lets a super admin create a custom role. The platform ships 85 permissions grouped into 33 subjects.

The ten shipped roles are **read-only**. They come from the platform seed, so the screen shows their permissions but does not let you change them. A new custom role stays fully editable.

## Who can use it

| Role          | Can do                                                              |
| ------------- | ------------------------------------------------------------------- |
| Super admin   | Read roles, create custom roles, change a custom role's permissions |
| Everyone else | No access to this page                                              |

## Before you start

- Read chapter 02 first: a role is what the staff list assigns to a person.
- A built-in role cannot be changed here. If a shipped role does not fit, create a custom role and assign that instead.
- Changing a custom role affects **every** account that holds it.

## Step by step

### Step 1 — Read the role list

Go to **User Management → Roles**.

![Role list with the Create Role button and ten system roles](assets/13-roles/01-role-list.png)

1. Columns: **No., Name, Type, Actions**.
2. Every shipped role has type `SYSTEM`: `prayer_user`, `prayer_private_request_reader`, `prayer_request_reader`, `prayer_pastor`, `prayer_church_admin`, `prayer_deanery_admin`, `prayer_diocese_admin`, `prayer_country_admin`, `prayer_global_admin`, `administrator`.
3. Press **Create Role** to add your own. A custom role has type `USER` and is editable.
4. A built-in role opens in read-only mode: the name, type and permission toggles are disabled, and there is no Submit button.

### Step 2 — Open one role's permissions

Press a role to open its detail.

![Role detail with the permission tree of subjects and ON/OFF toggles](assets/13-roles/02-role-permissions.png)

1. **Name** and **Type** are shown at the top (`System` for built-in roles).
2. **Role Access Control** lists every subject, for example **Master Data**, **User Management**, **User Management Role**, **User Management User**, **Prayer Church**, **Prayer Church Lifecycle**, **Prayer Pastor**, **Prayer Service Time**, **Prayer Org Node**, **Prayer Prayer**, **Prayer Prayer Review**, **Prayer Prayer Publication**, **Prayer Event**, **Prayer Announcement**.
3. Under each subject you see the actions that exist for it — `Read Any`, `Create Any`, `Update Any`, `Delete Any`, and the own-work versions `Read Own`, `Create Own`, `Update Own`, `Delete Own` — each with an **ON / OFF** toggle.
4. For a custom role, change what you need and save. For a built-in role the toggles are read-only.

### Step 3 — Create a role

Press **Create Role** on the list page.

![Create Role form with name, type and status fields](assets/13-roles/03-role-create.png)

1. Type a **Name** that says what the role is for, for example `prayer_content_editor`.
2. Set the **Type** and the **status** from the dropdowns.
3. Press **Submit**.
4. Open the new role and switch on the permissions it needs.

### Step 4 — Use a role safely

| Situation                             | Recommendation                                                                |
| ------------------------------------- | ----------------------------------------------------------------------------- |
| One person needs one extra permission | Give the module grant on the account (chapter 12) instead of editing the role |
| A whole team needs the same rights    | Create a custom role and assign it                                            |
| A shipped role does not fit           | Create a custom role; do not expect the built-in role to change               |
| A role is no longer used              | Leave it; deleting a role changes history for old accounts                    |

## Fields explained

| Field    | What it means                                                                   | Required |
| -------- | ------------------------------------------------------------------------------- | -------- |
| Name     | Machine-readable role name                                                      | Yes      |
| Type     | SYSTEM for built-in roles (read-only), USER for custom roles (editable)         | Yes      |
| Status   | Whether the role can be assigned                                                | Yes      |
| Subject  | The area the permission belongs to (`Prayer Prayer`, `User Management User`, …) | —        |
| Action   | `Read Any`, `Create Any`, `Update Any`, `Delete Any`, and `… Own` for own work  | —        |
| ON / OFF | Whether the role holds that permission                                          | —        |

## What changes on the website

Nothing directly. Permissions decide what staff can do, and only approved publishes reach the public pages.

| Permission                               | Visible effect                                                                            |
| ---------------------------------------- | ----------------------------------------------------------------------------------------- |
| `Prayer Prayer Publication → Update Any` | Without it, a staff member cannot publish a prayer, so nothing new appears on the website |
| `Prayer Church → Update Any`             | Without it, the public church profile cannot be edited                                    |
| `User Management → Read Any`             | Only affects the dashboard                                                                |

## Common problems

| Symptom                         | Cause                                     | Fix                                                         |
| ------------------------------- | ----------------------------------------- | ----------------------------------------------------------- |
| A staff member cannot publish   | The role lacks the publication permission | Add it to a custom role, or grant the module on the account |
| Toggles reset after reload      | The change was not saved                  | Save the role detail, then reload to confirm                |
| A new role shows no permissions | Custom roles start empty                  | Open the role and switch on what it needs                   |
| Cannot edit a built-in role     | Built-in roles are read-only by design    | Create a custom role instead                                |

Next: [14. Customers](14-customers.md)
