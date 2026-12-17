import { z } from 'zod'
import { SITE_LOCALES } from '@/config/site-locale'
import { MobileGeneralPrayerSchema } from '@/models/general-prayer'

/*
 * Mobile shared backend DTOs (SPEC §8.4 / Tasks 39-43).
 *
 * - Discovery/public content is served ONLY for APPROVED churches and ONLY
 *   published/published content. Draft/current prayer snapshots, un-approved
 *   audio, suspended/archived churches are never exposed.
 * - Private fields (approved_by, approved_at, payment/balance) never appear
 *   in any output schema.
 * - Registered OpenAPI schemas are plain z.object (no .refine wrappers) so
 *   the openapi registry can embed them; cross-field rules (e.g. "subject
 *   required for prayer") are enforced in the controller, not the schema.
 */

// ---------------------------------------------------------------------------
// Public church discovery / profile (Task 39)
// ---------------------------------------------------------------------------

export const MobileCoordinatesSchema = z
  .object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })
  .strict()

export const MobilePublicAddressSchema = z
  .object({
    line1: z.string(),
    line2: z.string().nullable(),
    city: z.string(),
    postalCode: z.string().nullable(),
    countryCode: z.string(),
  })
  .strict()

export const MobilePublicContactsSchema = z
  .object({
    email: z.string().nullable(),
    phone: z.string().nullable(),
  })
  .strict()

export const MobileSocialLinkSchema = z.object({ label: z.string(), url: z.string() }).strict()

/* `localTime` is a CHURCH WALL CLOCK (HH:MM) in `MobilePublicChurch.timezone`, not a UTC instant.
 * The `service_times.local_time` column is a PostgreSQL TIME; it is stored on a fixed 1970-01-01
 * UTC reference date (providers/service-time.tsx) so the wall clock survives round-trips. Clients
 * localize for display. */
export const MobileServiceTimeSchema = z
  .object({
    weekday: z.number().int().min(1).max(7), // 1 = Monday … 7 = Sunday
    localTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'localTime must be HH:MM (church wall clock)'),
    label: z.string().nullable(),
    languageCode: z.string().nullable(),
  })
  .strict()

/** Public summary row in discovery lists. */
export const MobileChurchSummarySchema = z.object({
  id: z.string(),
  slug: z.string().optional(),
  name: z.string(),
  denomination: z.string().nullable(),
  /** Worship-style / highlight pill on directory cards; null hides the pill. */
  churchStyle: z.string().nullable().optional(),
  city: z.string().nullable(),
  coverAssetId: z.string().nullable(),
  coverUrl: z.string().nullable(),
  distanceKm: z.number().nullable(),
  /** MB-11 — marker position; null when the church has none (both lat+lng or neither). */
  coordinates: MobileCoordinatesSchema.nullable(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  addressLine1: z.string().nullable().optional(),
  /** Card subtitle right segment (e.g. "Old Town"); church address line2. */
  district: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  pastorName: z.string().nullable().optional(),
  serviceTimes: z.string().nullable().optional(),
  /** ISO 639-1 codes the church serves in (card language pill); the list sends them so clients need no per-church profile call. */
  languageCodes: z.array(z.string()).optional(),
})

export type MobileChurchSummary = z.infer<typeof MobileChurchSummarySchema>

/** Public church profile — deliberately omits approved_by/at, status gates, payment. */
export const MobileChurchGalleryItemSchema = z.object({
  assetId: z.string(),
  url: z.string().nullable(),
  caption: z.string().nullable(),
  orderIndex: z.number(),
})

export type MobileChurchGalleryItem = z.infer<typeof MobileChurchGalleryItemSchema>

export const MobileChurchStaffSchema = z.object({
  name: z.string(),
  pastoralRole: z.string(),
  imageUrl: z.string().nullable(),
})

export type MobileChurchStaff = z.infer<typeof MobileChurchStaffSchema>

/**
 * MB-03 `DonationOptions`: the preset amounts and cadence a church accepts.
 * Stored as the church's `donation_options` JSON column; presets stay in minor
 * units so no rounding is introduced until display.
 */
export const MobileDonationOptionsSchema = z.object({
  currency: z.string().trim().length(3),
  presetsMinor: z.array(z.number().int().positive()),
  monthlyEnabled: z.boolean(),
})

export type MobileDonationOptions = z.infer<typeof MobileDonationOptionsSchema>

/** Public church profile — deliberately omits approved_by/at, status gates, payment. */
export const MobilePublicChurchSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  denomination: z.string().nullable(),
  churchStyle: z.string().nullable().optional(),
  description: z.string().nullable(),
  timezone: z.string(),
  address: MobilePublicAddressSchema,
  coordinates: MobileCoordinatesSchema.nullable(),
  contacts: MobilePublicContactsSchema,
  website: z.string().nullable(),
  socialLinks: z.array(MobileSocialLinkSchema),
  coverAssetId: z.string().nullable(),
  coverUrl: z.string().nullable(),
  heroAssetId: z.string().nullable(),
  heroUrl: z.string().nullable(),
  languageCodes: z.array(z.string()),
  serviceTimes: z.array(MobileServiceTimeSchema),
  distanceKm: z.number().nullable(),
  pastorName: z.string().nullable().optional(),
  pastorRole: z.string().nullable().optional(),
  pastorImageUrl: z.string().nullable().optional(),
  gallery: z.array(MobileChurchGalleryItemSchema).optional(),
  staff: z.array(MobileChurchStaffSchema).optional(),
  deaneryName: z.string().nullable().optional(),
  donationOptions: MobileDonationOptionsSchema.optional(),
})

export type MobilePublicChurch = z.infer<typeof MobilePublicChurchSchema>

const booleanish = z.preprocess(
  (v) =>
    v === true || v === 'true' || v === '1'
      ? true
      : v === false || v === 'false' || v === '0'
        ? false
        : undefined,
  z.boolean().optional(),
)

export const MobileChurchListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
  search: z.string().trim().max(200).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radius_km: z.coerce.number().positive().max(2000).optional(),
  denomination: z.string().trim().max(100).optional(),
  language: z.string().trim().min(2).max(10).optional(),
  sunday_live_stream: booleanish.optional(),
  taize_chants: booleanish.optional(),
  youth_ministry: booleanish.optional(),
})

export type MobileChurchListQuery = z.infer<typeof MobileChurchListQuerySchema>

/** `GET /mobile/churches/pins` — the list's filters (no paging, no search): the map shows every match. */
export const MobileChurchPinsQuerySchema = MobileChurchListQuerySchema.pick({
  latitude: true,
  longitude: true,
  radius_km: true,
  denomination: true,
  language: true,
  sunday_live_stream: true,
  taize_chants: true,
  youth_ministry: true,
})

export type MobileChurchPinsQuery = z.infer<typeof MobileChurchPinsQuerySchema>

/** Smallest public projection of an approved church: enough to draw a map pin. */
export const MobileChurchPinSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string().nullable(),
  latitude: z.number(),
  longitude: z.number(),
})

export type MobileChurchPin = z.infer<typeof MobileChurchPinSchema>

// ---------------------------------------------------------------------------
// Home / me / churches / follows (Task 40)
// ---------------------------------------------------------------------------

export const MobileMeSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  locale: z.string().nullable(),
  profilePicture: z.string().nullable(),
  mainChurchId: z.string().nullable(),
  churchSetupCompletedAt: z.string().nullable().optional(),
  localeSetupCompletedAt: z.string().nullable().optional(),
  /** False for an account made with Google only: the app offers "set a password" (email link) instead of "change". */
  hasPassword: z.boolean().optional(),
  /** Linked sign-in providers ("google", "apple"): which sheet the app opens to re-confirm identity. */
  signInProviders: z.array(z.string()).optional(),
})

export type MobileMe = z.infer<typeof MobileMeSchema>

/** Optional body of DELETE /mobile/me: the reason is plain text (a preset label or the user's own words). */
export const MobileDeletionRequestSchema = z
  .object({ reason: z.string().trim().max(500).optional() })
  .strict()

export type MobileDeletionRequest = z.infer<typeof MobileDeletionRequestSchema>

/** 202 body of DELETE /mobile/me (MB-06): accepted, not erased; erased after grace_ends_at. */
export const MobileDeletionAckSchema = z.object({
  job_id: z.string(),
  state: z.string(),
  grace_ends_at: z.string(),
})

export const MobileMePatchSchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    locale: z.string().trim().max(10).nullable().optional(),
    mainChurchId: z.string().uuid().nullable().optional(),
    profilePicture: z.string().trim().url().max(2048).nullable().optional(),
  })
  .strict()

export type MobileMePatch = z.infer<typeof MobileMePatchSchema>

/**
 * POST /mobile/me/password — signed-in password change. `current_password` is required when the
 * account has a password; an account without one (Google-only) sets its first password with a
 * fresh sign-in instead (see `changeMyPassword`).
 */
export const MobileChangePasswordSchema = z
  .object({
    current_password: z.string().min(1).max(200).optional(),
    new_password: z.string().min(1).max(200),
    confirm_password: z.string().min(1).max(200),
  })
  .strict()

export type MobileChangePassword = z.infer<typeof MobileChangePasswordSchema>

/**
 * Website profile patch (WB1). The locale must be a site locale (en/et/sv/fi)
 * and cannot be cleared; the main church is optional and can be cleared with
 * null (R-07, same as mobile).
 */
export const SiteMePatchSchema = MobileMePatchSchema.extend({
  locale: z.enum(SITE_LOCALES).optional(),
  mainChurchId: z.string().uuid().nullable().optional(),
  // Setup "Skip" saves the default locale without marking the language step filled.
  localeSkipped: z.boolean().optional(),
})

export type SiteMePatch = z.infer<typeof SiteMePatchSchema>

export const MobileMyChurchSchema = z.object({
  churchId: z.string(),
  slug: z.string(),
  churchName: z.string(),
  city: z.string().nullable(),
  address: z.string().nullable(),
  /** Card fields (Manage Churches); null when the church has none. */
  denomination: z.string().nullable().optional(),
  addressLine1: z.string().nullable().optional(),
  district: z.string().nullable().optional(),
  coverAssetId: z.string().nullable(),
  coverUrl: z.string().nullable(),
  isMain: z.boolean(),
  isFollowed: z.boolean(),
})

export type MobileMyChurch = z.infer<typeof MobileMyChurchSchema>

/* MobileHomeSchema lives at the END of the "Published content" section: it references
 * MobilePublishedPrayerSchema / MobilePublicEventSchema / MobilePublicAnnouncementSchema, which are
 * declared later in this file. Referencing them here would hit the const temporal dead zone at module
 * load. */

// ---------------------------------------------------------------------------
// Published content (Tasks 41/42)
// ---------------------------------------------------------------------------

export const MobilePublishedAudioSchema = z.object({
  prayerAudioId: z.string(),
  assetId: z.string().nullable(),
  assetKey: z.string().nullable(),
  /** Public read URL (website SPEC §5.2). `assetKey` stays for the mobile client. */
  assetUrl: z.string().nullable().optional(),
  /** Playback length in seconds (generated MP3 is fixed 128 kbps, so byte size gives it); null if unknown. */
  durationSeconds: z.number().nullable().optional(),
  approvedAt: z.string(),
})

export type MobilePublishedAudio = z.infer<typeof MobilePublishedAudioSchema>

export const MobilePublishedPrayerSchema = z.object({
  id: z.string(),
  slug: z.string(),
  churchId: z.string(),
  churchName: z.string(),
  churchCoverUrl: z.string().nullable(),
  featuredAssetId: z.string().nullable(),
  featuredImageUrl: z.string().nullable(),
  publishedAt: z.string(),
  version: z.object({
    prayerVersionId: z.string(),
    versionNumber: z.number(),
    pastorId: z.string(),
    pastorName: z.string(),
    /** Church-specific pastor image if set, else the pastor's profile image; null when none. */
    pastorImageUrl: z.string().nullable().optional(),
    title: z.string(),
    introduction: z.string().nullable(),
    body: z.string(),
    languageCode: z.string(),
  }),
  audio: MobilePublishedAudioSchema.nullable(),
})

export type MobilePublishedPrayer = {
  id: string
  slug: string
  churchId: string
  churchName: string
  churchCoverUrl: string | null
  featuredAssetId: string | null
  featuredImageUrl: string | null
  publishedAt: string
  version: {
    prayerVersionId: string
    versionNumber: number
    pastorId: string
    pastorName: string
    pastorImageUrl?: string | null
    title: string
    introduction: string | null
    body: string
    languageCode: string
  }
  audio: MobilePublishedAudio | null
}

export const MobilePrayerListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
})

export type MobilePrayerListQuery = z.infer<typeof MobilePrayerListQuerySchema>

export const MobilePublicEventSchema = z.object({
  id: z.string(),
  churchId: z.string(),
  category: z.string(),
  title: z.string(),
  description: z.string(),
  startsAt: z.string(),
  location: z.string(),
  registrationUrl: z.string().nullable(),
  languageCode: z.string().nullable(),
  ctaLabel: z.string().nullable().optional(),
})

export type MobilePublicEvent = {
  id: string
  churchId: string
  category: string
  title: string
  description: string
  startsAt: string
  location: string
  registrationUrl: string | null
  languageCode: string | null
  ctaLabel?: string | null
}

export const MobileEventListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
  category: z.string().optional(),
})

export type MobileEventListQuery = z.infer<typeof MobileEventListQuerySchema>

export const MobilePublicAnnouncementSchema = z.object({
  id: z.string(),
  churchId: z.string(),
  title: z.string(),
  body: z.string(),
  publishedAt: z.string(),
})

export type MobilePublicAnnouncement = {
  id: string
  churchId: string
  title: string
  body: string
  publishedAt: string
}

export const MobileAnnouncementListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
})

export type MobileAnnouncementListQuery = z.infer<typeof MobileAnnouncementListQuerySchema>

/* ── Home projection (MB-10) ─────────────────────────────────────────────────
 * Typed projection for GET /api/v1/mobile/home. Declared after the content DTOs
 * it embeds (see the note in the Home/me section above). */

/* The one prayer the home screen leads with (client note, 13 Nov 2026): a user
 * with a selected church sees that church's prayer; everyone else — no church
 * selected, no published church prayer, or not logged in at all — sees the
 * platform's 365-day daily prayer. Resolved server-side so every client applies
 * the same rule. */
export const MobileHomeFeaturedPrayerSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('church'), prayer: MobilePublishedPrayerSchema }),
  z.object({ type: z.literal('general'), prayer: MobileGeneralPrayerSchema }),
])

export const MobileHomeSchema = z.object({
  mainChurch: MobilePublicChurchSchema.nullable(),
  followedChurches: z.array(MobileChurchSummarySchema),
  latestPrayers: z.array(MobilePublishedPrayerSchema).default([]),
  latestEvents: z.array(MobilePublicEventSchema).default([]),
  latestAnnouncements: z.array(MobilePublicAnnouncementSchema).default([]),
  featuredPrayer: MobileHomeFeaturedPrayerSchema.nullable(),
})

export type MobileHomeFeaturedPrayer = z.infer<typeof MobileHomeFeaturedPrayerSchema>

/**
 * What the provider projects from the database. `featuredPrayer` is deliberately
 * absent: the priority rule is applied by `getHome`, so the wire contract cannot
 * be produced without it.
 */
export type MobileHomeBase = {
  mainChurch: MobilePublicChurch | null
  followedChurches: MobileChurchSummary[]
  latestPrayers: MobilePublishedPrayer[]
  latestEvents: MobilePublicEvent[]
  latestAnnouncements: MobilePublicAnnouncement[]
}

export type MobileHome = {
  mainChurch: MobilePublicChurch | null
  followedChurches: MobileChurchSummary[]
  latestPrayers: MobilePublishedPrayer[]
  latestEvents: MobilePublicEvent[]
  latestAnnouncements: MobilePublicAnnouncement[]
  featuredPrayer: MobileHomeFeaturedPrayer | null
}

// ---------------------------------------------------------------------------
// Intake: requests, check-ins, analytics (Task 43)
// ---------------------------------------------------------------------------

export const MOBILE_REQUEST_KINDS = ['prayer', 'pastoral', 'meeting'] as const

/** Subject is enforced required-for-prayer in the controller (schema stays plain). */
export const MobileRequestInputSchema = z
  .object({
    kind: z.enum(MOBILE_REQUEST_KINDS),
    subject: z.string().trim().max(300).optional(),
    message: z.string().trim().min(1).max(10000),
    classification: z.enum(['PRIVATE', 'STANDARD']).optional(),
    contactMethod: z.string().trim().max(100).default('in_app'),
    phone: z.string().trim().max(50).nullable().optional(),
    email: z.string().trim().max(200).nullable().optional(),
    availability: z.string().trim().max(300).nullable().optional(),
  })
  .strict()

export type MobileRequestInput = z.infer<typeof MobileRequestInputSchema>

export const MobileRequestAckSchema = z.object({
  id: z.string(),
  kind: z.string(),
  createdAt: z.string(),
})

export type MobileRequestAck = z.infer<typeof MobileRequestAckSchema>

export const MobileCheckInInputSchema = z
  .object({
    // minimal; the church and user come from the route + auth
    localDate: z.string().optional(),
  })
  .strict()

export type MobileCheckInInput = z.infer<typeof MobileCheckInInputSchema>

export const MobileCheckInAckSchema = z.object({
  id: z.string(),
  churchId: z.string(),
  occurredAt: z.string(),
  localDate: z.string(),
})

export type MobileCheckInAck = z.infer<typeof MobileCheckInAckSchema>

/** Whether the signed-in user already checked in at this church on the church's current local day. */
export const MobileCheckInTodaySchema = z.object({
  checkedIn: z.boolean(),
  /** The church-local calendar day the answer is for (YYYY-MM-DD). */
  localDate: z.string(),
  /** When the check-in happened; null when `checkedIn` is false. */
  occurredAt: z.string().nullable(),
})

export type MobileCheckInToday = z.infer<typeof MobileCheckInTodaySchema>

/** Analytics event type allowlist (bounded, no arbitrary payload). */
export const MOBILE_ANALYTICS_TYPES = [
  'app_open',
  'home_view',
  'church_view',
  'prayer_view',
  'prayer_listen',
  // One per full minute of audio actually played (website Home "mins this week").
  'prayer_listen_minute',
  'event_view',
  'announcement_view',
  'search',
  'donate_click',
  'checkin_complete',
  'notification_opened',
] as const

export const MOBILE_ANALYTICS_MAX_BATCH = 50

export const MobileAnalyticsEventSchema = z
  .object({
    eventKey: z.string().trim().min(1).max(200).optional(),
    eventType: z.enum(MOBILE_ANALYTICS_TYPES),
    occurredAt: z.iso.datetime({ offset: true }),
    churchId: z.string().uuid().nullable().optional(),
    resourceId: z.string().trim().max(200).nullable().optional(),
  })
  .strict()

export type MobileAnalyticsEvent = z.infer<typeof MobileAnalyticsEventSchema>

export const MobileAnalyticsInputSchema = z
  .object({
    events: z.array(MobileAnalyticsEventSchema).min(1).max(MOBILE_ANALYTICS_MAX_BATCH),
  })
  .strict()

export type MobileAnalyticsInput = z.infer<typeof MobileAnalyticsInputSchema>

export const MobileAnalyticsAckSchema = z.object({
  accepted: z.number(),
})

export type MobileAnalyticsAck = z.infer<typeof MobileAnalyticsAckSchema>

// ---------------------------------------------------------------------------
// F12 — notification preferences + device registration (MB-04 / MB-05)
// ---------------------------------------------------------------------------

/** M26 preference keys — user-facing notification types (server allowlist). */
export const MOBILE_NOTIFICATION_TYPES = [
  'daily_prayer',
  'church_prayer',
  'church_events',
  'announcements',
  'donation_reminder',
] as const
export type MobileNotificationType = (typeof MOBILE_NOTIFICATION_TYPES)[number]

/** Wire shape is camelCase; DB rows use the snake_case type keys above. */
const notificationPreferenceShape = {
  dailyPrayer: z.boolean(),
  churchPrayer: z.boolean(),
  churchEvents: z.boolean(),
  announcements: z.boolean(),
  donationReminder: z.boolean(),
}
export const MobileNotificationPreferencesSchema = z.object(notificationPreferenceShape).strict()
export type MobileNotificationPreferences = z.infer<typeof MobileNotificationPreferencesSchema>

/**
 * PUT body. Builds that predate the church_prayer split still send the old six keys
 * (no `churchPrayer`, plus `sundayService` / `platformInformation`); accept them so the
 * strict schema does not 422 an installed app. The two retired keys are ignored.
 */
export const MobileNotificationPreferencesInputSchema = z
  .object({
    ...notificationPreferenceShape,
    churchPrayer: z.boolean().optional(),
    sundayService: z.boolean().optional(),
    platformInformation: z.boolean().optional(),
  })
  .strict()
export type MobileNotificationPreferencesInput = z.infer<
  typeof MobileNotificationPreferencesInputSchema
>

export const MobileDeviceRegistrationSchema = z
  .object({
    platform: z.enum(['ios', 'android']),
    provider: z.literal('fcm'),
    token: z.string().min(20).max(4096),
  })
  .strict()
export type MobileDeviceRegistration = z.infer<typeof MobileDeviceRegistrationSchema>
