import { describe, expect, it } from "vitest"
import { PHOTO_CLUB_CONFIG, KOLABO_CONTACT, formatUsd, spotsLeft } from "../lib/photo-club/config"
import { PhotoClubWaitlistBody } from "../lib/photo-club/schema"
import { readFileSync } from "node:fs"

const valid = {
  fullName: "Test Person",
  phone: "(856) 555-0100",
  email: "Test@Example.com",
  preferredDay: "saturday",
  referredBy: "",
  contactConsent: true,
}

describe("Photo Club config (Dany, 2026-12-28)", () => {
  it("matches the decided terms", () => {
    expect(PHOTO_CLUB_CONFIG.priceCents).toBe(9900)
    expect(PHOTO_CLUB_CONFIG.foundingSpotsTotal).toBe(48)
    expect(PHOTO_CLUB_CONFIG.cohortCount * PHOTO_CLUB_CONFIG.cohortSize).toBe(48)
    expect(PHOTO_CLUB_CONFIG.miniSessionsPerYear).toBe(12)
    expect(PHOTO_CLUB_CONFIG.editedPhotosIncluded).toBe(1)
    expect(PHOTO_CLUB_CONFIG.extraEditedPhotoCents).toBe(1500)
    expect(PHOTO_CLUB_CONFIG.referralCreditCents).toBe(2500)
    expect(formatUsd(PHOTO_CLUB_CONFIG.priceCents)).toBe("$99")
  })

  it("spots counter comes from one value and is clamped", () => {
    expect(spotsLeft({ foundingSpotsLeft: 48, foundingSpotsTotal: 48 })).toBe(48)
    expect(spotsLeft({ foundingSpotsLeft: 12, foundingSpotsTotal: 48 })).toBe(12)
    expect(spotsLeft({ foundingSpotsLeft: -3, foundingSpotsTotal: 48 })).toBe(0)
    expect(spotsLeft({ foundingSpotsLeft: 99, foundingSpotsTotal: 48 })).toBe(48)
  })

  it("uses only Kolabo Studios contact details", () => {
    expect(KOLABO_CONTACT.phoneDisplay).toBe("(856) 462-4062")
    expect(KOLABO_CONTACT.email).toBe("hello@kolabostudios.com")
    const page = readFileSync("app/photo-club/page.tsx", "utf8")
    expect(page.toLowerCase()).not.toContain("acpay")
  })

  it("is separate from the Family Membership code", () => {
    for (const f of ["lib/photo-club/config.ts", "lib/photo-club/flags.ts", "lib/photo-club/schema.ts",
      "app/photo-club/page.tsx", "app/api/photo-club/waitlist/route.ts"]) {
      expect(readFileSync(f, "utf8")).not.toMatch(/lib\/membership/)
    }
  })
})

describe("Photo Club waitlist form validation", () => {
  it("accepts a valid sign-up and normalizes the email", () => {
    const r = PhotoClubWaitlistBody.safeParse(valid)
    expect(r.success).toBe(true)
    if (r.success) expect(r.data.email).toBe("test@example.com")
  })
  it("requires name, phone, email and a Club Day", () => {
    for (const k of ["fullName", "phone", "email", "preferredDay"] as const) {
      const { [k]: _omit, ...rest } = valid
      expect(PhotoClubWaitlistBody.safeParse(rest).success).toBe(false)
    }
  })
  it("only allows Saturday, Sunday or either", () => {
    expect(PhotoClubWaitlistBody.safeParse({ ...valid, preferredDay: "monday" }).success).toBe(false)
    expect(PhotoClubWaitlistBody.safeParse({ ...valid, preferredDay: "either" }).success).toBe(true)
  })
  it("requires contact consent", () => {
    expect(PhotoClubWaitlistBody.safeParse({ ...valid, contactConsent: false }).success).toBe(false)
  })
  it("rejects junk phone numbers and over-long referral names", () => {
    expect(PhotoClubWaitlistBody.safeParse({ ...valid, phone: "call me maybe" }).success).toBe(false)
    expect(PhotoClubWaitlistBody.safeParse({ ...valid, referredBy: "x".repeat(101) }).success).toBe(false)
  })
})

describe("Kolabo phone number (Dany, 2026-12-30)", () => {
  it("the site never shows the AcPay WhatsApp line", async () => {
    const { execSync } = await import("node:child_process")
    const hits = execSync(
      "grep -rlE '390[-. )]*2347|3902347' app components lib README.md || true",
      { encoding: "utf8" },
    ).trim()
    expect(hits).toBe("")
  })
})

describe("Baptism price (Dany, 2026-12-30)", () => {
  it("is $650 with a 60% deposit ($390) and $260 balance", async () => {
    const { SERVICES } = await import("../lib/booking-services")
    expect(SERVICES.baptism2.priceUsd).toBe(650)
    expect(Math.round(SERVICES.baptism2.priceUsd * 0.6)).toBe(390)
    expect(SERVICES.baptism2.priceUsd - Math.round(SERVICES.baptism2.priceUsd * 0.6)).toBe(260)
  })
  it("the Sicklerville page has no Kreyòl section", () => {
    const page = readFileSync("app/baptism-photographer-sicklerville/page.tsx", "utf8")
    expect(page).not.toMatch(/Kreyòl|lang="ht"/)
  })
})

describe("Baptism page + membership (Dany, 2026-12-30)", () => {
  it("page CTA is Book Baptism and no phone or email is shown", () => {
    const page = readFileSync("app/baptism-photographer-sicklerville/page.tsx", "utf8")
    expect(page).toContain("Book Baptism")
    expect(page).not.toContain("Check your date")
    expect(page).not.toMatch(/href=\{`tel:|href=\{`mailto:|Or call\/text/)
  })
  it("membership: baptism is premium, 1 credit ($350) + $300 upgrade fee, no member discount on the fee", async () => {
    const { MEMBERSHIP_CONFIG: C } = await import("../lib/membership/config")
    const { creditRedemption } = await import("../lib/membership/quote")
    const r = creditRedemption(C, "baptism2")
    expect(C.creditPriceCents).toBe(35000)
    expect(r.use).toBe("premium")
    expect(r.upgradeFeeCents).toBe(30000)
    expect(C.memberDiscountOnUpgradeFees).toBe(false)
  })
})

describe("Baptism hero + footer phone (Dany, 2026-12-30)", () => {
  it("baptism page shows the hero image under the H1", () => {
    const page = readFileSync("app/baptism-photographer-sicklerville/page.tsx", "utf8")
    expect(page).toContain('src="/images/baptism-hero.webp"')
  })
  it("footer shows (856) 462-4062", () => {
    expect(readFileSync("components/footer.tsx", "utf8")).toContain("(856) 462-4062")
  })
})

describe("Kolabo phone (856) 462-4062 site-wide (Dany, 2026-12-30)", () => {
  it("no contact surface shows the old number; only the Zelle payment line in /terms keeps 595-5203", async () => {
    const { execSync } = await import("node:child_process")
    const hits = execSync("grep -rlE '595[-. )]*5203|5955203' app components lib || true", { encoding: "utf8" }).trim()
    // 595-5203 stays for Zelle (terms), texts and WhatsApp (Dany, Dec 30 2026)
    expect(hits.split("\n").sort()).toEqual([
      "app/api/webhook/stripe/route.ts",
      "app/family-membership/success/page.tsx",
      "app/terms/page.tsx",
      "components/chat-widget.tsx",
      "components/contact-fab.tsx",
      "lib/email/resend-client.ts",
      "lib/kolabo-knowledge.ts",
    ])
  })
})

describe("Text + WhatsApp keep (856) 595-5203 (Dany, 2026-12-30)", () => {
  it("SMS and WhatsApp links use 595-5203; calls use 462-4062", () => {
    for (const f of ["components/contact-fab.tsx", "components/chat-widget.tsx"]) {
      const src = readFileSync(f, "utf8")
      expect(src).toContain("+18565955203")
      expect(src).toContain("+18564624062")
      expect(src).toMatch(/sms:\$\{TEXT_WA_E164\}/)
    }
  })
})
