// lib/membership/credits.ts
//
// PROPOSED payment-protection control (brief §5): included credits are
// released in proportion to cleared payments, so a member cannot use every
// session after paying only the deposit. Not a public rule until approved.
//
// Model: one shared release pool across the separately tracked family and
// gift categories, equal-value credits. Cleared payments are allocated to
// the core plan pro rata (core net / contract total), so add-on money does
// not unlock core credits faster or slower than its share.

export type CreditCategory = "family" | "gift"
export type CreditStatus = "locked" | "available" | "reserved" | "redeemed" | "reversed"

export type ReleaseInput = {
  totalCredits: number
  coreNetCents: number
  contractTotalCents: number
  /** Sum of VERIFIED cleared payments (webhook-confirmed), net of refunds. */
  clearedCents: number
  /** Credits already reserved or redeemed (any category). */
  usedCredits: number
}

export function releasedCredits(input: ReleaseInput): number {
  const { totalCredits, coreNetCents, contractTotalCents, clearedCents } = input
  if (contractTotalCents <= 0 || coreNetCents <= 0) return 0
  const cleared = Math.max(0, Math.min(clearedCents, contractTotalCents))
  if (cleared >= contractTotalCents) return totalCredits
  // Core share of cleared money, integer math: cleared × core / total
  const coreCleared = Math.floor((cleared * coreNetCents) / contractTotalCents)
  const released = Math.floor((coreCleared * totalCredits) / coreNetCents)
  return Math.min(totalCredits, Math.max(0, released))
}

/** Credits the member may reserve right now. */
export function availableToReserve(input: ReleaseInput): number {
  return Math.max(0, releasedCredits(input) - input.usedCredits)
}

/**
 * PROPOSED accelerated payoff (brief §5, needs approval before automation):
 * amount still owed to settle at a faster tier, using the ORIGINAL normal
 * core price. Never below zero; an overpayment is returned as `creditCents`
 * for staff to handle under the approved refund/credit policy.
 */
export function acceleratedPayoff(args: {
  normalCoreCents: number
  fasterTierBps: number
  addOnsNetCents: number
  clearedCents: number
}): { payoffCents: number; creditCents: number; revisedTotalCents: number } {
  const discount = Math.floor((args.normalCoreCents * args.fasterTierBps + 5000) / 10000)
  const revisedTotalCents = args.normalCoreCents - discount + args.addOnsNetCents
  const diff = revisedTotalCents - args.clearedCents
  return {
    revisedTotalCents,
    payoffCents: Math.max(0, diff),
    creditCents: Math.max(0, -diff),
  }
}
