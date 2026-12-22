// lib/membership/summary.ts — the plan summary used in customer messages.
// Built from the SAME quote engine as the page, so the totals in an email
// always equal the totals the customer saw.

import { MEMBERSHIP_CONFIG, type MembershipConfig, type SettlementOption } from "./config"
import { buildQuote, formatCents, type PaymentMethod } from "./quote"

export type PlanSummary = {
  familySessions: number
  giftSessions: number
  planLabel: string
  membershipUsd: string
  extrasUsd: string | null
  memberSavingsUsd: string | null
  totalUsd: string
  depositUsd: string
  monthlyPayments: number
  planEnds: string
}

export function waitlistSummary(
  input: {
    members: number
    settlementOptionId?: SettlementOption["id"]
    paymentMethod?: PaymentMethod
    addOns?: { key: string; quantity: number }[]
    depositCents?: number
    activationDate?: string
  },
  config: MembershipConfig = MEMBERSHIP_CONFIG,
): PlanSummary | undefined {
  if (!input.settlementOptionId || input.members > config.maxSelfServiceMembers) return undefined
  const base = { members: input.members, settlementOptionId: input.settlementOptionId, paymentMethod: input.paymentMethod, addOns: input.addOns, activationDate: input.activationDate }
  let q
  try {
    q = buildQuote({ ...base, depositCents: input.depositCents }, config)
  } catch {
    try {
      q = buildQuote(base, config) // deposit out of range → minimum deposit
    } catch {
      return undefined
    }
  }
  return {
    familySessions: q.familyCredits,
    giftSessions: q.giftCredits,
    planLabel: q.settlement.label,
    membershipUsd: formatCents(q.core.netCents),
    extrasUsd: q.addOnLines.length ? formatCents(q.addOnsNetCents) : null,
    memberSavingsUsd: q.memberDiscountTotalCents > 0 ? formatCents(q.memberDiscountTotalCents) : null,
    totalUsd: formatCents(q.contractTotalCents),
    depositUsd: formatCents(q.depositCents),
    monthlyPayments: q.schedule.length - 1,
    planEnds: `December 31, ${q.termEndDate.slice(0, 4)}`,
  }
}
