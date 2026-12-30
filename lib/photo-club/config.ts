// lib/photo-club/config.ts — KOLABO PHOTO CLUB.
//
// A SEPARATE product from the Kolabo Family Membership: separate terms,
// separate config, separate database table. Never import membership code here.
//
// All values below were decided by Dany on 2026-12-28.
// Waitlist phase only: no payment, no enrollment, no opening date.

export const PHOTO_CLUB_CONFIG = {
  name: "Kolabo Photo Club",
  decidedOn: "2026-12-28",

  /** Annual membership, paid upfront once enrollment opens (not now). */
  priceCents: 9_900,

  /** Founding cohort: 48 members in 4 cohorts of 12. */
  foundingSpotsTotal: 48,
  cohortCount: 4,
  cohortSize: 12,

  /**
   * THE spots counter. This single value drives "X of 48 spots left" on the
   * page. Edit it by hand (Dany) — it does not change automatically when
   * people join the waitlist, because the waitlist is not enrollment.
   */
  foundingSpotsLeft: 48,

  /** One mini session per month, on the member's cohort Club Day only. */
  miniSessionsPerYear: 12,
  miniSessionMinutes: 15,
  editedPhotosIncluded: 1,

  /** Add-ons. Prints and albums use the studio's standard prices. */
  extraEditedPhotoCents: 1_500,

  /** Credit toward additional services for each referred person who joins. */
  referralCreditCents: 2_500,

  /** Waitlist form: preferred Club Day. */
  cohortDayOptions: [
    { value: "saturday", label: "Saturday" },
    { value: "sunday", label: "Sunday" },
    { value: "either", label: "Either day works" },
  ],
} as const

export type CohortDay = (typeof PHOTO_CLUB_CONFIG.cohortDayOptions)[number]["value"]

/** Kolabo Studios contact info — the ONLY contact details used for the club. */
export const KOLABO_CONTACT = {
  phoneDisplay: "(856) 390-2347",
  phoneHref: "tel:+18563902347",
  email: "hello@kolabostudios.com",
} as const

/** Spots left, clamped to 0..total so a typo can't show nonsense. */
export function spotsLeft(cfg: { foundingSpotsLeft: number; foundingSpotsTotal: number } = PHOTO_CLUB_CONFIG): number {
  const n = Math.floor(Number(cfg.foundingSpotsLeft))
  if (!Number.isFinite(n)) return cfg.foundingSpotsTotal
  return Math.min(cfg.foundingSpotsTotal, Math.max(0, n))
}

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)
}
