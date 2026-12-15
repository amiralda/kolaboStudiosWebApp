# Kolabo Family Membership — Audit, Roadmap & Staging Plan

**One Family. One Year. A Lifetime of Memories.**

- Source of truth: *Product, Operations, Marketing & Implementation Brief v1.0 (2026-12-15)*
- Prepared by: Claude (technical implementation) · 2026-12-15
- Branch: `claude/family-membership-staging` · decisions in [`DECISION_LOG.md`](./DECISION_LOG.md)
- Status: **staging only.** Nothing is in production. No payment path exists in this branch.
- **Update 2026-12-15 (afternoon):** Dany decided the 13 commercial terms. Config `2026-12-15-v1` implements them (see `DECISION_LOG.md`); payments stay closed. The waitlist (Decision #11) is built; migration 0005 is applied to staging.

---

## 1. Infrastructure audit (verified 2026-12-15)

| # | Area | Finding | Impact on membership | Severity |
|---|------|---------|----------------------|----------|
| A1 | Stack | Next.js 14 App Router + TypeScript + Tailwind/shadcn. Repo `amiralda/kolaboStudiosWebApp`. Vercel project `kolabo-studios-web-app` serves `kolabostudios.com`. A second project `kolabo-studios` only has a `.vercel.app` domain (likely stale). | Build inside the existing app. No rebuild. | Info |
| A2 | Database | **No Supabase env vars on the production project, and no Kolabo Studios Supabase project exists in the account** (6 projects, none for Kolabo). | **Update 2026-12-15:** staging database `kolabo-studios-staging` (us-east-1) created with migrations 0001–0004; deny-all verified. A production database is still needed before launch. | **Critical → staging fixed** |
| A3 | Existing booking safety (pre-existing) | Because of A2, `booking_requests` is never written. `/api/booked-dates` returns an empty list, so **double-booking protection is not active on the live site today.** Per-user admin accounts (`admin_users`) also can't work; only the shared `ADMIN_SECRET` works. | Membership booking needs the same calendar. Fixing A2 also fixes this. | **High** |
| A4 | Stripe keys | `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are **one value shared by Development, Preview and Production**. If it is a live key, every preview deploy can create real charges. Vercel flags both as `readable-secret`. `/api/checkout` also prefers `STRIPE_SECRET_KEY_LIVE` regardless of mode. | Staging must never touch these. Membership payments need a **test key scoped to Preview only**. | **Critical** |
| A5 | Webhook | Signature verified ✅. No event-id deduplication: a Stripe retry re-sends confirmation emails. Only `checkout.session.completed` and `payment_intent.*` handled; no refunds/disputes. | Membership needs idempotent processing + refund/dispute handling (table `stripe_events` drafted). | High |
| A6 | Payments model | Hosted Stripe Checkout, one-time `payment` mode, 60% booking deposit. No saved cards, invoices or schedules. | Installments need a new payment design (see §4). | High |
| A7 | Rate limiting | No Upstash vars → in-memory limiter (per instance, not real protection). | Acceptable for quotes; add Upstash before paid launch. | Medium |
| A8 | Email | Resend configured (Production only). | Reuse for receipts/onboarding. Preview has no email key → safe. | Info |
| A9 | Calendar | `googleapis` + `lib/calendar.ts` exist; `GOOGLE_*` vars not set. | Booking for members stays staff-confirmed at launch. | Medium |
| A10 | Catalog | `lib/booking-services.ts` is the single price source (21 services). | Membership add-ons are generated from it → prices always match `/pricing`. | Info |
| A11 | Public test pages | `/test-payment`, `/test-order`, `/performance-test` are publicly routable. | Review before launch traffic. | Medium |
| A12 | Build | `next.config.mjs` ignores TS/lint errors at build. `tsc --noEmit` currently clean. | Run `tsc` in CI before merge. | Low |
| A13 | Brand/UX | Teal `#00C6AE`, Sora/Inter, existing `/plan` ("Plan My Session") and FAQ stating a 60% non-refundable booking deposit. | Membership's 35% deposit must be explained separately to avoid confusion. | Medium |

## 2. What is built in this branch (staging)

| Item | File | Status |
|------|------|--------|
| Configurable commercial settings (all provisional, `approved: false`) | `lib/membership/config.ts` | Done |
| Deterministic quote engine — integer cents, tiers, settlement discount (core only), member discount (eligible add-ons only), 35% min deposit, installment schedule with final-cent adjustment | `lib/membership/quote.ts` | Done |
| Credit release control (proposed) + accelerated payoff math (proposed) | `lib/membership/credits.ts` | Done |
| HMAC-signed quotes (tamper / expiry rejection) | `lib/membership/signing.ts` | Done |
| Visibility gate: hidden in Production, visible on Preview/dev | `lib/membership/flags.ts` | Done, verified (prod → 404) |
| Server quote API (no payment, no DB) | `app/api/membership/quote/route.ts` | Done |
| Plan builder page with the four ownership moments, live quote, draft saved on device, server verification | `app/family-membership/page.tsx`, `components/membership/plan-builder.tsx` | Done (functional; Muse to restyle) |
| Database schema draft: RLS deny-all, ledger, gifts, schedule, idempotent Stripe events, consent, audit, **atomic credit reservation** | `supabase/migrations/0004_family_membership.sql` | Applied to staging DB `kolabo-studios-staging` 2026-12-15; deny-all verified |
| Tests | `tests/membership.test.ts` | 35 tests, all passing |

**Evidence**
- `vitest run`: 58/58 passing (35 new).
- `next build`: success.
- Local `next start` with `VERCEL_ENV=preview`: page 200; `VERCEL_ENV=production`: page **404**, API **404**, `/booking` still 200.
- API rejects a $1 deposit (`deposit_below_min`) and unknown add-ons (`unknown_addon`).
- SQL on Postgres 16: duplicate membership per quote rejected; `anon` cannot execute the reservation function; **8 concurrent reservations with 2 credits released → exactly 2 succeed.**

**Not built yet (by design):** checkout, payment collection, membership creation, dashboard, gift claim flow, admin screens. Each waits on owner decisions in §5 and the database (A2).

## 3. Engineered Touch — journey map

| Step | Customer action | Touch / control / investment? | Ownership route | Built in staging |
|------|-----------------|-------------------------------|-----------------|------------------|
| Landing | Reads headline | Read only | — | Hero shortened on mobile so the control is reached fast |
| 1. My family | Taps +/− for household size; sees session dots and benefit change instantly; optionally types names | **First touch < 10 s** | Control + self-investment | ✅ |
| 2. My memories | Places occasions on months; year grid fills | Self-investment | Intimate knowledge + investment | ✅ (labeled "preferences, not bookings") |
| 3. My generosity | Names gift recipients, writes a note; gift cards show the name | **Personalization before price** | Self-investment | ✅ |
| 4. My plan | Picks payment speed, drags deposit, adds extras — live total moves | Control | Control | ✅ (nothing pre-selected) |
| Review | Sees *their* plan: their occasions, their gift names, their dates | Knowledge | Endowment | ✅ (checkout disabled) |
| Leaves without buying | Draft stays on the device; return shows "we kept your family plan" | **Take-home bridge** | Endowment | ✅ (P1: email the plan to themselves) |
| After purchase | Dashboard, gift invitation, first booking | Control | All three | P0/P1 backlog |

**Contamination check:** no demo family, no stock names, no placeholder testimonials. Real portfolio images only with consent (Muse).

**Measurement plan (after launch):** baseline = first 2 weeks of January. Metrics: plan-builder start → quote completion → paid activation; step-level drop-off; % who personalize a gift; % returning to a saved draft. Change one element at a time, minimum 2 weeks or 200 builder starts per variant, whichever is later.

> Touch amplifies a good offer; it does not fix a wrong price. The plan is only as good as the approved pricing and margins (§5, D-05).

## 4. Payment design recommendation (needs Dany's decision — D-09)

| Option | How it works | Pros | Cons |
|--------|--------------|------|------|
| **A. Deposit via Checkout + scheduled hosted invoices** *(recommended for launch)* | Deposit through existing Stripe Checkout. Each installment is a Stripe invoice sent automatically before its due date; customer pays with one tap. | Reuses existing integration. No stored-card recurring authorization at launch. Fewer legal questions. Clear receipts. | Some customers pay late → needs reminders. Stripe Invoicing has its own fee (check current pricing). |
| B. Deposit + saved card, automatic off-session charges | Checkout with `setup_future_usage`, daily scheduled job charges each installment with an idempotency key. | Higher on-time collection. | Requires explicit recurring-charge authorization, failed-charge/retry handling, more compliance review. Better as P1 opt-in "autopay". |
| C. Stripe subscription schedule | Fixed phases | Built-in retries | Poor fit for a fixed-count, variable-amount plan with early payoff. Not recommended. |

Regardless of option: webhook-only proof of payment (never the redirect), event-id idempotency, refunds/disputes handled, daily reconciliation report, test key on Preview only.

## 5. Owner decisions needed (blocking) — target **Dec 17**

See `DECISION_LOG.md` for the full list. The ones that block the build:

1. ~~**Database:**~~ approved 2026-12-15; staging created. Production database to follow before launch.
2. **Stripe test key on Preview:** replace the shared key on Preview/Development with a *test* key; mark live keys Sensitive. Fixes A4.
3. **Pricing function and margins:** real price per included session (or per plan), tier thresholds, settlement rates.
4. **Included session catalog + deliverables:** which services a credit covers, duration, images, travel zone.
5. **Payment design:** Option A or B (§4).
6. **Terms:** term length, refund/cancellation, missed payments, unused credits, gift validity — and a professional review (NJ consumer, prepaid services, gift validity, tax).
7. **Credit release control** (35% → 2 of 6 credits): approve or change.
8. **Launch fallback:** if paid gates aren't met by Dec 31, approve an information + waitlist launch on Jan 1.

## 6. Implementation backlog & dependencies

Owners: **C** = Claude, **M** = Muse, **D** = Dany.

| ID | Item | Owner | Depends on | Priority | Status |
|----|------|-------|-----------|----------|--------|
| C-01 | Infrastructure audit | C | — | P0 | ✅ Done |
| C-02 | Configurable pricing + quote engine + tests | C | — | P0 | ✅ Done (provisional values) |
| C-03 | Staging plan builder + server quote API | C | C-02 | P0 | ✅ Done |
| C-04 | Database schema + atomic credit reservation | C | — | P0 | ✅ Draft, tested locally |
| D-01 | Create Kolabo Supabase project (staging) and add env vars to Preview | C (approved by D) | — | P0 | Staging created; URL + public key on Preview/Development. **Dany: add `SUPABASE_SERVICE_ROLE_KEY` to Preview** |
| D-02 | Stripe test key scoped to Preview; live key Sensitive + Production only | D | — | P0 | **Blocked — needs approval** |
| C-05 | Apply 0001–0004 to staging DB, verify deny-all | C | D-01 | P0 | ✅ Done — public key reads 0 rows, insert and reservation function refused |
| D-03 | Approve pricing, tiers, settlement, catalog, deliverables | D | — | P0 | Pending |
| D-04 | Approve payment design (§4) | D | — | P0 | Pending |
| C-06 | Enrollment: signed-quote checkout (test mode), consent capture, membership + credits + schedule created only by verified webhook, idempotent | C | C-05, D-02, D-04 | P0 | Pending |
| C-07 | Webhook hardening: `stripe_events` dedupe, refunds, disputes (also protects existing bookings) | C | C-05 | P0 | Pending |
| C-08 | Installment collection (invoices or autopay) + reminders + overdue status | C | C-06, D-04 | P0 | Pending |
| C-09 | Admin: membership list, credit ledger, manual adjustments with audit, gift issue/claim, booking with credit | C | C-05 | P0 | Pending |
| C-10 | Emails: receipt, welcome, installment reminder, gift invitation (Resend) | C + M | M-04 | P0 | Pending |
| C-11 | Member dashboard (magic-link sign-in): credits, schedule, receipts, gifts | C | C-06 | P0 (staff-assisted fallback OK) | Pending |
| C-12 | Reconciliation + basic reporting | C | C-06 | P0 | Pending |
| C-13 | Upstash rate limiting; remove/protect public test pages | C | D approval | P0 | Pending |
| M-01 | Customer journey + mobile/desktop wireframes using the 4 ownership moments | M | C-03 (staging to react to) | P0 | Pending |
| M-02 | Visual design of builder, payment comparison, gift card, confirmation, dashboard | M | M-01 | P0 | Pending |
| M-03 | Final microcopy, FAQ, terms in plain language | M | D-03, terms | P0 | Pending |
| M-04 | Email/SMS/WhatsApp templates, welcome pack, gift invitation | M | D-03 | P0 | Pending |
| M-05 | Launch campaign assets (teaser, announcement, follow-ups) | M | D-03 | P0 for Jan 1 | Pending |
| D-05 | Professional review of terms (consumer, installments, gifts, tax) | D | M-03 draft | P0 | Pending |
| D-06 | Capacity: max memberships, enrollment cap, calendar reserve | D | D-03 | P0 | Pending |
| C-14 | End-to-end QA (§11 checklist), accessibility, security review, rollback rehearsal | C | all P0 | P0 | Pending |
| D-07 | Go / no-go | D | C-14, D-05, D-06 | P0 | Pending |
| P1 | Self-service gift dashboard, autopay, online add-on purchase, accelerated payoff automation, renewal, Kreyòl/French content, analytics | C + M | Launch | P1 | Later |

**Critical path:** D-01 + D-02 + D-03 + D-04 → C-05 → C-06 → C-07/C-08 → C-14 → D-07.

## 7. Roadmap (America/New_York)

| Dates | Milestone | Gate |
|-------|-----------|------|
| **Dec 15** | Audit, engine, staging builder, schema draft ✅ | — |
| Dec 16–17 | Dany: decisions D-01…D-04 + launch fallback. Muse: journey + wireframes on top of staging | Decisions received |
| Dec 18–20 | Staging DB live, test Stripe on Preview, enrollment + webhook in test mode. Muse designs | Test payments work end-to-end |
| Dec 21–24 | Installments, admin, emails, dashboard (or staff-assisted). Apply Muse design | Automated tests green |
| Dec 25–27 | Buffer, terms review, fixes | Terms reviewed |
| Dec 28–29 | Full QA, security review, reconciliation, staff training, rollback rehearsal | §11 checklist passes |
| Dec 30–31 | Go / no-go, freeze config (`approved: true`), schedule campaign | Owner sign-off |
| **Jan 1** | Launch — paid if gates passed, otherwise information + waitlist (if approved) | — |
| Jan 2–7 | Hypercare: daily payments/ledger reconciliation | — |

**Honest risk read:** 17 days, a holiday week, no database, and no approved prices or reviewed terms. A *paid* launch on Jan 1 is possible only if decisions D-01…D-04 arrive by **Dec 17**. My recommendation: plan for the Jan 1 public page + builder + waitlist as the safe baseline, and open paid enrollment the day the gates pass.

## 8. Staging environment

- **URL:** the Vercel Preview deployment of branch `claude/family-membership-staging` (linked in the pull request), path `/family-membership`.
- **Safety:** page and API return 404 on Production. No checkout code exists. Preview has no Resend key, so no emails go out. The existing shared Stripe key is never used by membership code.
- **Before payments are tested on staging:** D-02 must be done (test key on Preview only), and `FAMILY_MEMBERSHIP_PAYMENTS_ENABLED` stays unset on Production.
- **Optional:** set `MEMBERSHIP_QUOTE_SECRET` (32+ random chars) on Preview to enable signed quotes.

## 9. Handoff to Muse

- React to the working builder on staging rather than a blank canvas. Keep the four steps and their order unless testing shows otherwise.
- Keep: live summary panel, "preferences, not bookings" language, no pre-selected add-ons, gifts described as sessions (not cash), staging disclaimer until approval.
- Deliver design tokens/component states (default, focus, error, disabled, loading) for: household stepper, occasion picker + year grid, gift card, payment option card, deposit slider, schedule table, summary panel.
- Copy: final strings for every step + FAQ topics in brief §6. Numbers only after Dany approves them.
- Imagery: real Kolabo portfolio only, with consent (especially minors).
