// lib/membership/banner-schedule.ts — which site-wide banner shows on a given
// New York calendar date (Dany, 2026-12-15):
//   • through Dec 22, 2026 → Christmas Mini Sessions
//   • Dec 23–31, 2026      → Family Membership waitlist ("coming Jan 1")
//   • from Jan 1, 2027     → Family Membership as the regular banner
// The membership banners only show when the membership page is live.

export type SiteBannerKind = "xmas" | "membership-prelaunch" | "membership" | null

export const XMAS_LAST_DAY = "2026-12-22"
export const MEMBERSHIP_LAUNCH_DAY = "2027-01-01"

export function bannerFor(nyDate: string, membershipLive: boolean): SiteBannerKind {
  if (nyDate <= XMAS_LAST_DAY) return "xmas"
  if (!membershipLive) return null
  return nyDate < MEMBERSHIP_LAUNCH_DAY ? "membership-prelaunch" : "membership"
}

/** Today's date in New York as YYYY-MM-DD. */
export function newYorkDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now)
}
