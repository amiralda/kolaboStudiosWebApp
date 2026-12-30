// lib/photo-club/flags.ts — SERVER ONLY.
//
// The Photo Club page is hidden on PRODUCTION until Dany approves it
// (set PHOTO_CLUB_ENABLED=true on Production). Visible on preview and dev.
// There is no payment code for the club at all in this release.

export function isPhotoClubVisible(): boolean {
  if (process.env.PHOTO_CLUB_ENABLED === "true") return true
  const vercelEnv = process.env.VERCEL_ENV
  if (vercelEnv === "production") return false
  if (vercelEnv === "preview" || vercelEnv === "development") return true
  return process.env.NODE_ENV === "development"
}

/** Rows are tagged live/staging because both share one database for now. */
export function photoClubDataEnvironment(): "live" | "staging" {
  return process.env.VERCEL_ENV === "production" ? "live" : "staging"
}
