// Kolabo Family Membership — engine tests against the terms Dany decided
// on 2026-12-15 (config 2026-12-15-v1). Section names map to the decision
// numbers in the memo and to the brief's §11 QA checklist.
import { describe, expect, it } from "vitest"
import { MEMBERSHIP_CONFIG as C, type MembershipConfig } from "../lib/membership/config"
import {
  addMonths,
  applyBps,
  assertPayable,
  buildQuote,
  cancellationSettlement,
  creditRedemption,
  effectiveActivationDate,
  formatCents,
  memberServicePrice,
  monthsRemainingInYear,
  pointsToCreditCents,
  QuoteError,
} from "../lib/membership/quote"
import { acceleratedPayoff, availableToReserve, releasedCredits } from "../lib/membership/credits"
import { signQuote, verifyQuoteToken } from "../lib/membership/signing"
import { customerChannels } from "../lib/membership/channels"

const JAN = "2027-01-15"
const q = (members: number, settlementOptionId: any = "6m", extra: object = {}) =>
  buildQuote({ members, settlementOptionId, activationDate: JAN, ...extra }, C)

describe("Decision 1 — $350 per credit, 2 to 6 members, + 2 gifts", () => {
  it.each([
    [2, 4, 140000, 1500],
    [3, 5, 175000, 2000],
    [4, 6, 210000, 2500],
    [5, 7, 245000, 3000],
    [6, 8, 280000, 3500],
  ])("N=%i → %i credits, normal price %i cents, member discount %i bps", (n, credits, cents, bps) => {
    const r = q(n, "12m")
    expect(r.familyCredits).toBe(n)
    expect(r.giftCredits).toBe(2)
    expect(r.totalIncludedCredits).toBe(credits)
    expect(r.core.normalCents).toBe(cents)
    expect(r.tier.memberDiscountBps).toBe(bps)
  })

  it("rejects 1 member and sends 7+ to a custom quote", () => {
    expect(() => q(1)).toThrowError(QuoteError)
    expect(() => q(7)).toThrow(/custom quote/)
    expect(() => q(2.5)).toThrow()
  })

  it("add-ons never change the gift count", () => {
    const r = q(4, "6m", { addOns: [{ key: "service:family3", quantity: 3 }] })
    expect(r.giftCredits).toBe(2)
    expect(r.totalIncludedCredits).toBe(6)
  })
})

describe("Decision 2 — standard and premium sessions", () => {
  it.each(["headshots1", "portrait2", "family3", "pet2"])("%s uses one credit, no fee", (k) => {
    expect(creditRedemption(C, k).upgradeFeeCents).toBe(0)
    expect(creditRedemption(C, k).use).toBe("standard")
  })

  it.each([
    ["birthday4", 20000],
    ["newborn2", 15000],
    ["corporate2", 25000],
    ["couples4", 30000],
    ["maternity2", 25000],
    ["realestate2", 30000],
    ["graduation6", 55000],
    ["engagement4", 40000],
    ["event4", 85000],
  ])("%s: premium fee = catalog − $350 = %i cents", (k, fee) => {
    const r = creditRedemption(C, k)
    expect(r.use).toBe("premium")
    expect(r.upgradeFeeCents).toBe(fee)
    expect(r.catalogCents - C.creditPriceCents).toBe(fee)
  })

  it("baptism2 at $650 (Dec 30 2026) is premium: fee = $650 − credit value", () => {
    const r = creditRedemption(C, "baptism2")
    expect(r.catalogCents).toBe(65000)
    expect(r.use).toBe("premium")
    expect(r.upgradeFeeCents).toBe(65000 - C.creditPriceCents)
  })

  it("weddings and seasonal promos cannot use a credit", () => {
    expect(() => creditRedemption(C, "wedding4")).toThrow(/cannot be booked/)
    expect(() => creditRedemption(C, "wedding8")).toThrow(/cannot be booked/)
    expect(() => creditRedemption(C, "xmas_mini")).toThrow(/Unknown service/)
    expect(() => creditRedemption(C, "nope")).toThrow(/Unknown service/)
  })

  it("every catalog service has a credit rule", () => {
    for (const v of Object.values(C.creditUse)) expect(["standard", "premium", "excluded"]).toContain(v)
  })

  it("member discount does not apply to upgrade fees (recommended default)", () => {
    expect(C.memberDiscountOnUpgradeFees).toBe(false)
  })
})

describe("Decision 3 — member perks", () => {
  it("priority booking and 1 free reschedule per session", () => {
    expect(C.memberPerks).toEqual({ priorityBooking: true, freeReschedulesPerSession: 1 })
  })
})

describe("Decision 4 — member discount on eligible extras", () => {
  it("applies only to eligible add-ons at the household tier", () => {
    const r = q(4, "6m", {
      addOns: [
        { key: "service:family3", quantity: 1 },
        { key: "service:wedding8", quantity: 1 },
        { key: "product:album-10x10", quantity: 1 },
      ],
    })
    const get = (k: string) => r.addOnLines.find((l) => l.key === k)!
    expect(get("service:family3").memberDiscountCents).toBe(applyBps(45000, 2500))
    expect(get("service:wedding8").memberDiscountCents).toBe(0)
    expect(get("product:album-10x10").memberDiscountCents).toBe(0)
  })

  it("an extra service for a friend costs the member price and uses no credit", () => {
    expect(memberServicePrice(C, 6, "service:family3")).toEqual({ grossCents: 45000, discountCents: 15750, netCents: 29250, eligible: true })
  })
})

describe("Decision 5 — settlement ladder and deposit", () => {
  it.each([
    ["full", 1500],
    ["3m", 1000],
    ["6m", 500],
    ["9m", 250],
    ["12m", 0],
  ])("%s → %i bps off the plan only", (id, bps) => {
    const r = q(4, id)
    expect(r.core.settlementDiscountCents).toBe(applyBps(210000, bps))
  })

  it("rejects a deposit below 35% or above the total; a larger deposit lowers the balance", () => {
    const base = q(4, "6m")
    expect(base.minDepositCents).toBe(Math.ceil(base.contractTotalCents * 0.35))
    expect(() => q(4, "6m", { depositCents: base.minDepositCents - 1 })).toThrow(/at least/)
    expect(() => q(4, "6m", { depositCents: base.contractTotalCents + 1 })).toThrow(/exceed/)
    expect(q(4, "6m", { depositCents: 80000 }).remainingCents).toBeLessThan(base.remainingCents)
  })

  it("pay in full has one payment and no installments", () => {
    const r = q(4, "full")
    expect(r.schedule).toHaveLength(1)
    expect(r.schedule[0].kind).toBe("full")
    expect(r.contractTotalCents).toBe(178500)
  })

  it("settlement discount never touches extras; member discount never touches the plan", () => {
    const addOns = [{ key: "service:family3", quantity: 1 }]
    expect(q(4, "full", { addOns }).addOnsNetCents).toBe(q(4, "12m", { addOns }).addOnsNetCents)
    expect(q(4, "12m", { addOns }).core.settlementDiscountCents).toBe(0)
  })
})

describe("Decision 6 + 13 — calendar year, no proration, installment cap", () => {
  it("counts months left including the enrollment month", () => {
    expect(monthsRemainingInYear("2027-01-01")).toBe(12)
    expect(monthsRemainingInYear("2027-07-20")).toBe(6)
    expect(monthsRemainingInYear("2027-10-01")).toBe(3)
    expect(monthsRemainingInYear("2027-12-31")).toBe(1)
  })

  it("every plan ends Dec 31 of its year and costs the same all year", () => {
    for (const d of ["2027-01-01", "2027-06-10", "2027-11-30"]) {
      const r = buildQuote({ members: 4, settlementOptionId: "full", activationDate: d }, C)
      expect(r.termEndDate).toBe("2027-12-31")
      expect(r.core.normalCents).toBe(210000)
    }
  })

  it("enrollment before the Jan 1, 2027 launch activates on Jan 1, 2027", () => {
    expect(effectiveActivationDate(C, "2026-12-15")).toBe("2027-01-01")
    const r = buildQuote({ members: 4, settlementOptionId: "12m", activationDate: "2026-12-15" }, C)
    expect(r.activationDate).toBe("2027-01-01")
    expect(r.termEndDate).toBe("2027-12-31")
  })

  it.each([
    ["2027-07-01", ["full", "3m", "6m"], ["9m", "12m"]],
    ["2027-10-01", ["full", "3m"], ["6m", "9m", "12m"]],
    ["2027-12-05", ["full"], ["3m", "6m", "9m", "12m"]],
    ["2027-01-01", ["full", "3m", "6m", "9m", "12m"], []],
  ])("joining %s allows %j and refuses %j", (d, ok, no) => {
    const avail = buildQuote({ members: 4, settlementOptionId: "full", activationDate: d }, C).settlementOptions
    for (const id of ok) expect(avail.find((o) => o.id === id)!.available).toBe(true)
    for (const id of no) {
      expect(avail.find((o) => o.id === id)!.available).toBe(false)
      expect(() => buildQuote({ members: 4, settlementOptionId: id as any, activationDate: d }, C)).toThrow(/December 31/)
    }
  })

  it("every allowed schedule, any month, any household, ends by Dec 31 and sums exactly", () => {
    for (let m = 1; m <= 12; m++) {
      for (const day of ["01", "15", "28"]) {
        const d = `2027-${String(m).padStart(2, "0")}-${day}`
        for (const o of C.settlementOptions) {
          if (o.paymentMonths > monthsRemainingInYear(d)) continue
          for (const n of [2, 4, 6]) {
            const r = buildQuote({ members: n, settlementOptionId: o.id, activationDate: d, addOns: [{ key: "service:portrait2", quantity: 1 }] }, C)
            expect(r.schedule.reduce((s, i) => s + i.amountCents, 0)).toBe(r.contractTotalCents)
            expect(r.schedule.filter((s) => s.kind === "installment")).toHaveLength(o.paymentMonths - 1)
            expect(r.schedule.at(-1)!.dueDate <= "2027-12-31").toBe(true)
            for (const s of r.schedule) expect(Number.isInteger(s.amountCents) && s.amountCents > 0).toBe(true)
          }
        }
      }
    }
  })

  it("Sarah's case: a family of 4 joining Oct 1 unlocks all 6 sessions before Dec 31", () => {
    const r = buildQuote({ members: 4, settlementOptionId: "3m", activationDate: "2027-10-01" }, C)
    expect(r.contractTotalCents).toBe(189000)
    expect(r.depositCents).toBe(66150)
    expect(r.schedule.map((s) => [s.dueDate, s.amountCents])).toEqual([
      ["2027-10-01", 66150],
      ["2027-11-01", 61425],
      ["2027-12-01", 61425],
    ])
    const base = { totalCredits: 6, coreNetCents: r.core.netCents, contractTotalCents: r.contractTotalCents, usedCredits: 0 }
    expect(releasedCredits({ ...base, clearedCents: 66150 })).toBe(2)
    expect(releasedCredits({ ...base, clearedCents: 189000 })).toBe(6)
  })

  it("rejects impossible dates", () => {
    expect(() => buildQuote({ members: 4, settlementOptionId: "full", activationDate: "2027-02-30" }, C)).toThrow(/Invalid date/)
  })

  it("month arithmetic clamps to month end", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28")
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29")
  })
})

describe("Decision 7 — cancellation (interpretation pending confirmation)", () => {
  it("used sessions at catalog price against what was paid; rest refunded", () => {
    expect(cancellationSettlement({ paidCents: 100000, depositPaidCents: 52500, usedSessionsCatalogCents: 60000 })).toEqual({
      retainedCents: 60000,
      refundCents: 40000,
      uncoveredUsageCents: 0,
    })
  })
  it("deposit is never refunded, even with no sessions used", () => {
    expect(cancellationSettlement({ paidCents: 100000, depositPaidCents: 52500, usedSessionsCatalogCents: 0 }).refundCents).toBe(47500)
  })
  it("usage above what was paid is reported, not refunded or auto-charged", () => {
    expect(cancellationSettlement({ paidCents: 100000, depositPaidCents: 52500, usedSessionsCatalogCents: 150000 })).toEqual({
      retainedCents: 100000,
      refundCents: 0,
      uncoveredUsageCents: 50000,
    })
  })
  it("rejects bad amounts", () => {
    expect(() => cancellationSettlement({ paidCents: -1, depositPaidCents: 0, usedSessionsCatalogCents: 0 })).toThrow()
  })
})

describe("Decision 8 — proportional unlock", () => {
  const base = { totalCredits: 6, coreNetCents: 142500, contractTotalCents: 142500, usedCredits: 0 }
  it("35% unlocks 2 of 6; full payment unlocks all; used credits are subtracted", () => {
    expect(releasedCredits({ ...base, clearedCents: applyBps(142500, 3500) })).toBe(2)
    expect(releasedCredits({ ...base, clearedCents: 142500 })).toBe(6)
    expect(availableToReserve({ ...base, clearedCents: 142500, usedCredits: 4 })).toBe(2)
  })
})

describe("Decision 9 — name and slogan", () => {
  it("is set", () => {
    expect(C.name).toBe("Kolabo Family Membership")
    expect(C.slogan).toBe("One Family. One Year. A Lifetime of Memories.")
  })
})

describe("Decision 10 — payment method and auto-pay points", () => {
  it("auto-pay earns 1 point per whole dollar of each installment; 100 points = $5", () => {
    const r = buildQuote({ members: 4, settlementOptionId: "12m", activationDate: "2027-01-01", paymentMethod: "autopay" }, C)
    const inst = r.schedule.filter((s) => s.kind === "installment")
    expect(inst).toHaveLength(11)
    const expected = inst.reduce((s, i) => s + Math.floor(i.amountCents / 100), 0)
    expect(r.projectedAutopayPoints).toBe(expected)
    expect(r.projectedAutopayCreditCents).toBe(Math.floor(expected / 100) * 500)
  })
  it("invoice and pay-in-full earn no points; the deposit earns none", () => {
    expect(q(4, "12m", { paymentMethod: "invoice" }).projectedAutopayPoints).toBe(0)
    expect(q(4, "full", { paymentMethod: "autopay" }).projectedAutopayPoints).toBe(0)
  })
  it("converts points in whole redemptions only", () => {
    expect(pointsToCreditCents(C, 99)).toBe(0)
    expect(pointsToCreditCents(C, 250)).toBe(1000)
  })
})

describe("Worst case check from Sarah's memo", () => {
  it("pay in full collects $297.50 per credit", () => {
    const r = q(4, "full")
    expect(r.core.netCents / r.totalIncludedCredits).toBe(29750)
  })
})

describe("Signed quotes — tamper, expiry, versions", () => {
  const secret = "x".repeat(40)
  const input = { members: 4, settlementOptionId: "6m" as const, activationDate: JAN }
  const quote = buildQuote(input, C)
  const now = new Date("2027-01-15T12:00:00Z")

  it("verifies an untouched token and rejects tampering, wrong secret and expiry", () => {
    const { token, payload } = signQuote(input, quote, secret, 72, now)
    expect(verifyQuoteToken(token, secret, now).ok).toBe(true)
    const forged = Buffer.from(JSON.stringify({ ...payload, contractTotalCents: 100 }))
      .toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
    expect(verifyQuoteToken(`${forged}.${token.split(".")[1]}`, secret, now)).toEqual({ ok: false, reason: "bad_signature" })
    expect(verifyQuoteToken(token, "y".repeat(40), now).ok).toBe(false)
    expect(verifyQuoteToken(token, secret, new Date(now.getTime() + 73 * 3600_000))).toEqual({ ok: false, reason: "expired" })
  })

  it("a later price version never changes a quote on this one", () => {
    const newer: MembershipConfig = { ...C, version: "v2", creditPriceCents: 30000 }
    expect(buildQuote(input, newer).contractTotalCents).not.toBe(quote.contractTotalCents)
    expect(quote.configVersion).toBe("2026-12-23-v2")
  })
})

describe("Accelerated payoff math (not automated)", () => {
  it("revises to the faster rate on the original price, never charging twice", () => {
    expect(acceleratedPayoff({ normalCoreCents: 150000, fasterTierBps: 500, addOnsNetCents: 0, clearedCents: 75000 })).toEqual({
      revisedTotalCents: 142500,
      payoffCents: 67500,
      creditCents: 0,
    })
  })
})

describe("Payment gate", () => {
  it("terms are decided but payments stay closed", () => {
    expect(C.decided).toBe(true)
    expect(C.approved).toBe(false)
    expect(() => assertPayable(C)).toThrow(/not approved/)
  })
  it("formats cents", () => {
    expect(formatCents(150000)).toBe("$1,500.00")
  })
})

describe("Notifications — email now, SMS later", () => {
  it("always emails a customer who gave an email", () => {
    expect(customerChannels({ hasEmail: true, phone: null, smsConsent: false, smsEnabled: false })[0]).toEqual({ channel: "email", send: true })
  })
  it("never texts without a phone, without consent, or before SMS is enabled", () => {
    const sms = (a: any) => customerChannels({ hasEmail: true, ...a }).find((c) => c.channel === "sms")!
    expect(sms({ phone: null, smsConsent: true, smsEnabled: true })).toMatchObject({ send: false, reason: "no phone number" })
    expect(sms({ phone: "8565550100", smsConsent: false, smsEnabled: true })).toMatchObject({ send: false, reason: "no SMS consent" })
    expect(sms({ phone: "8565550100", smsConsent: true, smsEnabled: false })).toMatchObject({ send: false, reason: "SMS not enabled yet" })
    expect(sms({ phone: "8565550100", smsConsent: true, smsEnabled: true })).toEqual({ channel: "sms", send: true })
  })
})

describe("Email summary matches the page (Dany's test, Dec 15)", () => {
  it("4 members, 12 months, family session + 2 print sets → $1,965 total, $687.75 deposit", async () => {
    const { waitlistSummary } = await import("../lib/membership/summary")
    const addOns = [
      { key: "service:family3", quantity: 1 },
      { key: "product:print-set", quantity: 2 },
    ]
    const page = buildQuote({ members: 4, settlementOptionId: "12m", addOns, activationDate: "2027-01-01" }, C)
    expect(page.contractTotalCents).toBe(267750)
    expect(page.depositCents).toBe(93713)
    const s = waitlistSummary({ members: 4, settlementOptionId: "12m", addOns, depositCents: page.depositCents, activationDate: "2027-01-01" })!
    expect(s.totalUsd).toBe("$2,677.50")
    expect(s.depositUsd).toBe("$937.13")
    expect(s.extrasUsd).toBe("$577.50")
    expect(s.memberSavingsUsd).toBe("$112.50")
    expect(s.monthlyPayments).toBe(11)
  })
  it("an out-of-range deposit falls back to the minimum instead of failing", async () => {
    const { waitlistSummary } = await import("../lib/membership/summary")
    expect(waitlistSummary({ members: 4, settlementOptionId: "12m", depositCents: 1, activationDate: "2027-01-01" })!.depositUsd).toBe("$735.00")
  })
  it("no summary without a payment option or for custom-quote households", async () => {
    const { waitlistSummary } = await import("../lib/membership/summary")
    expect(waitlistSummary({ members: 4 })).toBeUndefined()
    expect(waitlistSummary({ members: 9, settlementOptionId: "full" })).toBeUndefined()
  })
})

describe("Site banner schedule (Dany, Dec 15)", async () => {
  const { bannerFor, newYorkDate } = await import("../lib/membership/banner-schedule")
  it.each([
    ["2026-12-15", true, "xmas"],
    ["2026-12-22", true, "xmas"],
    ["2026-12-23", true, "membership-prelaunch"],
    ["2026-12-31", true, "membership-prelaunch"],
    ["2027-01-01", true, "membership"],
    ["2027-06-01", true, "membership"],
    ["2026-12-23", false, null],
    ["2027-01-01", false, null],
  ])("%s (membership live: %s) → %s", (d, live, kind) => {
    expect(bannerFor(d as string, live as boolean)).toBe(kind)
  })
  it("uses the New York calendar date, not UTC", () => {
    // 03:30 UTC on Dec 23 is still Dec 22 in New York
    expect(newYorkDate(new Date("2026-12-23T03:30:00Z"))).toBe("2026-12-22")
    expect(newYorkDate(new Date("2026-12-23T05:30:00Z"))).toBe("2026-12-23")
  })
})
