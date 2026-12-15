// Kolabo Family Membership — engine tests.
// Each describe block maps to a line of the brief's §11 QA acceptance checklist.
import { describe, expect, it } from "vitest"
import { PROVISIONAL_CONFIG as C, type MembershipConfig } from "../lib/membership/config"
import {
  addMonths,
  applyBps,
  assertPayable,
  buildQuote,
  formatCents,
  memberServicePrice,
  QuoteError,
} from "../lib/membership/quote"
import { acceleratedPayoff, availableToReserve, releasedCredits } from "../lib/membership/credits"
import { signQuote, verifyQuoteToken } from "../lib/membership/signing"

const ACT = "2027-01-15"
const q = (members: number, settlementOptionId: any = "6m", extra: object = {}) =>
  buildQuote({ members, settlementOptionId, activationDate: ACT, ...extra }, C)

describe("QA 1 — entitlements and tiers", () => {
  it.each([
    [2, 4, 1500],
    [3, 5, 2000],
    [4, 6, 2500],
    [5, 7, 3000],
    [6, 8, 3500],
    [9, 11, 3500],
  ])("N=%i → %i total sessions, %i bps member discount, exactly 2 gifts", (n, total, bps) => {
    const r = q(n)
    expect(r.familyCredits).toBe(n)
    expect(r.giftCredits).toBe(2)
    expect(r.totalIncludedCredits).toBe(total)
    expect(r.tier.memberDiscountBps).toBe(bps)
  })

  it("rejects households below the minimum and routes large ones to a custom quote", () => {
    expect(() => q(1)).toThrowError(QuoteError)
    expect(() => q(C.maxSelfServiceMembers + 1)).toThrow(/custom quote/)
    expect(() => q(2.5)).toThrow()
  })

  it("buying add-ons never changes the gift-credit count", () => {
    const r = q(4, "6m", { addOns: [{ key: "service:family3", quantity: 3 }] })
    expect(r.giftCredits).toBe(2)
    expect(r.totalIncludedCredits).toBe(6)
  })
})

describe("Brief §5 worked example (TEST DATA)", () => {
  it("household of 4, $1,200 core, 6-month option", () => {
    const r = q(4, "6m")
    expect(r.core.normalCents).toBe(120000)
    expect(r.core.settlementDiscountCents).toBe(6000)
    expect(r.core.netCents).toBe(114000)
    expect(r.minDepositCents).toBe(39900)
    expect(r.remainingCents).toBe(74100)
    const inst = r.schedule.filter((s) => s.kind === "installment")
    expect(inst).toHaveLength(6)
    expect(inst.every((s) => s.amountCents === 12350)).toBe(true)
  })

  it("member discount on an eligible $200 service is $50 → $150", () => {
    const fake: MembershipConfig = {
      ...C,
      addOns: [{ key: "x", label: "x", priceCents: 20000, memberDiscountEligible: true, kind: "service" }],
    }
    expect(memberServicePrice(fake, 4, "x")).toEqual({ grossCents: 20000, discountCents: 5000, netCents: 15000, eligible: true })
  })
})

describe("QA 2 — settlement rates, deposits, schedules", () => {
  it.each(C.settlementOptions.map((o) => [o.id, o.installmentCount, o.settleWithinMonths]))(
    "%s: schedule sums to contract total and ends by the deadline",
    (id, count, months) => {
      for (const n of [2, 3, 4, 5, 6, 7]) {
        const r = q(n, id, { addOns: [{ key: "service:portrait2", quantity: 1 }, { key: "product:print-set", quantity: 1 }] })
        const sum = r.schedule.reduce((s, i) => s + i.amountCents, 0)
        expect(sum).toBe(r.contractTotalCents)
        expect(r.schedule.filter((s) => s.kind === "installment")).toHaveLength(count as number)
        const last = r.schedule[r.schedule.length - 1].dueDate
        expect(last <= addMonths(ACT, months as number)).toBe(true)
        expect(last <= r.termEndDate).toBe(true)
        for (const s of r.schedule) expect(Number.isInteger(s.amountCents) && s.amountCents > 0).toBe(true)
      }
    },
  )

  it("rejects a deposit below 35% and above the total", () => {
    const base = q(4, "6m")
    expect(() => q(4, "6m", { depositCents: base.minDepositCents - 1 })).toThrow(/at least/)
    expect(() => q(4, "6m", { depositCents: base.contractTotalCents + 1 })).toThrow(/exceed/)
  })

  it("a higher deposit reduces the remaining balance", () => {
    const base = q(4, "6m")
    const more = q(4, "6m", { depositCents: 60000 })
    expect(more.remainingCents).toBe(base.contractTotalCents - 60000)
    expect(more.remainingCents).toBeLessThan(base.remainingCents)
  })

  it("pay in full has no installments", () => {
    const r = q(4, "full")
    expect(r.schedule).toHaveLength(1)
    expect(r.schedule[0].kind).toBe("full")
    expect(r.depositCents).toBe(r.contractTotalCents)
    expect(r.remainingCents).toBe(0)
  })

  it("rounding remainder goes on the final installment", () => {
    const fake: MembershipConfig = { ...C, familyCreditPriceCents: 10001, giftCreditPriceCents: 10001 }
    const r = buildQuote({ members: 3, settlementOptionId: "9m", activationDate: ACT }, fake)
    const inst = r.schedule.filter((s) => s.kind === "installment")
    const base = inst[0].amountCents
    expect(inst.slice(0, -1).every((s) => s.amountCents === base)).toBe(true)
    expect(inst[inst.length - 1].amountCents).toBeGreaterThanOrEqual(base)
    expect(r.schedule.reduce((s, i) => s + i.amountCents, 0)).toBe(r.contractTotalCents)
  })

  it("end-of-month activation clamps due dates", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28")
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29")
    expect(addMonths("2027-12-15", 1)).toBe("2028-01-15")
  })
})

describe("QA 3 — no accidental stacking", () => {
  it("settlement discount touches only the core plan; member discount only eligible add-ons", () => {
    const addOns = [
      { key: "service:family3", quantity: 1 }, // eligible
      { key: "service:wedding8", quantity: 1 }, // excluded
      { key: "product:album-10x10", quantity: 1 }, // product, not eligible
    ]
    const full = q(4, "full", { addOns })
    const slow = q(4, "12m", { addOns })
    // Add-on totals identical regardless of payment speed
    expect(full.addOnsNetCents).toBe(slow.addOnsNetCents)
    const fam = full.addOnLines.find((l) => l.key === "service:family3")!
    const wed = full.addOnLines.find((l) => l.key === "service:wedding8")!
    const alb = full.addOnLines.find((l) => l.key === "product:album-10x10")!
    expect(fam.memberDiscountCents).toBe(applyBps(30000, 2500))
    expect(wed.memberDiscountCents).toBe(0)
    expect(alb.memberDiscountCents).toBe(0)
    expect(full.core.settlementDiscountCents).toBe(applyBps(full.core.normalCents, 1500))
    expect(slow.core.settlementDiscountCents).toBe(0)
  })

  it("rejects unknown add-ons and bad quantities", () => {
    expect(() => q(4, "6m", { addOns: [{ key: "service:hacked", quantity: 1 }] })).toThrow(/Unknown add-on/)
    expect(() => q(4, "6m", { addOns: [{ key: "service:family3", quantity: 0 }] })).toThrow()
    expect(() => q(4, "6m", { addOns: [{ key: "service:family3", quantity: 99 }] })).toThrow()
  })

  it("unknown payment option rejected", () => {
    expect(() => q(4, "24m")).toThrow(/payment option/)
  })
})

describe("QA 4 — signed quotes: tamper, expiry, price changes", () => {
  const secret = "x".repeat(40)
  const input = { members: 4, settlementOptionId: "6m" as const, activationDate: ACT }
  const quote = buildQuote(input, C)
  const now = new Date("2027-01-15T12:00:00Z")

  it("verifies an untouched token", () => {
    const { token } = signQuote(input, quote, secret, 72, now)
    const v = verifyQuoteToken(token, secret, now)
    expect(v.ok).toBe(true)
    if (v.ok) expect(v.payload.contractTotalCents).toBe(114000)
  })

  it("rejects a tampered payload", () => {
    const { token, payload } = signQuote(input, quote, secret, 72, now)
    const forged = Buffer.from(JSON.stringify({ ...payload, contractTotalCents: 100 }))
      .toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
    expect(verifyQuoteToken(`${forged}.${token.split(".")[1]}`, secret, now)).toEqual({ ok: false, reason: "bad_signature" })
    expect(verifyQuoteToken(token, "y".repeat(40), now).ok).toBe(false)
    expect(verifyQuoteToken("garbage", secret, now)).toEqual({ ok: false, reason: "malformed" })
  })

  it("rejects an expired token", () => {
    const { token } = signQuote(input, quote, secret, 72, now)
    expect(verifyQuoteToken(token, secret, new Date(now.getTime() + 73 * 3600_000))).toEqual({ ok: false, reason: "expired" })
  })

  it("a new price version does not change a quote built on the old one", () => {
    const newer: MembershipConfig = { ...C, version: "v1", familyCreditPriceCents: 30000 }
    expect(buildQuote(input, newer).contractTotalCents).not.toBe(quote.contractTotalCents)
    expect(buildQuote(input, C).contractTotalCents).toBe(quote.contractTotalCents)
    expect(quote.configVersion).toBe(C.version)
  })

  it("refuses a short secret", () => {
    expect(() => signQuote(input, quote, "short", 72)).toThrow()
  })
})

describe("QA 6 — credit release (proposed control)", () => {
  const base = { totalCredits: 6, coreNetCents: 114000, contractTotalCents: 114000, usedCredits: 0 }
  it("35% of a six-credit plan unlocks two credits, not six", () => {
    expect(releasedCredits({ ...base, clearedCents: 39900 })).toBe(2)
  })
  it("full payment unlocks all; zero unlocks none; overpayment is capped", () => {
    expect(releasedCredits({ ...base, clearedCents: 114000 })).toBe(6)
    expect(releasedCredits({ ...base, clearedCents: 0 })).toBe(0)
    expect(releasedCredits({ ...base, clearedCents: 999999 })).toBe(6)
  })
  it("subtracts credits already reserved or redeemed", () => {
    expect(availableToReserve({ ...base, clearedCents: 39900, usedCredits: 2 })).toBe(0)
    expect(availableToReserve({ ...base, clearedCents: 76000, usedCredits: 2 })).toBe(2)
  })
  it("add-on money only unlocks its core share", () => {
    // contract 154000 = core 114000 + add-ons 40000; 35% deposit = 53900
    const r = releasedCredits({ ...base, contractTotalCents: 154000, clearedCents: 53900 })
    expect(r).toBe(2)
  })
})

describe("Accelerated payoff (proposed, not automated)", () => {
  it("revises to the faster tier using the original normal price, never charging twice", () => {
    // 12m plan, $1,200 core, customer has paid $600, wants the 6-month rate (5%)
    expect(acceleratedPayoff({ normalCoreCents: 120000, fasterTierBps: 500, addOnsNetCents: 0, clearedCents: 60000 })).toEqual({
      revisedTotalCents: 114000,
      payoffCents: 54000,
      creditCents: 0,
    })
    expect(acceleratedPayoff({ normalCoreCents: 120000, fasterTierBps: 500, addOnsNetCents: 0, clearedCents: 118000 }).creditCents).toBe(4000)
  })
})

describe("Approval gate", () => {
  it("the provisional config can never take payment", () => {
    expect(C.approved).toBe(false)
    expect(() => assertPayable(C)).toThrow(/not approved/)
    expect(() => assertPayable({ ...C, approved: true })).not.toThrow()
  })
  it("formats cents", () => {
    expect(formatCents(114000)).toBe("$1,140.00")
    expect(formatCents(12350)).toBe("$123.50")
  })
})
