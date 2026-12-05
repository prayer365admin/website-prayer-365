# 06. Prayers, My Prayers and Audio

> Part of: Admin Guidebook v1.0

## What this page is for

A prayer is the core content of the product: a title, a text, and an audio recording in the pastor's own voice. This chapter takes one prayer from new to published, including the review and audio-approval steps that must happen before it can be heard. It also covers **My Prayers**, the smaller workspace a pastor uses for their own prayers, and the delete action.

## Who can use it

| Role                  | Can do                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------ |
| Church admin          | Create, edit and delete prayers, request audio, approve, publish                           |
| Pastor                | My Prayers only: create, edit and delete their own prayers, generate audio; cannot publish |
| Central / super admin | Same actions inside their scope, plus the cross-church list (chapter 18)                   |

## Before you start

- The church must have a pastor with a **READY** voice profile. Without it the audio step cannot run (chapter 19).
- Open the church, then **Prayers** in the church menu. A pastor starts from **My Prayers** instead (Step 1).
- Have the final prayer text ready. The text is reviewed before the audio is generated.

## Step by step

### Step 1 — Pastors: open My Prayers

A pastor does not open the church list. The sidebar entry **My Prayers** shows only the prayers that pastor wrote, in the church they are assigned to.

1. Press **My Prayers** in the sidebar.
2. The table has the same columns as the church prayer list: **No., Title, Publication information, Action**.
3. Press **New Prayer** to write a prayer. The church is filled from your assignment; there is no church picker.
4. If the account has no church assignment, the page shows an empty state. Ask an admin to bind the pastor to a church first (chapter 12).
5. A pastor sees no other pastor's prayers here, and cannot publish. An admin reviews and publishes the prayer from the church list.

### Step 2 — Open the prayer list

![Prayer list with the New Prayer button and the two tabs](assets/06-prayers/01-prayer-list.png)

1. **Current / Upcoming** holds prayers that are published today or scheduled for later.
2. **Published archive** holds prayers whose publication date has passed.
3. Press **New Prayer** to start a new one.

### Step 3 — Create the prayer

![New prayer page with the title, text and audio tabs](assets/06-prayers/02-new-prayer.png)

1. Fill **Title**.
2. Optionally upload a **Featured image**.
3. Write the **Introduction** — one or two lines shown above the prayer.
4. Choose the **Pastor** who will speak the prayer.
5. Choose the **Content language**.
6. Write or paste the **Full prayer text**. The editor keeps the formatting; the field is required before saving.
7. Press **Save text**.

### Step 4 — Find the prayer again

![Published archive tab with four published prayers](assets/06-prayers/03-published-archive.png)

1. Published prayers move to **Published archive** once their date passes.
2. Each row shows number, title, publication information and an **Open** action.
3. Press **Open** to edit.

### Step 5 — Review and correct the text

![Prayer text tab with title, pastor, language and the prayer text](assets/06-prayers/04-prayer-text.png)

1. Read the text once more; a typo would be read aloud by the voice model.
2. Change what you need, then press **Save text**.

### Step 6 — Generate and approve the audio

Open the **Audio & Publication** tab.

![Audio and publication tab with generation, audio review and publication blocks](assets/06-prayers/05-audio-publication.png)

1. **Audio generation → Review text** must show **Approved**. If it does not, press **View reviewed text** and approve the text first.
2. **Pastor voice** must show **Verified**.
3. Press **Generate audio** and wait for the player to appear under **Audio Review → Generated prayer audio**.
4. Listen once. Approve the audio.
5. Under **Publication**, choose **Publication date** and **Time**, check the **Time zone**, then press **Schedule publication** or **Publish now**.

### Step 7 — Understand the published state

When a prayer is live, the tab shows:

| Label                                                                      | Meaning                                                            |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| State: Published                                                           | The prayer is visible to visitors                                  |
| Audio approved.                                                            | The audio is the one being served                                  |
| Published 24 Oct 2026 08:10                                                | When it went live, in the church time zone                         |
| This version is already published. Edit the text to publish a new version. | A published version is locked; a text change creates a new version |

### Step 8 — Delete a prayer

The prayer table now has a **Delete** action next to **Open**. It is shown only when your role allows deleting prayers.

1. Press **Delete** on the row.
2. Read the confirmation. For a published prayer it explains that the prayer leaves the public page first; for a draft it says the action cannot be undone.
3. Press **Delete** again to confirm, or **Cancel** to keep the prayer.

Deleting removes the prayer, its versions and its audio link. It cannot be undone. A church admin can delete any prayer in the church; a pastor can delete only a prayer they wrote.

## Fields explained

| Field                             | What it means                               | Required       |
| --------------------------------- | ------------------------------------------- | -------------- |
| Title                             | Public prayer title                         | Yes            |
| Featured image                    | Card image on the prayer lists              | No             |
| Introduction                      | Short subtitle above the prayer             | No             |
| Pastor                            | The voice that speaks the prayer            | Yes for audio  |
| Content language                  | Language of the text and the audio          | Yes            |
| Full prayer text                  | The prayer itself; supports rich formatting | Yes            |
| Review text / Approved            | Staff review gate before audio              | Yes for audio  |
| Pastor voice / Verified           | Voice profile state                         | Yes for audio  |
| Publication date, Time, Time zone | When the prayer goes live                   | Yes to publish |
| Schedule publication              | Saves a future publication moment           | No             |
| Publish now                       | Publishes immediately                       | No             |

## What changes on the website

| Action                     | Public result                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| Prayer published           | Appears in **Prayer Lists** on `/churches/<slug>`, on `/prayers`, and on its own page `/prayers/<slug>`   |
| Audio approved             | The player on `/prayers/<slug>` plays in the pastor's voice                                               |
| Scheduled prayer           | Appears when the scheduled moment arrives, not before                                                     |
| Text edit after publishing | Creates a new version; the public page keeps serving the published one until the new version is published |
| Unpublished draft          | Nothing public                                                                                            |
| Prayer deleted             | The page and its audio stop being served; the prayer disappears from the public lists                     |

Verified on the demo data: the public prayer page shows the audio player with a reachable audio file, and the church page lists the same four prayers.

## Common problems

| Symptom                                             | Cause                                                   | Fix                                                     |
| --------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------- |
| **Generate audio** does nothing                     | Voice profile is not READY, or the text is not approved | Finish chapter 19 for the voice; approve the text first |
| Audio player stays at 0:00                          | Audio not approved yet, or still generating             | Wait for the player to load, then approve the audio     |
| "Full prayer text is required."                     | The text field is empty                                 | Paste the text and press **Save text**                  |
| Prayer missing from the website                     | Not published (draft or scheduled)                      | Publish it, or check the scheduled date                 |
| Editing a published prayer changed nothing publicly | A published version is locked                           | Save the new text, then publish the new version         |
| No **Delete** action on a row                       | Your role cannot delete prayers                         | Ask a church admin, or the pastor who wrote it          |
| **New Prayer** is missing in My Prayers             | The account has no church assignment                    | Bind the pastor to a church (chapter 12)                |

Next: [07. Events](07-events.md)
