/**
 * The subset of the accesscontrol query object the menu needs. The hook returns
 * the library's `Query`, which matches this shape structurally.
 */
export type NavPermission = {
  readAny: (subject: string) => { granted: boolean }
  readOwn: (subject: string) => { granted: boolean }
  createAny: (subject: string) => { granted: boolean }
  createOwn: (subject: string) => { granted: boolean }
  updateAny: (subject: string) => { granted: boolean }
  updateOwn: (subject: string) => { granted: boolean }
  deleteAny: (subject: string) => { granted: boolean }
  deleteOwn: (subject: string) => { granted: boolean }
}

/** Subjects an address can require. Kept literal so a typo fails the type check. */
export type NavSubject =
  | 'prayer_church'
  | 'prayer_prayer'
  | 'prayer_event'
  | 'prayer_announcement'
  | 'prayer_request'
  | 'prayer_analytics'
  | 'prayer_donation'
  | 'prayer_pastor'
  | 'prayer_hierarchy'
  | 'prayer_country'
  | 'prayer_language'
  | 'prayer_voice_profile'
  | 'prayer_voice_submission'
  | 'prayer_notification_rule'
  | 'prayer_general_prayer'
  | 'prayer_platform_statistics'
  | 'prayer_administrator'
  | 'prayer_customer'
  | 'prayer_role'

export type NavAction = 'read' | 'create' | 'update' | 'delete'

/**
 * `central` marks an entry that only a platform-wide account may open. A
 * church-level role can hold the same subject (it reads its own church), so the
 * subject alone cannot tell the two apart — the org scope does.
 */
export type NavRequirement = {
  subject: NavSubject
  actions: NavAction[]
  scope?: 'central' | 'staff'
  /** any = ANY grant only (default); own = OWN only; either = both count. */
  mode?: 'any' | 'own' | 'either'
} | null

type NavRule = { pattern: RegExp; requirement: NavRequirement }

const need = (subject: NavSubject, ...actions: NavAction[]) => ({
  subject,
  actions,
})

const central = (subject: NavSubject) => ({
  subject,
  actions: ['read'] as NavAction[],
  scope: 'central' as const,
})

/**
 * First match wins, so the narrow rules sit above the group rule.
 * Keep in step with the API guards: every entry below is enforced on the server too.
 */
export const NAV_RULES: NavRule[] = [
  { pattern: /^\/dashboard$/, requirement: null },
  {
    pattern: /^\/dashboard\/my-prayers/,
    requirement: { subject: 'prayer_prayer', actions: ['read'], mode: 'own' },
  },
  {
    pattern: /^\/dashboard\/my-voice/,
    requirement: { subject: 'prayer_voice_submission', actions: ['read'], mode: 'either' },
  },
  {
    pattern: /^\/dashboard\/churches\/[^/]+\/prayers/,
    requirement: { subject: 'prayer_prayer', actions: ['read'], mode: 'either' },
  },
  { pattern: /^\/dashboard\/churches\/[^/]+\/events/, requirement: need('prayer_event', 'read') },
  {
    pattern: /^\/dashboard\/churches\/[^/]+\/announcements/,
    requirement: need('prayer_announcement', 'read'),
  },
  {
    pattern: /^\/dashboard\/churches\/[^/]+\/requests/,
    requirement: need('prayer_request', 'read'),
  },
  {
    pattern: /^\/dashboard\/churches\/[^/]+\/analytics/,
    requirement: need('prayer_analytics', 'read'),
  },
  {
    pattern: /^\/dashboard\/churches\/[^/]+\/donations/,
    requirement: need('prayer_donation', 'read'),
  },
  { pattern: /^\/dashboard\/churches/, requirement: need('prayer_church', 'read') },
  {
    pattern: /^\/dashboard\/user-management\/user/,
    requirement: { ...central('prayer_administrator'), scope: 'staff' },
  },
  { pattern: /^\/dashboard\/user-management\/role/, requirement: central('prayer_role') },
  { pattern: /^\/dashboard\/customer/, requirement: central('prayer_customer') },
  {
    pattern: /^\/dashboard\/donations/,
    requirement: { ...central('prayer_donation'), scope: 'staff' },
  },
  {
    pattern: /^\/dashboard\/regions/,
    requirement: { ...need('prayer_analytics', 'read'), scope: 'staff' },
  },
  {
    pattern: /^\/dashboard\/central\/general-prayers/,
    requirement: central('prayer_general_prayer'),
  },
  {
    pattern: /^\/dashboard\/central\/churches/,
    requirement: { ...central('prayer_church'), scope: 'staff' },
  },
  {
    pattern: /^\/dashboard\/central\/announcements/,
    requirement: { ...central('prayer_announcement'), scope: 'staff' },
  },
  {
    pattern: /^\/dashboard\/central\/prayers/,
    requirement: { ...central('prayer_prayer'), scope: 'staff' },
  },
  {
    pattern: /^\/dashboard\/central\/pastors/,
    requirement: { ...central('prayer_pastor'), scope: 'staff' },
  },
  { pattern: /^\/dashboard\/central\/hierarchy/, requirement: central('prayer_hierarchy') },
  { pattern: /^\/dashboard\/central\/countries/, requirement: central('prayer_country') },
  { pattern: /^\/dashboard\/central\/languages/, requirement: central('prayer_language') },
  {
    pattern: /^\/dashboard\/central\/voice-profiles/,
    requirement: { ...central('prayer_voice_profile'), scope: 'staff' },
  },
  {
    pattern: /^\/dashboard\/central\/notifications/,
    requirement: central('prayer_notification_rule'),
  },
  { pattern: /^\/dashboard\/central/, requirement: central('prayer_platform_statistics') },
]

/** No rule = a page with no permission requirement, which every staff account may open. */
export const requirementForPath = (pathname: string): NavRequirement =>
  NAV_RULES.find((rule) => rule.pattern.test(pathname))?.requirement ?? null

/**
 * A grant counts when it is held for ANY scope or for the caller's OWN scope:
 * the pastor holds `prayer_voice_submission` OWN and must still open My Voice.
 */
export const canUseNav = (
  permission: NavPermission,
  requirement: NavRequirement,
  options: { central?: boolean; staff?: boolean } = {},
): boolean => {
  if (!requirement) return true
  if (requirement.scope === 'central' && !options.central) return false
  if (requirement.scope === 'staff' && !options.central && !options.staff) return false
  const mode = requirement.mode ?? 'any'
  return requirement.actions.every((action) => {
    // Call through the query object: accesscontrol's checks read `this`, so a
    // detached reference throws "reading '_getPermission' of undefined".
    const any = permission[`${action}Any` as const]
    const own = permission[`${action}Own` as const]
    const hasAny = any.call(permission, requirement.subject).granted
    const hasOwn = own.call(permission, requirement.subject).granted
    if (mode === 'own') return hasOwn
    if (mode === 'either') return hasAny || hasOwn
    return hasAny
  })
}
