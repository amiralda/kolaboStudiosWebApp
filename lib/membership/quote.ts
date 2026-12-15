// lib/membership/quote.ts
//
// Deterministic quote engine for Kolabo Family Membership.
// Pure functions, integer cents and basis points only — no floats touch money.
// The same code runs in the browser (live preview) and on the server
// (authoritative). The server result is the only one that may be signed.

import type { MembershipConfig, SettlementOption, TierBand } from "./config"

export class QuoteError extends Error {
  constructor(
    public code:
      | "members_below_min"
      | "members_custom_quote"
      | "unknown_settlement"
      | "unknown_addon"
      | "deposit_below_min"
      | "deposit_above_total"
      | "bad_quantity",
    message: string,
  ) {
    super(message)
    this.name = "QuoteError"
  }
}

export type QuoteInput = {
  members: number
  settlementOptionId: SettlementOption["id"]
  addOns?: { key: string; quantity: number }[]
  /** Optional deposit the customer chooses (≥ minimum). Omit for the minimum. */
  depositCents?: number
  /** Activation date (YYYY-MM-DD) used for due dates. Defaults to today (UTC). */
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

export type Quote = {
  configVersion: string
  configApproved: boolean
  members: number
  familyCredits: number
  giftCredits: number
  totalIncludedCredits: number
  tier: { label: string; memberDiscountBps: number }
  settlement: { id: SettlementOption["id"]; label: string; settlementDiscountBps: number }
  core: {
    normalCents: number
    settlementDiscountCents: number
    netCents: number
  }
  addOnLines: QuoteLine[]
  addOnsNetCents: number
  memberDiscountTotalCents: number
  /** Taxes / other charges: none modeled until tax treatment is approved. */
  taxCents: number
  contractTotalCents: number
  minDepositCents: number
  depositCents: number
  remainingCents: number
  schedule: ScheduleItem[]
  /** Savings vs. normal price: settlement discount + member discount. */
  totalSavingsCents: number
  activationDate: string
  termEndDate: string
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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error(`Invalid date: ${s}`)
  const [y, m, d] = s.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d))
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

  const tier = tierFor(config, members)
  const familyCredits = members
  const giftCredits = config.giftCredits

  // Core plan: settlement discount applies here ONLY.
  const normalCents = familyCredits * config.familyCreditPriceCents + giftCredits * config.giftCreditPriceCents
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

  // Deposit: confirmed rule ≥ 35%. Pay-in-full → 100%.
  const minDepositCents =
    settlement.installmentCount === 0 ? contractTotalCents : applyBpsCeil(contractTotalCents, config.minDepositBps)
  let depositCents = input.depositCents ?? minDepositCents
  if (!Number.isInteger(depositCents) || depositCents < minDepositCents) {
    throw new QuoteError("deposit_below_min", `The deposit must be at least ${minDepositCents} cents.`)
  }
  if (depositCents > contractTotalCents) {
    throw new QuoteError("deposit_above_total", "The deposit cannot exceed the contract total.")
  }
  if (settlement.installmentCount === 0) depositCents = contractTotalCents

  const activationDate = input.activationDate ?? toIsoDate(today)
  parseIsoDate(activationDate)
  const termEndDate = addMonths(activationDate, config.termMonths)
  const remainingCents = contractTotalCents - depositCents

  const schedule: ScheduleItem[] = [
    {
      seq: 0,
      kind: settlement.installmentCount === 0 || remainingCents === 0 ? "full" : "deposit",
      dueDate: activationDate,
      amountCents: depositCents,
    },
  ]
  if (remainingCents > 0) {
    const n = settlement.installmentCount
    const base = Math.floor(remainingCents / n)
    const lastAdjust = remainingCents - base * n // final rounding adjustment to the cent
    for (let i = 1; i <= n; i++) {
      // Spread installments evenly up to the settlement deadline.
      const monthOffset = Math.round((i * settlement.settleWithinMonths) / n)
      schedule.push({
        seq: i,
        kind: "installment",
        dueDate: addMonths(activationDate, monthOffset),
        amountCents: base + (i === n ? lastAdjust : 0),
      })
    }
  }

  return {
    configVersion: config.version,
    configApproved: config.approved,
    members,
    familyCredits,
    giftCredits,
    totalIncludedCredits: familyCredits + giftCredits,
    tier: { label: tier.label, memberDiscountBps: tier.memberDiscountBps },
    settlement: { id: settlement.id, label: settlement.label, settlementDiscountBps: settlement.settlementDiscountBps },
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
    activationDate,
    termEndDate,
  }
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

/** Payment cannot be taken against an unapproved configuration. */
export function assertPayable(config: MembershipConfig): void {
  if (!config.approved) {
    throw new Error(`Membership config ${config.version} is not approved; payments are disabled.`)
  }
}

export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : ""
  const abs = Math.abs(cents)
  const dollars = Math.floor(abs / 100).toLocaleString("en-US")
  return `${sign}$${dollars}.${String(abs % 100).padStart(2, "0")}`
}
