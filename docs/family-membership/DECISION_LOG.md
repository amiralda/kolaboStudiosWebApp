# Kolabo Family Membership — Shared Decision Log

Statuses: **Confirmed** (owner rule, implemented as required) · **Proposed** (built as configurable default, not approved) · **Open** (needs Dany) · **Done** (technical decision taken by the team within its authority).

Rule: neither agent changes a Confirmed rule, publishes unapproved pricing, charges customers, or touches production without Dany's release authorization.

| ID | Date | Decision | Status | Owner | Where it lives |
|----|------|----------|--------|-------|----------------|
| D-C1 | 2026-12-15 | Launch Jan 1, 2027; slogan "One Family. One Year. A Lifetime of Memories." | Confirmed | Dany | Page hero |
| D-C2 | 2026-12-15 | Plan sized by registered family members, plus exactly 2 gift sessions | Confirmed | Dany | `config.giftCredits = 2`; tests QA 1 |
| D-C3 | 2026-12-15 | Optional services/products can be added after choosing the core plan | Confirmed | Dany | Builder step 4; `addOns` |
| D-C4 | 2026-12-15 | 15%–35% member discount on eligible additional services; higher plan → higher discount; usable for self or another person | Confirmed (range) | Dany | `tiers`; `memberServicePrice()` |
| D-C5 | 2026-12-15 | Deposit ≥ 35%, then installments unless paid in full | Confirmed | Dany | `minDepositBps = 3500`; tests QA 2 |
| D-C6 | 2026-12-15 | Faster settlement → separate discount; longest schedule ≈ normal price | Confirmed (principle) | Dany | `settlementOptions` |
| D-P1 | 2026-12-15 | Public name "Kolabo Family Membership" | Proposed | Dany | Page |
| D-P2 | 2026-12-15 | 1 standard session per member + 2 gift sessions (N + 2) | Proposed | Dany | Engine |
| D-P3 | 2026-12-15 | Term = 12 months from activation | Proposed | Dany | `termMonths` |
| D-P4 | 2026-12-15 | Self-service from 2 to 10 members; larger → custom quote | Proposed | Dany | `minMembers`, `maxSelfServiceMembers` |
| D-P5 | 2026-12-15 | Tier ladder by household size 2/3/4/5/6+ → 15/20/25/30/35% | Proposed | Dany | `tiers` |
| D-P6 | 2026-12-15 | Settlement ladder full/3/6/9/12 mo → 15/10/5/2.5/0% | Proposed | Dany | `settlementOptions` |
| D-P7 | 2026-12-15 | TEST price $200 per included credit (reproduces brief example) | **TEST only** | Dany | `familyCreditPriceCents`, `giftCreditPriceCents` |
| D-P8 | 2026-12-15 | Member-discount-eligible services: portrait, family, couples, maternity, graduation, birthday, baptism, headshots, pet. Excluded: weddings, engagement, event coverage, boudoir, corporate, real estate, sports, fashion, newborn, seasonal minis. Products not eligible except extra edits | Proposed | Dany | `MEMBER_DISCOUNT_ELIGIBLE_SERVICES` |
| D-P9 | 2026-12-15 | Standard sessions usable with a credit: portrait, family, couples, maternity, graduation, birthday, baptism (newborn excluded pending safety/duration rules) | Proposed | Dany | `standardSessionKeys` |
| D-P10 | 2026-12-15 | Credit release in proportion to cleared payments, shared pool across family + gift (35% → 2 of 6) | Proposed | Dany | `credits.ts` |
| D-P11 | 2026-12-15 | Early payoff earns faster tier using original normal price; overpayment handled by staff | Proposed (not automated) | Dany | `acceleratedPayoff()` |
| D-P12 | 2026-12-15 | No stacking with promo codes; no auto-renew; quotes valid 72 h | Proposed | Dany | Engine; `quoteTtlHours` |
| D-P13 | 2026-12-15 | Taxes: none modeled until tax treatment is reviewed | Proposed | Dany + accountant | `taxCents = 0` |
| D-T1 | 2026-12-15 | Build inside existing Next.js/Vercel/Stripe/Resend stack; no new providers | Done | Claude | — |
| D-T2 | 2026-12-15 | Integer cents + basis points; server recomputes every quote; signed quotes carry config version | Done | Claude | `quote.ts`, `signing.ts` |
| D-T3 | 2026-12-15 | Feature hidden on Production until `FAMILY_MEMBERSHIP_ENABLED=true`; payments behind separate flag + `approved` config | Done | Claude | `flags.ts`, `assertPayable()` |
| D-T4 | 2026-12-15 | RLS deny-all; service-role server access only; atomic credit reservation in SQL | Done | Claude | `0004_family_membership.sql` |
| D-T5 | 2026-12-15 | Collect no birth dates; first name/nickname optional | Done | Claude | Builder, schema |
| D-O1 | 2026-12-15 | Create dedicated Kolabo Studios Supabase project — approved; staging `kolabo-studios-staging` (us-east-1) created, migrations applied, deny-all verified; production later | Done (staging) | Dany | Audit A2/A3 |
| D-O2 | — | Stripe test key on Preview/Development only; live key Production-only and Sensitive | **Open — blocking** | Dany | Audit A4 |
| D-O3 | — | Real pricing function and required margin, incl. worst case (every credit redeemed, 35% tier) | **Open — blocking** | Dany | — |
| D-O4 | — | Included deliverables per session (duration, images, location, travel, delivery time) | **Open — blocking** | Dany | — |
| D-O5 | — | Payment design: A (invoices, recommended) vs B (autopay) | **Open — blocking** | Dany | Plan §4 |
| D-O6 | — | Refund, cancellation, missed payment, unused credits, gift validity/expiry, transfers, family changes | **Open — blocking** | Dany + professional review | — |
| D-O7 | — | Enrollment cap and calendar capacity reserved for members | Open | Dany | — |
| D-O8 | — | Jan 1 fallback: information + waitlist page if paid gates not met | Open | Dany | — |
| D-O9 | — | Tier basis: household size (current) vs plan value | Open | Dany | `tiers` |

## Owner decisions of 2026-12-15 (config `2026-12-15-v1`)

Relayed by Sarah's decision memo (13/13 closed). These replace the matching proposals above. `decided: true`; payments stay closed (`approved: false`) until final go-live approval and the professional terms review.

| # | Decision | Status | In code |
|---|----------|--------|---------|
| 1 | $250 per session credit; credits = members + 2 gifts; 2–6 members, above 6 = custom quote | Confirmed | `creditPriceCents`, `maxSelfServiceMembers` |
| 2 | Standard (1 credit): headshots, portrait, family, baptism, pet. Premium: 1 credit + upgrade fee = catalog − $250. Weddings and seasonal promos excluded | Confirmed | `creditUse`, `creditRedemption()` |
| 3 | Same deliverables as a regular booking + priority booking + 1 free reschedule per session | Confirmed | `memberPerks` |
| 4 | Member discount 15/20/25/30/35% by household size 2–6, for self or someone else | Confirmed | `tiers` |
| 5 | Settlement ladder full −15% · 3 mo −10% · 6 mo −5% · 9 mo −2.5% · 12 mo 0%; deposit ≥ 35% | Confirmed | `settlementOptions`, `minDepositBps` |
| 6 | Calendar-year term ending Dec 31; same annual price whenever you join (no proration) | Confirmed | `term`, `buildQuote()` |
| 7 | Credits and gifts expire Dec 31; deposit non-refundable; on cancellation used sessions at catalog price against amounts paid, rest refunded | Confirmed (formula O-3 confirmed) | `cancellationSettlement()` |
| 8 | Proportional unlock (35% deposit → 2 of 6) | Confirmed | `releasedCredits()` |
| 9 | Name "Kolabo Family Membership", slogan unchanged | Confirmed | `name`, `slogan` |
| 10 | Customer chooses invoice per installment or auto-pay; auto-pay earns 1 point/$1, 100 points = $5; points expire if not renewed | Confirmed | `autopayPoints`, `projectedAutopayPoints` |
| 11 | Jan 1, 2027: page + plan builder + waitlist; paid enrollment only when every check passes | Confirmed | `/api/membership/waitlist`, migration 0005 |
| 13 | Installment term never exceeds months remaining in the year (Oct → 3, Jul → 6), applied automatically | Confirmed | `monthsRemainingInYear()`, `settlementAvailability()` |

### How Decision #13 is implemented — CONFIRMED 2026-12-15

An "N-month" plan spreads payments over **N calendar months counting the enrollment month**: deposit now + (N − 1) monthly payments. Example: join Oct 1 on 3 months → deposit Oct 1, payments Nov 1 and Dec 1, every session unlocked by Dec 1. This is the only reading that matches "October = max 3 months" and still ends by Dec 31. It changes the memo's 12-month example: a Jan 1 joiner pays the deposit + **11** monthly payments ($525 + 11 × ~$88.63), not 12 × $81.25 (12 would end Jan 1 of the next year).

### Follow-up items — all answered 2026-12-15 (Sarah, on Dany's instruction)

O-1 accepted · O-2 accepted · O-3 accepted · O-4 accepted · O-5 accepted (keep the Dec 31 notice before the price) · O-6 noted as the accepted consequence. The defaults below are now the decided rules.

| Item | Decided rule | Why it matters |
|------|-----------------|----------------|
| O-1 Which additional services get the member discount | Earlier proposal: portrait, family, couples, maternity, graduation, birthday, baptism, headshots, pet; not weddings/engagement/events/boudoir/corporate/real estate/sports/fashion/newborn; products not eligible except extra edits | Sets margin on extras |
| O-2 Member discount on premium upgrade fees | No (Sarah's recommendation) | Margin on premium sessions |
| O-3 Cancellation formula | Kept = max(deposit, used sessions at catalog price), capped at amount paid; refund = rest; usage above what was paid is flagged to staff, never auto-charged | Alternative reading keeps deposit **plus** used sessions |
| O-4 Do auto-pay points count the deposit? | No — only installments charged automatically | Changes points by ~35% |
| O-5 Late-year joiners | Dec joiners can only pay in full and get ~1 month to use all sessions at the full annual price | Customer-fairness and complaint risk; Dany chose not to close enrollment after Sep 30 — consider clear disclosure (built) or a later decision |
| O-6 Last-month unlock | Final payment unlocks the last sessions; for a 12-month plan that is Dec 1 | Little time to book the last sessions in December |
