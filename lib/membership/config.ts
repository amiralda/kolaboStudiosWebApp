// lib/membership/config.ts
//
// Kolabo Family Membership — commercial configuration.
//
// EVERY number in PROVISIONAL_CONFIG is a proposal from the product brief
// (v1.0, 2026-12-15) or illustrative TEST data. None of it is approved by
// Dany. `approved: false` blocks any paid checkout (see assertPayable).
// To go live: copy this into a new version, set the approved values, set
// approved: true + approvedBy + approvedAt, and bump `version`. Signed
// quotes carry the version, so a new version never changes an old quote.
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
  /** Discount on the eligible core plan price, in bps. */
  settlementDiscountBps: Bps
  /** Number of installments after the deposit. 0 = paid in full at checkout. */
  installmentCount: number
  /** All payments must be due within this many months of activation. */
  settleWithinMonths: number
}

export type AddOn = {
  key: string
  label: string
  priceCents: number
  /** Whether the member tier discount may apply. Default for merchandise: false. */
  memberDiscountEligible: boolean
  kind: "service" | "product"
}

export type MembershipConfig = {
  version: string
  approved: boolean
  approvedBy?: string
  approvedAt?: string
  /** Confirmed rule: two gift session entitlements, always. */
  giftCredits: 2
  /** Proposed: self-service starts at 2 members; above max → custom quote. */
  minMembers: number
  maxSelfServiceMembers: number
  /** Proposed pricing function inputs (TEST values). */
  familyCreditPriceCents: number
  giftCreditPriceCents: number
  tiers: TierBand[]
  settlementOptions: SettlementOption[]
  /** Confirmed rule: deposit is at least 35%. */
  minDepositBps: Bps
  /** Quotes expire after this many hours. */
  quoteTtlHours: number
  /** Proposed: 12 months from activation. */
  termMonths: number
  addOns: AddOn[]
  /** Service keys that may be used with an included (family/gift) credit. */
  standardSessionKeys: ServiceKey[]
}

/**
 * Add-on catalog built from the live service catalog (lib/booking-services.ts),
 * so prices shown here always equal the prices on /pricing and /booking.
 * Eligibility flags below are PROPOSED (brief §2: weddings, event coverage and
 * specialized premium services excluded) and need Dany's approval.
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
  .filter((k) => k !== "xmas_mini") // seasonal promo, not a membership add-on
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

export const PROVISIONAL_CONFIG: MembershipConfig = {
  version: "2026-12-15-provisional-v0",
  approved: false,
  giftCredits: 2,
  minMembers: 2,
  maxSelfServiceMembers: 10,
  // TEST: $200 per included credit reproduces the brief's worked example
  // (N=4 → 6 credits → $1,200). NOT an approved price.
  familyCreditPriceCents: 20000,
  giftCreditPriceCents: 20000,
  tiers: [
    { minMembers: 2, memberDiscountBps: 1500, label: "Tier 1" },
    { minMembers: 3, memberDiscountBps: 2000, label: "Tier 2" },
    { minMembers: 4, memberDiscountBps: 2500, label: "Tier 3" },
    { minMembers: 5, memberDiscountBps: 3000, label: "Tier 4" },
    { minMembers: 6, memberDiscountBps: 3500, label: "Tier 5" },
  ],
  settlementOptions: [
    { id: "full", label: "Pay in full", settlementDiscountBps: 1500, installmentCount: 0, settleWithinMonths: 0 },
    { id: "3m", label: "Settle within 3 months", settlementDiscountBps: 1000, installmentCount: 3, settleWithinMonths: 3 },
    { id: "6m", label: "Settle within 6 months", settlementDiscountBps: 500, installmentCount: 6, settleWithinMonths: 6 },
    { id: "9m", label: "Settle within 9 months", settlementDiscountBps: 250, installmentCount: 9, settleWithinMonths: 9 },
    { id: "12m", label: "Settle within 12 months", settlementDiscountBps: 0, installmentCount: 12, settleWithinMonths: 12 },
  ],
  minDepositBps: 3500,
  quoteTtlHours: 72,
  termMonths: 12,
  addOns: [...serviceAddOns, ...productAddOns],
  standardSessionKeys: ["portrait2", "family3", "couples4", "maternity2", "graduation6", "birthday4", "baptism2"],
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
