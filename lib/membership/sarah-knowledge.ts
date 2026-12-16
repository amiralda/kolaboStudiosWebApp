// lib/membership/sarah-knowledge.ts
//
// What Sarah (the website chat assistant) knows about the Kolabo Family
// Membership. Every number is generated from the same config and quote
// engine as the page, so Sarah can never quote a different price.
// Added to Sarah's instructions only while the membership page is live
// (see app/api/chat/route.ts).

import { MEMBERSHIP_CONFIG as C } from "./config"
import { buildQuote, creditRedemption, formatCents } from "./quote"
import { SERVICES, type ServiceKey } from "../booking-services"

const usd = (cents: number) => formatCents(cents).replace(/\.00$/, "")
const pct = (bps: number) => `${bps / 100}%`
const LINK = "kolabostudios.com/family-membership?src=sarah"

function priceTable(): string {
  const rows: string[] = []
  for (let n = C.minMembers; n <= C.maxSelfServiceMembers; n++) {
    const q = buildQuote({ members: n, settlementOptionId: "12m", activationDate: C.programStartDate }, C)
    const full = buildQuote({ members: n, settlementOptionId: "full", activationDate: C.programStartDate }, C)
    rows.push(
      `- ${n} family members: ${q.totalIncludedCredits} sessions (${n} family + 2 to gift), regular price ${usd(q.core.normalCents)}, ` +
        `or ${usd(full.contractTotalCents)} if paid in full; member discount on extras ${pct(q.tier.memberDiscountBps)}`,
    )
  }
  return rows.join("\n")
}

function sessionLists(): { standard: string; premium: string; excluded: string } {
  const keys = Object.keys(C.creditUse) as ServiceKey[]
  const seen = new Set<string>()
  const standard: string[] = []
  const premium: string[] = []
  const excluded: string[] = []
  for (const k of keys) {
    const name = SERVICES[k].name
    if (C.creditUse[k] === "excluded") {
      if (!seen.has(name)) excluded.push(name)
    } else if (C.creditUse[k] === "standard") {
      if (!seen.has(name)) standard.push(`${name} (regular price ${usd(SERVICES[k].priceUsd * 100)})`)
    } else {
      premium.push(`${SERVICES[k].label}: 1 session + ${usd(creditRedemption(C, k).upgradeFeeCents)} upgrade fee`)
    }
    seen.add(name)
  }
  return { standard: standard.join(", "), premium: premium.join("; "), excluded: excluded.join(", ") }
}

function exampleSchedules(): string {
  const jan12 = buildQuote({ members: 4, settlementOptionId: "12m", activationDate: "2027-01-01" }, C)
  const jan6 = buildQuote({ members: 4, settlementOptionId: "6m", activationDate: "2027-01-01" }, C)
  const oct3 = buildQuote({ members: 4, settlementOptionId: "3m", activationDate: "2027-10-01" }, C)
  const inst = (q: typeof jan12) => q.schedule.filter((s) => s.kind === "installment")
  const autopay = buildQuote({ members: 4, settlementOptionId: "12m", activationDate: "2027-01-01", paymentMethod: "autopay" }, C)
  return [
    `- Family of 4, joining January, pay over 12 months: ${usd(jan12.contractTotalCents)} total = ${formatCents(jan12.depositCents)} deposit, then ${inst(jan12).length} monthly payments of about ${formatCents(inst(jan12)[0].amountCents)}.`,
    `- Family of 4, joining January, pay over 6 months: ${usd(jan6.contractTotalCents)} total (saves ${usd(jan6.core.settlementDiscountCents)}) = ${formatCents(jan6.depositCents)} deposit, then ${inst(jan6).length} monthly payments of about ${formatCents(inst(jan6)[0].amountCents)}.`,
    `- Family of 4, joining October 1, pay over 3 months: ${usd(oct3.contractTotalCents)} total = ${formatCents(oct3.depositCents)} deposit, then ${formatCents(inst(oct3)[0].amountCents)} on November 1 and December 1.`,
    `- Auto-pay example: family of 4 on the 12-month plan earns about ${autopay.projectedAutopayPoints} points, worth ${usd(autopay.projectedAutopayCreditCents)} in credit.`,
  ].join("\n")
}

function eligibleExtras(): string {
  return C.addOns
    .filter((a) => a.kind === "service" && a.memberDiscountEligible)
    .map((a) => SERVICES[a.key.replace("service:", "") as ServiceKey]?.name ?? a.label)
    .join(", ")
}

export function membershipKnowledge(): string {
  const s = sessionLists()
  const ladder = C.settlementOptions
    .map((o) => `${o.label}: ${o.settlementDiscountBps > 0 ? `save ${pct(o.settlementDiscountBps)}` : "regular price"}`)
    .join(" · ")
  const tiers = C.tiers.map((t) => `${t.minMembers} members ${pct(t.memberDiscountBps)}`).join(", ")
  return `
## Kolabo Family Membership (NEW — waitlist open now)
Slogan: "${C.slogan}"
Page (plan builder + waitlist): ${LINK}

### Status — say this clearly
- Enrollment is NOT open yet. Families can build their plan and JOIN THE WAITLIST now. No payment is taken.
- Waitlist members get a confirmation email and are contacted first when enrollment opens.
- Do not promise a date for paid enrollment. The page launches January 1, 2027; paid enrollment opens once everything is ready.
- Never take payment details or sign anyone up in the chat — always send them to the page.

### What it is
An annual photography plan for the whole family. Each registered family member adds one photography session to the year, and every plan also includes 2 extra sessions to GIFT to friends or family.
Price: ${usd(C.creditPriceCents)} per session. Households of ${C.minMembers} to ${C.maxSelfServiceMembers} members can build a plan online; larger families should contact the studio for a custom plan.
${priceTable()}

### Which sessions are included
- Fully included (1 session, no extra cost): ${s.standard}.
- Premium sessions use 1 membership session plus an upgrade fee (the difference from the regular price), paid when booking: ${s.premium}.
- Not available with membership sessions: ${s.excluded}.
- Members get exactly the same photography service as a regular booking, plus priority booking and ${C.memberPerks.freeReschedulesPerSession} free reschedule per session.

### Member discount on extra services
Members save on additional services, for themselves or for a friend/family member: ${tiers}.
Eligible extra services: ${eligibleExtras()}. The member discount does not apply to premium upgrade fees, weddings, or other services not listed.

### Paying
- Payment options: ${ladder}. The discount applies to the membership price only.
- Deposit: at least ${pct(C.minDepositBps)} at enrollment (pay in full = one payment). The deposit is non-refundable. Note: this is different from regular single bookings, which use a 60% deposit.
- Customers choose how to pay monthly payments: a secure invoice by email for each payment, or auto-pay with their card.
- Auto-pay earns points: 1 point per $1 paid automatically; ${C.autopayPoints.pointsPerRedemption} points = ${usd(C.autopayPoints.redemptionValueCents)} credit toward extra services or next year's plan. The deposit does not earn points. Points are usable while the membership is active and expire if the family does not renew.
Examples (exact):
${exampleSchedules()}

### The calendar year
- Every membership ends December 31, whatever month the family joins, and costs the same all year (no partial-year pricing).
- Payments must finish by December, so the later you join, the shorter the payment plans offered: joining in July allows up to 6 months, October up to 3 months, December pay in full only. The page shows only the options available for the month you join.
- Sessions unlock as payments are made: the deposit unlocks the first sessions, and all sessions are unlocked once the last payment clears.
- Sessions and gift sessions must be used by December 31 — unused sessions do not roll over.

### Gift sessions
- 2 photography sessions to give to anyone. They are sessions, not cash or gift cards, and must be used by December 31.

### Cancellation (summary — full terms are shown before enrollment)
The deposit is kept. Sessions already used are charged at the regular catalog price against what was paid, and any remaining amount paid is refunded.

### What Sarah should not do
- Keep membership answers short: give the one fact asked plus the link ${LINK}. Do not recite the whole plan or price table unless asked.
- Do not invent prices, dates or exceptions. If unsure, send them to ${LINK} or the contact page.
- Do not give legal or tax advice about the terms.
- For more than ${C.maxSelfServiceMembers} family members, offer a custom plan via kolabostudios.com/contact.
`
}
