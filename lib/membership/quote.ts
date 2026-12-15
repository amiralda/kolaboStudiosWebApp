// lib/membership/quote.ts
//
// Deterministic quote engine for Kolabo Family Membership.
// Pure functions, integer cents and basis points only — no floats touch money.
// The same code runs in the browser (live preview) and on the server
// (authoritative). The server result is the only one that may be signed.

import type { MembershipConfig, SettlementOption, TierBand, CreditUse } from "./config"
import { SERVICES, type ServiceKey } from "../booking-services"

export class QuoteError extends Error {
  constructor(
    public code:
      | "members_below_min"
      | "members_custom_quote"
      | "unknown_settlement"
      | "settlement_not_available"
      | "unknown_addon"
      | "unknown_service"
      | "service_excluded"
      | "deposit_below_min"
      | "deposit_above_total"
      | "bad_quantity"
      | "bad_date",
    message: string,
  ) {
    super(message)
    this.name = "QuoteError"
  }
}

export type PaymentMethod = "invoice" | "autopay"

export type QuoteInput = {
  members: number
  settlementOptionId: SettlementOption["id"]
  addOns?: { key: string; quantity: number }[]
  /** Optional deposit the customer chooses (≥ minimum). Omit for the minimum. */
  depositCents?: number
  /** Decision #10: how installments are paid. Default "invoice". */
  paymentMethod?: PaymentMethod
  /** Enrollment date (YYYY-MM-DD). Server sets it; never trusted from a browser in production. */
  activationDate?: string
}

export type QuoteLine = {
  key: string
  label: string
  quantity: number
  unitPriceCents: number
  grossCents: number
  memberDiscountCents: number
  netCents: number
  memberDiscountEligible: boolean
}

export type ScheduleItem = {
  seq: number // 0 = deposit / full payment
  kind: "deposit" | "full" | "installment"
  dueDate: string // YYYY-MM-DD
  amountCents: number
}

export type SettlementAvailability = {
  id: SettlementOption["id"]
  label: string
  settlementDiscountBps: number
  paymentMonths: number
  available: boolean
}

export type Quote = {
  configVersion: string
  configDecided: boolean
  configApproved: boolean
  members: number
  familyCredits: number
  giftCredits: number
  totalIncludedCredits: number
  creditPriceCents: number
  tier: { label: string; memberDiscountBps: number }
  settlement: { id: SettlementOption["id"]; label: string; settlementDiscountBps: number; paymentMonths: number }
  settlementOptions: SettlementAvailability[]
  paymentMethod: PaymentMethod
  core: {
    normalCents: number
    settlementDiscountCents: number
    netCents: number
  }
  addOnLines: QuoteLine[]
  addOnsNetCents: number
  memberDiscountTotalCents: number
  /** Taxes / other charges: none modeled until tax treatment is reviewed. */
  taxCents: number
  contractTotalCents: number
  minDepositCents: number
  depositCents: number
  remainingCents: number
  schedule: ScheduleItem[]
  /** Savings vs. normal price: settlement discount + member discount. */
  totalSavingsCents: number
  /** Decision #10: points projected if every installment is paid by auto-pay. */
  projectedAutopayPoints: number
  projectedAutopayCreditCents: number
  activationDate: string
  /** Decision #6: Dec 31 of the plan year. */
  termEndDate: string
  /** Calendar months left in the plan year, counting the enrollment month. */
  monthsRemaining: number
}

/** Multiply cents by bps and round half up to the nearest cent (integers only). */
export function applyBps(cents: number, bps: number): number {
  if (!Number.isInteger(cents) || !Number.isInteger(bps)) {
    throw new Error("applyBps requires integers")
  }
  return Math.floor((cents * bps + 5000) / 10000)
}

/** ceil(cents × bps / 10000) — used for minimums so we never under-collect. */
export function applyBpsCeil(cents: number, bps: number): number {
  return Math.ceil((cents * bps) / 10000)
}

export function tierFor(config: MembershipConfig, members: number): TierBand {
  const sorted = [...config.tiers].sort((a, b) => a.minMembers - b.minMembers)
  let found: TierBand | undefined
  for (const t of sorted) if (members >= t.minMembers) found = t
  if (!found) throw new QuoteError("members_below_min", `At least ${config.minMembers} registered members are required.`)
  return found
}

function parseIsoDate(s: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new QuoteError("bad_date", `Invalid date: ${s}`)
  const [y, m, d] = s.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new QuoteError("bad_date", `Invalid date: ${s}`)
  }
  return dt
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** Add calendar months in UTC, clamping to the last day of the target month. */
export function addMonths(iso: string, months: number): string {
  const d = parseIsoDate(iso)
  const y = d.getUTCFullYear()
  const m = d.getUTCMonth() + months
  const day = d.getUTCDate()
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return toIsoDate(new Date(Date.UTC(y, m, Math.min(day, lastDay))))
}

/** Enrollment before the program start activates on the program start date. */
export function effectiveActivationDate(config: MembershipConfig, requested: string): string {
  parseIsoDate(requested)
  return requested < config.programStartDate ? config.programStartDate : requested
}

/** Decision #13: calendar months left in the plan year, counting the enrollment month. */
export function monthsRemainingInYear(activationDate: string): number {
  const month = parseIsoDate(activationDate).getUTCMonth() + 1
  return 13 - month
}

export function settlementAvailability(config: MembershipConfig, activationDate: string): SettlementAvailability[] {
  const remaining = monthsRemainingInYear(activationDate)
  return config.settlementOptions.map((o) => ({
    id: o.id,
    label: o.label,
    settlementDiscountBps: o.settlementDiscountBps,
    paymentMonths: o.paymentMonths,
    available: o.paymentMonths <= remaining,
  }))
}

/** Decision #10: 1 point per whole dollar of each auto-pay payment. */
export function autopayPointsFor(config: MembershipConfig, paymentsCents: number[]): number {
  return paymentsCents.reduce((s, c) => s + Math.floor(c / 100) * config.autopayPoints.pointsPerDollar, 0)
}

/** Decision #10: 100 points = $5 credit (whole redemptions only). */
export function pointsToCreditCents(config: MembershipConfig, points: number): number {
  return Math.floor(points / config.autopayPoints.pointsPerRedemption) * config.autopayPoints.redemptionValueCents
}

function todayIso(today: Date): string {
  return toIsoDate(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())))
}

export function buildQuote(input: QuoteInput, config: MembershipConfig, today = new Date()): Quote {
  const members = input.members
  if (!Number.isInteger(members) || members < config.minMembers) {
    throw new QuoteError("members_below_min", `At least ${config.minMembers} registered members are required.`)
  }
  if (members > config.maxSelfServiceMembers) {
    throw new QuoteError("members_custom_quote", `Households over ${config.maxSelfServiceMembers} members receive a custom quote.`)
  }

  const settlement = config.settlementOptions.find((o) => o.id === input.settlementOptionId)
  if (!settlement) throw new QuoteError("unknown_settlement", "Unknown payment option.")

  const activationDate = effectiveActivationDate(config, input.activationDate ?? todayIso(today))
  const year = activationDate.slice(0, 4)
  const termEndDate = `${year}-12-31`
  const monthsRemaining = monthsRemainingInYear(activationDate)
  const options = settlementAvailability(config, activationDate)
  if (settlement.paymentMonths > monthsRemaining) {
    throw new QuoteError(
      "settlement_not_available",
      `Plans end December 31. With ${monthsRemaining} month${monthsRemaining === 1 ? "" : "s"} left this year, payments can be spread over at most ${monthsRemaining} month${monthsRemaining === 1 ? "" : "s"}.`,
    )
  }

  const tier = tierFor(config, members)
  const familyCredits = members
  const giftCredits = config.giftCredits
  const totalCredits = familyCredits + giftCredits

  // Core plan: settlement discount applies here ONLY. Same price all year (no proration).
  const normalCents = totalCredits * config.creditPriceCents
  const settlementDiscountCents = applyBps(normalCents, settlement.settlementDiscountBps)
  const coreNetCents = normalCents - settlementDiscountCents

  // Add-ons: member discount applies ONLY to eligible, non-included lines.
  const merged = new Map<string, number>()
  for (const a of input.addOns ?? []) {
    if (!Number.isInteger(a.quantity) || a.quantity < 1 || a.quantity > 20) {
      throw new QuoteError("bad_quantity", "Add-on quantity must be between 1 and 20.")
    }
    merged.set(a.key, (merged.get(a.key) ?? 0) + a.quantity)
  }
  const addOnLines: QuoteLine[] = []
  for (const [key, quantity] of merged) {
    const addOn = config.addOns.find((x) => x.key === key)
    if (!addOn) throw new QuoteError("unknown_addon", `Unknown add-on: ${key}`)
    const grossCents = addOn.priceCents * quantity
    const memberDiscountCents = addOn.memberDiscountEligible ? applyBps(grossCents, tier.memberDiscountBps) : 0
    addOnLines.push({
      key,
      label: addOn.label,
      quantity,
      unitPriceCents: addOn.priceCents,
      grossCents,
      memberDiscountCents,
      netCents: grossCents - memberDiscountCents,
      memberDiscountEligible: addOn.memberDiscountEligible,
    })
  }
  addOnLines.sort((a, b) => a.key.localeCompare(b.key))
  const addOnsNetCents = addOnLines.reduce((s, l) => s + l.netCents, 0)
  const memberDiscountTotalCents = addOnLines.reduce((s, l) => s + l.memberDiscountCents, 0)

  const taxCents = 0
  const contractTotalCents = coreNetCents + addOnsNetCents + taxCents

  const installmentCount = settlement.paymentMonths - 1
  const minDepositCents =
    installmentCount === 0 ? contractTotalCents : applyBpsCeil(contractTotalCents, config.minDepositBps)
  let depositCents = input.depositCents ?? minDepositCents
  if (!Number.isInteger(depositCents) || depositCents < minDepositCents) {
    throw new QuoteError("deposit_below_min", `The deposit must be at least ${minDepositCents} cents.`)
  }
  if (depositCents > contractTotalCents) {
    throw new QuoteError("deposit_above_total", "The deposit cannot exceed the contract total.")
  }
  if (installmentCount === 0) depositCents = contractTotalCents

  const remainingCents = contractTotalCents - depositCents
  const schedule: ScheduleItem[] = [
    { seq: 0, kind: installmentCount === 0 || remainingCents === 0 ? "full" : "deposit", dueDate: activationDate, amountCents: depositCents },
  ]
  if (remainingCents > 0) {
    const n = installmentCount
    const base = Math.floor(remainingCents / n)
    const lastAdjust = remainingCents - base * n // final rounding adjustment to the cent
    for (let i = 1; i <= n; i++) {
      // One installment per following month; the last lands in month
      // (enrollment month + paymentMonths − 1) ≤ December (Decision #13).
      schedule.push({ seq: i, kind: "installment", dueDate: addMonths(activationDate, i), amountCents: base + (i === n ? lastAdjust : 0) })
    }
  }

  const paymentMethod: PaymentMethod = input.paymentMethod ?? "invoice"
  const autopayPayments = paymentMethod === "autopay" ? schedule.filter((s) => s.kind === "installment").map((s) => s.amountCents) : []
  const projectedAutopayPoints = autopayPointsFor(config, autopayPayments)

  return {
    configVersion: config.version,
    configDecided: config.decided,
    configApproved: config.approved,
    members,
    familyCredits,
    giftCredits,
    totalIncludedCredits: totalCredits,
    creditPriceCents: config.creditPriceCents,
    tier: { label: tier.label, memberDiscountBps: tier.memberDiscountBps },
    settlement: {
      id: settlement.id,
      label: settlement.label,
      settlementDiscountBps: settlement.settlementDiscountBps,
      paymentMonths: settlement.paymentMonths,
    },
    settlementOptions: options,
    paymentMethod,
    core: { normalCents, settlementDiscountCents, netCents: coreNetCents },
    addOnLines,
    addOnsNetCents,
    memberDiscountTotalCents,
    taxCents,
    contractTotalCents,
    minDepositCents,
    depositCents,
    remainingCents,
    schedule,
    totalSavingsCents: settlementDiscountCents + memberDiscountTotalCents,
    projectedAutopayPoints,
    projectedAutopayCreditCents: pointsToCreditCents(config, projectedAutopayPoints),
    activationDate,
    termEndDate,
    monthsRemaining,
  }
}

/**
 * Decision #2: booking a catalog service with one included credit.
 * Standard → no fee. Premium → fee = catalog price − credit price.
 * Excluded (weddings, seasonal promos) → cannot use a credit.
 */
export function creditRedemption(
  config: MembershipConfig,
  serviceKey: string,
): { use: CreditUse; catalogCents: number; upgradeFeeCents: number } {
  if (!(serviceKey in SERVICES)) throw new QuoteError("unknown_service", `Unknown service: ${serviceKey}`)
  const key = serviceKey as ServiceKey
  const use = config.creditUse[key]
  const catalogCents = SERVICES[key].priceUsd * 100
  if (use === "excluded") throw new QuoteError("service_excluded", `${SERVICES[key].name} cannot be booked with a membership session.`)
  const upgradeFeeCents = use === "premium" ? Math.max(0, catalogCents - config.creditPriceCents) : 0
  return { use, catalogCents, upgradeFeeCents }
}

/**
 * Member discount for an additional service bought AFTER enrollment
 * (for the member or for another person). Never consumes an included credit.
 */
export function memberServicePrice(
  config: MembershipConfig,
  members: number,
  addOnKey: string,
): { grossCents: number; discountCents: number; netCents: number; eligible: boolean } {
  const addOn = config.addOns.find((a) => a.key === addOnKey)
  if (!addOn) throw new QuoteError("unknown_addon", `Unknown add-on: ${addOnKey}`)
  const tier = tierFor(config, members)
  const discountCents = addOn.memberDiscountEligible ? applyBps(addOn.priceCents, tier.memberDiscountBps) : 0
  return {
    grossCents: addOn.priceCents,
    discountCents,
    netCents: addOn.priceCents - discountCents,
    eligible: addOn.memberDiscountEligible,
  }
}

/**
 * Decision #7 — cancellation settlement.
 * Interpretation (needs Dany's confirmation): used sessions are charged at
 * full catalog price against everything paid; the deposit is the minimum
 * kept; whatever paid money is left is refunded. If used value exceeds what
 * was paid, the shortfall is reported for staff — never auto-charged.
 */
export function cancellationSettlement(args: {
  paidCents: number
  depositPaidCents: number
  usedSessionsCatalogCents: number
}): { retainedCents: number; refundCents: number; uncoveredUsageCents: number } {
  const { paidCents, depositPaidCents, usedSessionsCatalogCents } = args
  for (const v of [paidCents, depositPaidCents, usedSessionsCatalogCents]) {
    if (!Number.isInteger(v) || v < 0) throw new Error("cancellationSettlement requires non-negative integer cents")
  }
  const retainedCents = Math.min(paidCents, Math.max(depositPaidCents, usedSessionsCatalogCents))
  return {
    retainedCents,
    refundCents: paidCents - retainedCents,
    uncoveredUsageCents: Math.max(0, usedSessionsCatalogCents - paidCents),
  }
}

/** Payment cannot be taken against an unapproved configuration. */
export function assertPayable(config: MembershipConfig): void {
  if (!config.approved) {
    throw new Error(`Membership config ${config.version} is not approved for payments.`)
  }
}

export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : ""
  const abs = Math.abs(cents)
  const dollars = Math.floor(abs / 100).toLocaleString("en-US")
  return `${sign}$${dollars}.${String(abs % 100).padStart(2, "0")}`
}
