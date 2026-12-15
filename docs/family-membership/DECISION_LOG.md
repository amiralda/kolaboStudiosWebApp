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
