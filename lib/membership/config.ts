// lib/membership/config.ts
//
// Kolabo Family Membership — commercial configuration.
//
// Version 2026-12-15-v1 carries the 13 terms Dany decided on 2026-12-15
// (relayed in Sarah's decision memo). `decided: true` records that.
// `approved` is a SEPARATE switch: it means "payments may be taken" and
// stays false until Dany's final go-live approval, the professional terms
// review and the paid-launch checks are done (see assertPayable).
//
// Values marked OPEN below were not part of the 13 decisions and are still
// proposals. Signed quotes carry `version`, so a new version never changes
// a quote or contract issued under an older one.
//
// Keep this file free of server-only imports: the plan builder (client)
// imports it to show a live quote. The server recomputes every quote.

import { SERVICES, type ServiceKey } from "../booking-services"

/** Basis points: 10000 = 100%. Integer-only arithmetic everywhere. */
export type Bps = number

export type TierBand = {
  /** Smallest household size (registered members) for this band. */
  minMembers: number
  /** Member discount on eligible additional services, in bps. */
  memberDiscountBps: Bps
  label: string
}

export type SettlementOption = {
  id: "full" | "3m" | "6m" | "9m" | "12m"
  label: string
  /** Discount on the core plan price, in bps. */
  settlementDiscountBps: Bps
  /**
   * Calendar months the payments are spread over, counting the enrollment
   * month: deposit now + (paymentMonths − 1) monthly installments.
   * Decision #13: allowed only if paymentMonths ≤ months left in the year.
   */
  paymentMonths: number
}

/** How a service can be booked with an included session credit (Decision #2). */
export type CreditUse = "standard" | "premium" | "excluded"

export type AddOn = {
  key: string
  label: string
  priceCents: number
  /** Whether the member tier discount may apply. */
  memberDiscountEligible: boolean
  kind: "service" | "product"
}

export type MembershipConfig = {
  version: string
  /** The commercial terms were decided by the owner. */
  decided: boolean
  decidedBy?: string
  decidedAt?: string
  /** Payments may be taken. False until final go-live approval. */
  approved: boolean
  approvedBy?: string
  approvedAt?: string
  name: string
  slogan: string
  /** Program start (Decision #11). Enrollment before this activates on it. */
  programStartDate: string
  /** Always two gift sessions (confirmed rule). */
  giftCredits: 2
  minMembers: number
  /** Decision #1: above this → custom quote. */
  maxSelfServiceMembers: number
  /** Decision #1: price per included session credit (family and gift). */
  creditPriceCents: number
  tiers: TierBand[]
  settlementOptions: SettlementOption[]
  /** Confirmed rule: deposit is at least 35%. */
  minDepositBps: Bps
  quoteTtlHours: number
  /** Decision #6: every plan ends Dec 31 of its plan year; no proration. */
  term: "calendar_year"
  /** Decision #3: deliverables equal a regular catalog booking, plus these perks. */
  memberPerks: { priorityBooking: boolean; freeReschedulesPerSession: number }
  /** Decision #2: which catalog services a credit covers. */
  creditUse: Record<ServiceKey, CreditUse>
  /** OPEN (recommended): member discount does not apply to premium upgrade fees. */
  memberDiscountOnUpgradeFees: boolean
  /** Decision #10: points on auto-pay. */
  autopayPoints: {
    pointsPerDollar: number
    pointsPerRedemption: number
    redemptionValueCents: number
  }
  /** Decision #7. */
  cancellation: { depositRefundable: false; usedSessionsChargedAtCatalogPrice: true }
  addOns: AddOn[]
}

// Decision #2 — standard (1 credit, no fee) vs premium (1 credit + upgrade fee).
const CREDIT_USE: Record<ServiceKey, CreditUse> = {
  headshots1: "standard",
  portrait2: "standard",
  family3: "standard",
  baptism2: "standard",
  pet2: "standard",
  birthday4: "premium",
  newborn2: "premium",
  sports2: "premium",
  boudoir2: "premium",
  corporate2: "premium",
  couples4: "premium",
  maternity2: "premium",
  fashion3: "premium",
  realestate2: "premium",
  graduation6: "premium",
  engagement4: "premium",
  engagement5: "premium",
  event4: "premium",
  wedding4: "excluded",
  wedding8: "excluded",
  xmas_mini: "excluded", // seasonal promotion, not part of the decided catalog
}

/**
 * OPEN — not part of the 13 decisions: which additional services get the
 * member discount. Kept as proposed on 2026-12-15 until Dany confirms.
 */
const MEMBER_DISCOUNT_ELIGIBLE_SERVICES: ServiceKey[] = [
  "portrait2",
  "family3",
  "couples4",
  "maternity2",
  "graduation6",
  "birthday4",
  "baptism2",
  "headshots1",
  "pet2",
]

const serviceAddOns: AddOn[] = (Object.keys(SERVICES) as ServiceKey[])
  .filter((k) => k !== "xmas_mini")
  .map((k) => ({
    key: `service:${k}`,
    label: SERVICES[k].label,
    priceCents: SERVICES[k].priceUsd * 100,
    memberDiscountEligible: MEMBER_DISCOUNT_ELIGIBLE_SERVICES.includes(k),
    kind: "service" as const,
  }))

/** TEST products — placeholders until the real product catalog is supplied. */
const productAddOns: AddOn[] = [
  { key: "product:album-10x10", label: "Heirloom album 10×10 (TEST price)", priceCents: 35000, memberDiscountEligible: false, kind: "product" },
  { key: "product:print-set", label: "Fine-art print set (TEST price)", priceCents: 12000, memberDiscountEligible: false, kind: "product" },
  { key: "product:extra-edits", label: "10 extra edited images (TEST price)", priceCents: 10000, memberDiscountEligible: true, kind: "product" },
]

export const MEMBERSHIP_CONFIG: MembershipConfig = {
  version: "2026-12-15-v1",
  decided: true,
  decidedBy: "Dany Augustin",
  decidedAt: "2026-12-15",
  approved: false,
  name: "Kolabo Family Membership",
  slogan: "One Family. One Year. A Lifetime of Memories.",
  programStartDate: "2027-01-01",
  giftCredits: 2,
  minMembers: 2,
  maxSelfServiceMembers: 6,
  creditPriceCents: 25000,
  tiers: [
    { minMembers: 2, memberDiscountBps: 1500, label: "2 members" },
    { minMembers: 3, memberDiscountBps: 2000, label: "3 members" },
    { minMembers: 4, memberDiscountBps: 2500, label: "4 members" },
    { minMembers: 5, memberDiscountBps: 3000, label: "5 members" },
    { minMembers: 6, memberDiscountBps: 3500, label: "6 members" },
  ],
  settlementOptions: [
    { id: "full", label: "Pay in full", settlementDiscountBps: 1500, paymentMonths: 1 },
    { id: "3m", label: "Pay over 3 months", settlementDiscountBps: 1000, paymentMonths: 3 },
    { id: "6m", label: "Pay over 6 months", settlementDiscountBps: 500, paymentMonths: 6 },
    { id: "9m", label: "Pay over 9 months", settlementDiscountBps: 250, paymentMonths: 9 },
    { id: "12m", label: "Pay over 12 months", settlementDiscountBps: 0, paymentMonths: 12 },
  ],
  minDepositBps: 3500,
  quoteTtlHours: 72,
  term: "calendar_year",
  memberPerks: { priorityBooking: true, freeReschedulesPerSession: 1 },
  creditUse: CREDIT_USE,
  memberDiscountOnUpgradeFees: false,
  autopayPoints: { pointsPerDollar: 1, pointsPerRedemption: 100, redemptionValueCents: 500 },
  cancellation: { depositRefundable: false, usedSessionsChargedAtCatalogPrice: true },
  addOns: [...serviceAddOns, ...productAddOns],
}

/** Occasions a household can assign to its included credits (planning only). */
export const OCCASIONS = [
  "Birthday",
  "Family portrait",
  "Anniversary / couple",
  "Graduation",
  "Maternity",
  "Baptism / christening",
  "Seasonal / holiday",
  "Just because",
] as const

export type Occasion = (typeof OCCASIONS)[number]
