// lib/membership/flags.ts — SERVER ONLY.
//
// Kolabo Family Membership is hidden in PRODUCTION until Dany's go/no-go.
// It is visible on Vercel preview deployments and local dev (staging review).
// To launch: set FAMILY_MEMBERSHIP_ENABLED=true on Production — only after
// the owner decision gate (brief §13) passes.
//
// Payments are a SEPARATE gate: FAMILY_MEMBERSHIP_PAYMENTS_ENABLED=true AND
// an approved config (assertPayable). No checkout exists in this release.

export function isMembershipVisible(): boolean {
  if (process.env.FAMILY_MEMBERSHIP_ENABLED === "true") return true
  const vercelEnv = process.env.VERCEL_ENV
  if (vercelEnv === "production") return false
  if (vercelEnv === "preview" || vercelEnv === "development") return true
  return process.env.NODE_ENV === "development"
}

export function isMembershipPaymentsEnabled(): boolean {
  return process.env.FAMILY_MEMBERSHIP_PAYMENTS_ENABLED === "true"
}

/**
 * Staging-only: lets reviewers preview a quote "as if enrolling on" another
 * date, to check the calendar-year installment cap. Never on Production —
 * there the server always uses today's date.
 */
export function allowsEnrollmentDatePreview(): boolean {
  if (process.env.VERCEL_ENV === "production") return false
  return process.env.VERCEL_ENV === "preview" || process.env.NODE_ENV === "development"
}

/**
 * Live site vs staging. Until a separate production database exists (Pro
 * plan), both share one database and every row is tagged with this.
 */
export function dataEnvironment(): "live" | "staging" {
  return process.env.VERCEL_ENV === "production" ? "live" : "staging"
}
