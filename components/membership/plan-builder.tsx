"use client"

// Kolabo Family Membership — plan builder.
//
// Engineered Touch: the customer builds the plan instead of reading about it.
//   1. My family      — first touch: the +/- control redraws sessions and benefit.
//   2. My memories    — self-investment: they choose a session type and month for
//                       each family session; premium upgrade fees show right there.
//   3. My generosity  — personalization: the two gifts carry names they type.
//   4. My plan        — control: payment speed, payment method, deposit, extras.
//   Take-home bridge  — the draft is saved on this device; the waitlist keeps
//                       their spot until enrollment opens.
//
// Honest-use rules: no preselected paid extras, no countdowns, no fake
// scarcity; month choices are preferences, not bookings; the Dec 31 end
// date and "same price all year" are stated before the price.
// The browser quote is a preview — the server recomputes it.

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { MEMBERSHIP_CONFIG as C, type SettlementOption } from "@/lib/membership/config"
import { SERVICES, type ServiceKey } from "@/lib/booking-services"
import { buildQuote, formatCents, QuoteError, type PaymentMethod, type Quote } from "@/lib/membership/quote"

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const STEPS = ["My family", "My memories", "My generosity", "My plan", "Review"] as const
const DRAFT_KEY = "kolabo-family-membership-draft-v2"

/** Session types a credit can cover (Decision #2), standard first. */
const SESSION_TYPES = (Object.keys(C.creditUse) as ServiceKey[])
  .filter((k) => C.creditUse[k] !== "excluded")
  .map((k) => ({
    key: k,
    name: SERVICES[k].name,
    use: C.creditUse[k],
    feeCents: C.creditUse[k] === "premium" ? Math.max(0, SERVICES[k].priceUsd * 100 - C.creditPriceCents) : 0,
  }))
  .sort((a, b) => (a.use === b.use ? a.feeCents - b.feeCents || a.name.localeCompare(b.name) : a.use === "standard" ? -1 : 1))
  // engagement4/5 share a name: keep the lower fee only
  .filter((t, i, all) => all.findIndex((x) => x.name === t.name) === i)

type Memory = { displayName: string; sessionKey: string; month: number | null }
type Gift = { recipient: string; message: string }
type Draft = {
  step: number
  members: number
  memories: Memory[]
  gifts: Gift[]
  addOns: Record<string, number>
  settlementOptionId: SettlementOption["id"]
  paymentMethod: PaymentMethod
  depositCents: number | null
  previewMonth: number | null // staging only
}

const emptyMemory = (): Memory => ({ displayName: "", sessionKey: "", month: null })

const initialDraft: Draft = {
  step: 0,
  members: 4,
  memories: Array.from({ length: 4 }, emptyMemory),
  gifts: [
    { recipient: "", message: "" },
    { recipient: "", message: "" },
  ],
  addOns: {},
  settlementOptionId: "6m",
  paymentMethod: "invoice",
  depositCents: null,
  previewMonth: null,
}

function pct(bps: number) {
  return `${bps / 100}%`
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export function PlanBuilder({ allowDatePreview = false, source = "direct" }: { allowDatePreview?: boolean; source?: string }) {
  const [d, setD] = useState<Draft>(initialDraft)
  const [restored, setRestored] = useState(false)
  const [serverCheck, setServerCheck] = useState<
    { state: "idle" | "loading" } | { state: "ok"; matches: boolean; quoteId: string | null; quoteToken: string | null; paymentsEnabled: boolean } | { state: "error"; message: string }
  >({ state: "idle" })
  const [enrollState, setEnrollState] = useState<{ state: "idle" | "sending" } | { state: "error"; message: string }>({ state: "idle" })
  const [wl, setWl] = useState({ fullName: "", email: "", phone: "", contactPreference: "email", contactConsent: false, marketingConsent: false, smsConsent: false, photoAuth: false, company: "" })
  const [wlState, setWlState] = useState<{ state: "idle" | "sending" | "done" } | { state: "error"; message: string }>({ state: "idle" })

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const saved = JSON.parse(raw) as Draft
        if (saved && typeof saved.members === "number") {
          setD({ ...initialDraft, ...saved, members: Math.min(Math.max(saved.members, C.minMembers), C.maxSelfServiceMembers) })
          setRestored(true)
        }
      }
    } catch {
      /* ignore corrupt drafts */
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d))
    } catch {
      /* storage may be unavailable */
    }
  }, [d])

  // Enrollment date: today (activates Jan 1, 2027 if earlier). Staging can preview a month of 2027.
  const enrollmentDate =
    allowDatePreview && d.previewMonth != null ? `2027-${String(d.previewMonth + 1).padStart(2, "0")}-01` : todayIso()

  const addOnInput = useMemo(
    () => Object.entries(d.addOns).filter(([, q]) => q > 0).map(([key, quantity]) => ({ key, quantity })),
    [d.addOns],
  )

  const quoteFor = (settlementOptionId: SettlementOption["id"], depositCents?: number) =>
    buildQuote(
      { members: d.members, settlementOptionId, addOns: addOnInput, paymentMethod: d.paymentMethod, activationDate: enrollmentDate, depositCents },
      C,
    )

  const result = useMemo((): { quote: Quote; error: null } | { quote: null; error: string } => {
    try {
      let id = d.settlementOptionId
      // If the chosen option is not available this late in the year, fall back to the longest allowed.
      const avail = quoteFor("full").settlementOptions.filter((o) => o.available)
      if (!avail.some((o) => o.id === id)) id = avail[avail.length - 1].id
      const base = quoteFor(id)
      const dep =
        d.depositCents != null && d.depositCents >= base.minDepositCents && d.depositCents <= base.contractTotalCents
          ? d.depositCents
          : undefined
      return { quote: dep ? quoteFor(id, dep) : base, error: null }
    } catch (e) {
      return { quote: null, error: e instanceof QuoteError ? e.message : "Unable to calculate." }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.members, d.settlementOptionId, d.paymentMethod, addOnInput, d.depositCents, enrollmentDate])

  const quote = result.quote

  function setMembers(n: number) {
    const members = Math.max(C.minMembers, Math.min(C.maxSelfServiceMembers, n))
    setD((p) => ({
      ...p,
      members,
      memories: Array.from({ length: members }, (_, i) => p.memories[i] ?? emptyMemory()),
      depositCents: null,
    }))
    setServerCheck({ state: "idle" })
  }

  function update(patch: Partial<Draft>) {
    setD((p) => ({ ...p, ...patch }))
    setServerCheck({ state: "idle" })
  }

  async function verifyOnServer() {
    if (!quote) return
    setServerCheck({ state: "loading" })
    try {
      const res = await fetch("/api/membership/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          members: d.members,
          settlementOptionId: quote.settlement.id,
          paymentMethod: d.paymentMethod,
          addOns: addOnInput,
          depositCents: quote.depositCents,
          previewEnrollmentDate: allowDatePreview && d.previewMonth != null ? enrollmentDate : undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setServerCheck({ state: "error", message: json.error ?? "Quote check failed" })
        return
      }
      const s = json.quote as Quote
      setServerCheck({
        state: "ok",
        matches: s.contractTotalCents === quote.contractTotalCents && s.depositCents === quote.depositCents && s.schedule.length === quote.schedule.length,
        quoteId: json.quoteId,
        quoteToken: json.quoteToken ?? null,
        paymentsEnabled: json.paymentsEnabled === true,
      })
    } catch {
      setServerCheck({ state: "error", message: "Network error" })
    }
  }

  async function joinWaitlist(e: React.FormEvent) {
    e.preventDefault()
    if (!quote) return
    setWlState({ state: "sending" })
    try {
      const res = await fetch("/api/membership/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...wl,
          smsConsent: wl.smsConsent && !!wl.phone.trim(),
          members: d.members,
          settlementOptionId: quote.settlement.id,
          paymentMethod: quote.schedule.length > 1 ? d.paymentMethod : undefined,
          addOns: addOnInput,
          depositCents: quote.depositCents,
          source,
          plannedOccasions: d.memories
            .filter((m) => m.sessionKey)
            .map((m) => ({ occasion: SERVICES[m.sessionKey as ServiceKey]?.name ?? "", month: m.month })),
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setWlState({ state: "error", message: json.error ?? "Could not join the waitlist." })
        return
      }
      setWlState({ state: "done" })
    } catch {
      setWlState({ state: "error", message: "Network error. Please try again." })
    }
  }

  async function startEnrollment(e: React.FormEvent) {
    e.preventDefault()
    if (!quote) return
    setEnrollState({ state: "sending" })
    try {
      // Step 1: Get a fresh signed quote token from the server
      const quoteRes = await fetch("/api/membership/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          members: d.members,
          settlementOptionId: quote.settlement.id,
          paymentMethod: d.paymentMethod,
          addOns: addOnInput,
          depositCents: quote.depositCents,
          previewEnrollmentDate: allowDatePreview && d.previewMonth != null ? enrollmentDate : undefined,
        }),
      })
      const quoteJson = await quoteRes.json().catch(() => ({}))
      if (!quoteRes.ok || !quoteJson.quoteToken) {
        setEnrollState({ state: "error", message: quoteJson.error ?? "Could not generate quote. Please try again." })
        return
      }

      // Step 2: Create Stripe checkout session with the signed token
      const checkoutRes = await fetch("/api/membership/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteToken: quoteJson.quoteToken,
          fullName: wl.fullName,
          email: wl.email,
          phone: wl.phone || undefined,
          contactPreference: wl.contactPreference,
          smsConsent: wl.smsConsent && !!wl.phone.trim(),
          marketingConsent: wl.marketingConsent,
          source,
          contactConsent: true,
          company: wl.company,
        }),
      })
      const checkoutJson = await checkoutRes.json().catch(() => ({}))
      if (!checkoutRes.ok || !checkoutJson.url) {
        setEnrollState({ state: "error", message: checkoutJson.error ?? "Could not start checkout. Please try again." })
        return
      }

      // Step 3: Redirect to Stripe hosted checkout page
      window.location.href = checkoutJson.url
    } catch {
      setEnrollState({ state: "error", message: "Network error. Please try again." })
    }
  }

  function resetDraft() {
    localStorage.removeItem(DRAFT_KEY)
    setD(initialDraft)
    setRestored(false)
    setServerCheck({ state: "idle" })
  }

  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_E164 || process.env.NEXT_PUBLIC_PHONE_E164
  const talkHref = whatsapp
    ? `https://wa.me/${whatsapp.replace(/[^\d]/g, "")}?text=${encodeURIComponent("Hi Kolabo Studios! I have a question about the Family Membership.")}`
    : "/contact"

  const upgradeTotal = d.memories.reduce((s, m) => s + (SESSION_TYPES.find((t) => t.key === m.sessionKey)?.feeCents ?? 0), 0)

  return (
    <div className="max-w-6xl mx-auto grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        {restored && (
          <div className="mb-4 rounded-lg border bg-white p-3 text-sm flex items-center justify-between gap-3">
            <span>Welcome back — we kept your family plan right where you left it.</span>
            <button type="button" onClick={resetDraft} className="underline text-muted-foreground">
              Start over
            </button>
          </div>
        )}

        {allowDatePreview && (
          <div className="mb-4 rounded-lg border border-dashed border-amber-400 bg-amber-50 p-3 text-sm flex flex-wrap items-center gap-3">
            <label htmlFor="preview-month" className="font-medium">Staging only — preview enrolling in:</label>
            <select
              id="preview-month"
              className="rounded-md border px-2 py-1"
              value={d.previewMonth ?? ""}
              onChange={(e) => update({ previewMonth: e.target.value === "" ? null : Number(e.target.value), depositCents: null })}
            >
              <option value="">Today (activates Jan 1, 2027)</option>
              {MONTHS.map((m, i) => (
                <option key={m} value={i}>{m} 1, 2027</option>
              ))}
            </select>
          </div>
        )}

        <nav aria-label="Plan steps" className="mb-6">
          <ol className="flex flex-wrap gap-2">
            {STEPS.map((s, i) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => update({ step: i })}
                  aria-current={d.step === i ? "step" : undefined}
                  className={`rounded-full px-4 py-1.5 text-sm border transition ${
                    d.step === i ? "bg-primary text-primary-foreground border-primary" : "bg-white hover:border-primary"
                  }`}
                >
                  {i + 1}. {s}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="rounded-xl border bg-white p-6">
          {d.step === 0 && (
            <section aria-labelledby="s-family">
              <h2 id="s-family" className="text-2xl font-sora font-bold mb-2">How many people are in your family?</h2>
              <p className="text-muted-foreground mb-6">
                Each registered family member adds one photography session to your year. Two extra sessions are always
                included for you to gift.
              </p>
              <div className="flex items-center gap-4 mb-6">
                <Button type="button" variant="outline" size="lg" aria-label="Remove a family member" onClick={() => setMembers(d.members - 1)} disabled={d.members <= C.minMembers}>
                  −
                </Button>
                <output aria-live="polite" className="text-5xl font-bold font-sora w-16 text-center">{d.members}</output>
                <Button type="button" variant="outline" size="lg" aria-label="Add a family member" onClick={() => setMembers(d.members + 1)} disabled={d.members >= C.maxSelfServiceMembers}>
                  +
                </Button>
              </div>
              {quote && (
                <div className="flex flex-wrap gap-2 mb-4" aria-hidden="true">
                  {Array.from({ length: quote.familyCredits }).map((_, i) => (
                    <span key={`f${i}`} className="h-10 w-10 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-semibold">
                      {d.memories[i]?.displayName?.slice(0, 2) || i + 1}
                    </span>
                  ))}
                  {Array.from({ length: quote.giftCredits }).map((_, i) => (
                    <span key={`g${i}`} className="h-10 w-10 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center text-lg">🎁</span>
                  ))}
                </div>
              )}
              {quote && (
                <p className="font-medium" aria-live="polite">
                  {quote.familyCredits} family sessions + {quote.giftCredits} gift sessions = {quote.totalIncludedCredits} sessions this year,
                  plus {pct(quote.tier.memberDiscountBps)} off eligible additional services.
                </p>
              )}
              <ul className="text-sm text-muted-foreground mt-3 space-y-1">
                <li>✓ Priority booking for members</li>
                <li>✓ {C.memberPerks.freeReschedulesPerSession} free reschedule per session</li>
                <li>✓ The same photography service as our regular sessions</li>
              </ul>
              <p className="text-xs text-muted-foreground mt-3">
                More than {C.maxSelfServiceMembers} people? <Link href="/contact" className="underline">Ask us for a custom plan.</Link>
              </p>
              <h3 className="font-semibold mt-8 mb-2">Want to make it yours? (optional)</h3>
              <p className="text-sm text-muted-foreground mb-3">A first name or nickname is enough. We never need birth dates.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {d.memories.map((m, i) => (
                  <label key={i} className="text-sm">
                    <span className="sr-only">Family member {i + 1} name</span>
                    <input
                      className="w-full rounded-md border px-3 py-2"
                      placeholder={`Family member ${i + 1}`}
                      maxLength={40}
                      value={m.displayName}
                      onChange={(e) => {
                        const memories = [...d.memories]
                        memories[i] = { ...m, displayName: e.target.value }
                        update({ memories })
                      }}
                    />
                  </label>
                ))}
              </div>
            </section>
          )}

          {d.step === 1 && (
            <section aria-labelledby="s-memories">
              <h2 id="s-memories" className="text-2xl font-sora font-bold mb-2">Plan your year of memories</h2>
              <p className="text-muted-foreground mb-2">
                Choose a session and a preferred month for each family session. These are preferences to help us plan —
                your date is confirmed when you book.
              </p>
              <p className="text-sm text-muted-foreground mb-6">
                Headshots, portrait, family and pet sessions are fully included. Other sessions use one membership
                session plus an upgrade fee (the difference in price). Weddings are not included.
              </p>
              <div className="space-y-3">
                {d.memories.map((m, i) => (
                  <div key={i} className="grid sm:grid-cols-[1fr_1.4fr_120px] gap-2 items-center">
                    <span className="font-medium">{m.displayName || `Family session ${i + 1}`}</span>
                    <label>
                      <span className="sr-only">Session type for session {i + 1}</span>
                      <select
                        className="w-full rounded-md border px-3 py-2"
                        value={m.sessionKey}
                        onChange={(e) => {
                          const memories = [...d.memories]
                          memories[i] = { ...m, sessionKey: e.target.value }
                          update({ memories })
                        }}
                      >
                        <option value="">Choose a session</option>
                        <optgroup label="Included">
                          {SESSION_TYPES.filter((t) => t.use === "standard").map((t) => (
                            <option key={t.key} value={t.key}>{t.name}</option>
                          ))}
                        </optgroup>
                        <optgroup label="Included + upgrade fee">
                          {SESSION_TYPES.filter((t) => t.use === "premium").map((t) => (
                            <option key={t.key} value={t.key}>{t.name} (+{formatCents(t.feeCents)})</option>
                          ))}
                        </optgroup>
                      </select>
                    </label>
                    <label>
                      <span className="sr-only">Preferred month for session {i + 1}</span>
                      <select
                        className="w-full rounded-md border px-3 py-2"
                        value={m.month ?? ""}
                        onChange={(e) => {
                          const memories = [...d.memories]
                          memories[i] = { ...m, month: e.target.value === "" ? null : Number(e.target.value) }
                          update({ memories })
                        }}
                      >
                        <option value="">Month</option>
                        {MONTHS.map((mo, idx) => (
                          <option key={mo} value={idx}>{mo}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                ))}
              </div>
              {upgradeTotal > 0 && (
                <p className="text-sm mt-3">Upgrade fees for the sessions you chose: <strong>{formatCents(upgradeTotal)}</strong>, paid when you book each one.</p>
              )}
              <h3 className="font-semibold mt-8 mb-3">Your year at a glance</h3>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1">
                {MONTHS.map((mo, idx) => {
                  const here = d.memories.filter((m) => m.month === idx)
                  return (
                    <div key={mo} className={`rounded-md border p-2 min-h-[72px] text-xs ${here.length ? "bg-primary/10 border-primary/40" : "bg-gray-50"}`}>
                      <div className="font-semibold mb-1">{mo}</div>
                      {here.map((m, k) => (
                        <div key={k} className="truncate" title={m.displayName || "Family"}>
                          {SERVICES[m.sessionKey as ServiceKey]?.name ?? "Session"}
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {d.step === 2 && (
            <section aria-labelledby="s-gifts">
              <h2 id="s-gifts" className="text-2xl font-sora font-bold mb-2">Two sessions to share with people you love</h2>
              <p className="text-muted-foreground mb-6">
                Your membership includes two photography sessions to gift. Add a name and a note now, or decide later.
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                {d.gifts.map((g, i) => (
                  <div key={i} className="rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 p-4">
                    <div className="text-2xl mb-2" aria-hidden="true">🎁</div>
                    <div className="font-semibold mb-3">Gift session {i + 1}{g.recipient ? ` for ${g.recipient}` : ""}</div>
                    <label className="block text-sm mb-2">
                      Recipient first name (optional)
                      <input
                        className="mt-1 w-full rounded-md border px-3 py-2"
                        maxLength={40}
                        value={g.recipient}
                        onChange={(e) => {
                          const gifts = [...d.gifts]
                          gifts[i] = { ...g, recipient: e.target.value }
                          update({ gifts })
                        }}
                      />
                    </label>
                    <label className="block text-sm">
                      Personal note (optional)
                      <textarea
                        className="mt-1 w-full rounded-md border px-3 py-2"
                        rows={2}
                        maxLength={200}
                        value={g.message}
                        onChange={(e) => {
                          const gifts = [...d.gifts]
                          gifts[i] = { ...g, message: e.target.value }
                          update({ gifts })
                        }}
                      />
                    </label>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-4">
                Gift sessions are photography sessions, not cash or gift cards. Like all membership sessions, they must be
                used by December 31.
              </p>
            </section>
          )}

          {d.step === 3 && quote && (
            <section aria-labelledby="s-plan">
              <h2 id="s-plan" className="text-2xl font-sora font-bold mb-2">Choose how you pay</h2>
              <p className="text-muted-foreground mb-4">
                Every membership runs to December 31 and costs the same whenever you join. Start with a deposit of at
                least {pct(C.minDepositBps)}; the sooner you finish paying, the more you save.
              </p>
              {quote.monthsRemaining < 12 && (
                <p className="text-sm rounded-md bg-gray-50 border p-3 mb-4">
                  Joining {MONTHS[Number(quote.activationDate.slice(5, 7)) - 1]} {quote.activationDate.slice(0, 4)}, payments can be
                  spread over up to {quote.monthsRemaining} month{quote.monthsRemaining === 1 ? "" : "s"}, so every session is
                  unlocked before your plan ends on December 31.
                </p>
              )}
              <fieldset className="grid sm:grid-cols-2 gap-3 mb-6">
                <legend className="sr-only">Payment option</legend>
                {quote.settlementOptions.map((o) => {
                  let preview: Quote | null = null
                  if (o.available) {
                    try {
                      preview = quoteFor(o.id)
                    } catch {
                      preview = null
                    }
                  }
                  const selected = quote.settlement.id === o.id
                  return (
                    <label
                      key={o.id}
                      className={`rounded-xl border-2 p-4 ${o.available ? "cursor-pointer" : "opacity-50 cursor-not-allowed"} ${selected ? "border-primary bg-primary/5" : "border-gray-200"}`}
                    >
                      <input
                        type="radio"
                        name="settlement"
                        className="sr-only"
                        checked={selected}
                        disabled={!o.available}
                        onChange={() => update({ settlementOptionId: o.id, depositCents: null })}
                      />
                      <div className="font-semibold">{o.label}</div>
                      <div className="text-sm text-muted-foreground">
                        {o.settlementDiscountBps > 0 ? `Save ${pct(o.settlementDiscountBps)} on your membership` : "Regular membership price"}
                      </div>
                      {!o.available && <div className="text-xs mt-1">Not available — not enough months left this year</div>}
                      {preview && (
                        <div className="text-sm mt-1">
                          {o.paymentMonths === 1
                            ? `${formatCents(preview.contractTotalCents)} today`
                            : `${formatCents(preview.minDepositCents)} deposit, then ${o.paymentMonths - 1} monthly payments`}
                        </div>
                      )}
                    </label>
                  )
                })}
              </fieldset>

              {quote.schedule.length > 1 && (
                <>
                  <fieldset className="mb-6">
                    <legend className="font-semibold mb-2">How would you like to pay your monthly payments?</legend>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {(["invoice", "autopay"] as const).map((m) => (
                        <label key={m} className={`cursor-pointer rounded-xl border-2 p-4 ${d.paymentMethod === m ? "border-primary bg-primary/5" : "border-gray-200"}`}>
                          <input type="radio" name="method" className="sr-only" checked={d.paymentMethod === m} onChange={() => update({ paymentMethod: m })} />
                          <div className="font-semibold">{m === "invoice" ? "Pay each invoice" : "Auto-pay with your card"}</div>
                          <div className="text-sm text-muted-foreground">
                            {m === "invoice"
                              ? "We email a secure invoice before each due date."
                              : `Earn 1 point per $1 paid automatically. ${C.autopayPoints.pointsPerRedemption} points = ${formatCents(C.autopayPoints.redemptionValueCents)} toward extra services or next year's plan.`}
                          </div>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <div className="mb-8">
                    <label htmlFor="deposit" className="font-semibold block mb-1">
                      Your deposit: {formatCents(quote.depositCents)}
                    </label>
                    <p className="text-sm text-muted-foreground mb-2">A larger deposit lowers each monthly payment. The deposit is non-refundable.</p>
                    <input
                      id="deposit"
                      type="range"
                      className="w-full accent-[#00C6AE]"
                      min={quote.minDepositCents}
                      max={quote.contractTotalCents}
                      step={100}
                      value={quote.depositCents}
                      onChange={(e) => update({ depositCents: Number(e.target.value) })}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Minimum {formatCents(quote.minDepositCents)}</span>
                      <span>Full {formatCents(quote.contractTotalCents)}</span>
                    </div>
                  </div>
                </>
              )}

              <h3 className="font-semibold mb-1">Add more to your year (optional)</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Nothing is pre-selected. Member pricing is shown where your benefit applies. You can also add these later,
                for yourself or for someone you love.
              </p>
              <div className="space-y-2">
                {C.addOns.map((a) => {
                  const qty = d.addOns[a.key] ?? 0
                  const memberPrice = a.memberDiscountEligible
                    ? a.priceCents - Math.floor((a.priceCents * quote.tier.memberDiscountBps + 5000) / 10000)
                    : a.priceCents
                  return (
                    <div key={a.key} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                      <div>
                        <div className="text-sm font-medium">{a.label}</div>
                        <div className="text-xs text-muted-foreground">
                          {a.memberDiscountEligible ? (
                            <>
                              <s>{formatCents(a.priceCents)}</s> <span className="text-primary font-semibold">{formatCents(memberPrice)} member price</span>
                            </>
                          ) : (
                            <>{formatCents(a.priceCents)} · no member discount</>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button type="button" size="sm" variant="outline" aria-label={`Remove one ${a.label}`} disabled={qty === 0}
                          onClick={() => update({ addOns: { ...d.addOns, [a.key]: Math.max(0, qty - 1) }, depositCents: null })}>−</Button>
                        <span className="w-6 text-center" aria-live="polite">{qty}</span>
                        <Button type="button" size="sm" variant="outline" aria-label={`Add one ${a.label}`} disabled={qty >= 5}
                          onClick={() => update({ addOns: { ...d.addOns, [a.key]: qty + 1 }, depositCents: null })}>+</Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {d.step === 4 && quote && (
            <section aria-labelledby="s-review">
              <h2 id="s-review" className="text-2xl font-sora font-bold mb-4">Your family plan</h2>
              <ul className="text-sm space-y-1 mb-4">
                <li>
                  {quote.familyCredits} family sessions
                  {d.memories.some((m) => m.sessionKey)
                    ? ": " + d.memories.filter((m) => m.sessionKey).map((m) => `${SERVICES[m.sessionKey as ServiceKey].name}${m.month != null ? ` (${MONTHS[m.month]})` : ""}`).join(", ")
                    : ""}
                </li>
                <li>{quote.giftCredits} gift sessions{d.gifts.some((g) => g.recipient) ? ` for ${d.gifts.map((g) => g.recipient).filter(Boolean).join(" and ")}` : ""}</li>
                <li>{pct(quote.tier.memberDiscountBps)} member discount on eligible additional services</li>
                <li>Priority booking and {C.memberPerks.freeReschedulesPerSession} free reschedule per session</li>
                <li>Membership: {quote.activationDate} to {quote.termEndDate}. Unused sessions end on December 31.</li>
                {upgradeTotal > 0 && <li>Upgrade fees for the sessions you chose: {formatCents(upgradeTotal)}, paid when you book</li>}
                {quote.projectedAutopayPoints > 0 && (
                  <li>Auto-pay points: about {quote.projectedAutopayPoints} points ({formatCents(quote.projectedAutopayCreditCents)} credit)</li>
                )}
              </ul>
              <h3 className="font-semibold mb-2">Payment schedule</h3>
              <table className="w-full text-sm mb-4">
                <thead>
                  <tr className="text-left text-muted-foreground"><th className="py-1">Due</th><th>Payment</th><th className="text-right">Amount</th></tr>
                </thead>
                <tbody>
                  {quote.schedule.map((s) => (
                    <tr key={s.seq} className="border-t">
                      <td className="py-1">{s.dueDate}</td>
                      <td>{s.kind === "installment" ? `Payment ${s.seq}` : s.kind === "full" ? "Payment in full" : "Deposit (non-refundable)"}</td>
                      <td className="text-right">{formatCents(s.amountCents)}</td>
                    </tr>
                  ))}
                  <tr className="border-t font-semibold"><td className="py-1" colSpan={2}>Total</td><td className="text-right">{formatCents(quote.contractTotalCents)}</td></tr>
                </tbody>
              </table>
              <p className="text-xs text-muted-foreground mb-4">
                Your sessions unlock as you pay: the deposit unlocks the first ones, and every session is unlocked once
                your last payment clears. If you cancel, sessions already used are charged at the regular price against
                what you paid, the deposit is kept, and the rest is refunded. Full terms will be shown before enrollment.
              </p>

              {C.approved ? (
                /* ── ENROLLMENT FORM (payments open) ── */
                <div className="rounded-xl border-2 border-green-300 bg-green-50 p-4 mb-4">
                  <h3 className="font-semibold mb-1 text-green-900">Enroll your family today</h3>
                  <p className="text-sm text-green-800 mb-1">
                    Deposit: <strong>{quote ? formatCents(quote.depositCents) : "…"}</strong> — non-refundable.
                    {quote && quote.schedule.length > 1 && ` Balance: ${formatCents(quote.contractTotalCents - quote.depositCents)} in ${quote.schedule.length - 1} monthly payments.`}
                  </p>
                  <p className="text-sm text-green-700 mb-3">You will be redirected to Stripe to complete payment securely.</p>
                  <form onSubmit={startEnrollment} className="grid sm:grid-cols-2 gap-3">
                    <label className="text-sm">Full name
                      <input required maxLength={100} className="mt-1 w-full rounded-md border px-3 py-2" value={wl.fullName} onChange={(e) => setWl({ ...wl, fullName: e.target.value })} />
                    </label>
                    <label className="text-sm">Email
                      <input required type="email" maxLength={254} className="mt-1 w-full rounded-md border px-3 py-2" value={wl.email} onChange={(e) => setWl({ ...wl, email: e.target.value })} />
                    </label>
                    <label className="text-sm">Phone (optional)
                      <input type="tel" maxLength={20} className="mt-1 w-full rounded-md border px-3 py-2" value={wl.phone} onChange={(e) => setWl({ ...wl, phone: e.target.value })} />
                    </label>
                    <label className="text-sm">Best way to reach you
                      <select className="mt-1 w-full rounded-md border px-3 py-2" value={wl.contactPreference} onChange={(e) => setWl({ ...wl, contactPreference: e.target.value })}>
                        <option value="email">Email</option>
                        <option value="sms">Text message</option>
                        <option value="whatsapp">WhatsApp</option>
                      </select>
                    </label>
                    <div aria-hidden="true" style={{ display: "none" }}>
                      <label>Company<input tabIndex={-1} autoComplete="off" value={wl.company} onChange={(e) => setWl({ ...wl, company: e.target.value })} /></label>
                    </div>
                    <label className="text-sm sm:col-span-2 flex gap-2 items-start">
                      <input type="checkbox" required className="mt-1" checked={wl.contactConsent} onChange={(e) => setWl({ ...wl, contactConsent: e.target.checked })} />
                      <span>I want to enroll in the Kolabo Family Membership and agree to be contacted about my plan.</span>
                    </label>
                    <label className="text-sm sm:col-span-2 flex gap-2 items-start">
                      <input type="checkbox" required className="mt-1" checked={wl.photoAuth} onChange={(e) => setWl({ ...wl, photoAuth: e.target.checked })} />
                      <span>I authorize Kolabo Studios to use photographs from my family&apos;s sessions — including photographs of minors under 18 for whom I am the parent or legal representative — in its portfolio, website, social media and marketing.</span>
                    </label>
                    {wl.phone.trim() && (
                      <label className="text-sm sm:col-span-2 flex gap-2 items-start">
                        <input type="checkbox" className="mt-1" checked={wl.smsConsent} onChange={(e) => setWl({ ...wl, smsConsent: e.target.checked })} />
                        <span>
                          Text me updates about my membership at this number (optional). Message frequency varies. Msg &amp; data rates may apply. Reply STOP to opt out.
                        </span>
                      </label>
                    )}
                    <label className="text-sm sm:col-span-2 flex gap-2 items-start">
                      <input type="checkbox" className="mt-1" checked={wl.marketingConsent} onChange={(e) => setWl({ ...wl, marketingConsent: e.target.checked })} />
                      <span>Also send me Kolabo Studios news and offers (optional).</span>
                    </label>
                    <div className="sm:col-span-2 flex flex-wrap gap-3 items-center">
                      <Button type="submit" disabled={enrollState.state === "sending" || !quote} className="bg-green-700 hover:bg-green-800 text-white">
                        {enrollState.state === "sending" ? "Redirecting to payment…" : `Pay Deposit${quote ? ` — ${formatCents(quote.depositCents)}` : ""}`}
                      </Button>
                      <Button asChild variant="ghost">
                        <a href={talkHref} target={whatsapp ? "_blank" : undefined} rel="noopener noreferrer">Talk to Kolabo Studios</a>
                      </Button>
                    </div>
                    {enrollState.state === "error" && <p className="text-sm text-red-600 sm:col-span-2" role="alert">{enrollState.message}</p>}
                  </form>
                </div>
              ) : (
                /* ── WAITLIST FORM (payments not yet open) ── */
                <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-4 mb-4">
                  <h3 className="font-semibold mb-1">Enrollment opens soon — save your family&apos;s spot</h3>
                  <p className="text-sm text-muted-foreground mb-3">No payment today. We&apos;ll email you a confirmation now and contact you when enrollment opens, with this plan ready.</p>
                  {wlState.state === "done" ? (
                    <p className="font-medium" role="status">You&apos;re on the list. Check your email for your confirmation.</p>
                  ) : (
                    <form onSubmit={joinWaitlist} className="grid sm:grid-cols-2 gap-3">
                      <label className="text-sm">Full name
                        <input required maxLength={100} className="mt-1 w-full rounded-md border px-3 py-2" value={wl.fullName} onChange={(e) => setWl({ ...wl, fullName: e.target.value })} />
                      </label>
                      <label className="text-sm">Email
                        <input required type="email" maxLength={254} className="mt-1 w-full rounded-md border px-3 py-2" value={wl.email} onChange={(e) => setWl({ ...wl, email: e.target.value })} />
                      </label>
                      <label className="text-sm">Phone (optional)
                        <input type="tel" maxLength={20} className="mt-1 w-full rounded-md border px-3 py-2" value={wl.phone} onChange={(e) => setWl({ ...wl, phone: e.target.value })} />
                      </label>
                      <label className="text-sm">Best way to reach you
                        <select className="mt-1 w-full rounded-md border px-3 py-2" value={wl.contactPreference} onChange={(e) => setWl({ ...wl, contactPreference: e.target.value })}>
                          <option value="email">Email</option>
                          <option value="sms">Text message</option>
                          <option value="whatsapp">WhatsApp</option>
                        </select>
                      </label>
                      <div aria-hidden="true" style={{ display: "none" }}>
                        <label>Company<input tabIndex={-1} autoComplete="off" value={wl.company} onChange={(e) => setWl({ ...wl, company: e.target.value })} /></label>
                      </div>
                      <label className="text-sm sm:col-span-2 flex gap-2 items-start">
                        <input type="checkbox" required className="mt-1" checked={wl.contactConsent} onChange={(e) => setWl({ ...wl, contactConsent: e.target.checked })} />
                        <span>Contact me about the Kolabo Family Membership and when enrollment opens.</span>
                      </label>
                      <label className="text-sm sm:col-span-2 flex gap-2 items-start">
                        <input type="checkbox" required className="mt-1" checked={wl.photoAuth} onChange={(e) => setWl({ ...wl, photoAuth: e.target.checked })} />
                        <span>I authorize Kolabo Studios to use photographs from my family&apos;s sessions — including photographs of minors under 18 for whom I am the parent or legal representative — in its portfolio, website, social media and marketing.</span>
                      </label>
                      {wl.phone.trim() && (
                        <label className="text-sm sm:col-span-2 flex gap-2 items-start">
                          <input type="checkbox" className="mt-1" checked={wl.smsConsent} onChange={(e) => setWl({ ...wl, smsConsent: e.target.checked })} />
                          <span>Text me updates about my membership at this number (optional). Message frequency varies. Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help.</span>
                        </label>
                      )}
                      <label className="text-sm sm:col-span-2 flex gap-2 items-start">
                        <input type="checkbox" className="mt-1" checked={wl.marketingConsent} onChange={(e) => setWl({ ...wl, marketingConsent: e.target.checked })} />
                        <span>Also send me Kolabo Studios news and offers (optional).</span>
                      </label>
                      <div className="sm:col-span-2 flex flex-wrap gap-3 items-center">
                        <Button type="submit" disabled={wlState.state === "sending"}>
                          {wlState.state === "sending" ? "Saving…" : "Join the waitlist"}
                        </Button>
                        <Button asChild variant="ghost">
                          <a href={talkHref} target={whatsapp ? "_blank" : undefined} rel="noopener noreferrer">Talk to Kolabo Studios</a>
                        </Button>
                      </div>
                      {wlState.state === "error" && <p className="text-sm text-red-600 sm:col-span-2" role="alert">{wlState.message}</p>}
                    </form>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-3 items-center">
                <Button type="button" variant="outline" size="sm" onClick={verifyOnServer} disabled={serverCheck.state === "loading"}>
                  {serverCheck.state === "loading" ? "Checking…" : "Verify quote with server"}
                </Button>
                <span className="text-sm" aria-live="polite">
                  {serverCheck.state === "ok" && (serverCheck.matches ? `Server quote matches${serverCheck.quoteId ? ` (${serverCheck.quoteId})` : " (unsigned)"}.` : "Server quote differs — the server price is authoritative.")}
                  {serverCheck.state === "error" && `Server check failed: ${serverCheck.message}`}
                </span>
              </div>
            </section>
          )}

          <div className="flex justify-between mt-8">
            <Button type="button" variant="outline" disabled={d.step === 0} onClick={() => update({ step: d.step - 1 })}>Back</Button>
            {d.step < STEPS.length - 1 && (
              <Button type="button" onClick={() => update({ step: d.step + 1 })}>
                {d.step === 0 ? "Build Your Family Plan" : "Continue"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <aside aria-label="Live plan summary" className="lg:sticky lg:top-24 h-fit rounded-xl border bg-white p-5">
        <h2 className="font-sora font-bold text-lg mb-3">Your plan, live</h2>
        {result.error && <p className="text-sm text-red-600">{result.error}</p>}
        {quote && (
          <dl className="text-sm space-y-2" aria-live="polite">
            <div className="flex justify-between"><dt>Sessions included</dt><dd>{quote.familyCredits} + {quote.giftCredits} gifts</dd></div>
            <div className="flex justify-between"><dt>Member benefit</dt><dd>{pct(quote.tier.memberDiscountBps)} off eligible extras</dd></div>
            <div className="flex justify-between"><dt>Membership ({quote.totalIncludedCredits} × {formatCents(quote.creditPriceCents)})</dt><dd>{formatCents(quote.core.normalCents)}</dd></div>
            {quote.core.settlementDiscountCents > 0 && (
              <div className="flex justify-between text-primary"><dt>{quote.settlement.label} saving</dt><dd>−{formatCents(quote.core.settlementDiscountCents)}</dd></div>
            )}
            {quote.addOnLines.length > 0 && (
              <div className="flex justify-between"><dt>Extras</dt><dd>{formatCents(quote.addOnsNetCents)}</dd></div>
            )}
            {quote.memberDiscountTotalCents > 0 && (
              <div className="flex justify-between text-primary text-xs"><dt>incl. member savings</dt><dd>−{formatCents(quote.memberDiscountTotalCents)}</dd></div>
            )}
            <div className="flex justify-between border-t pt-2 font-semibold"><dt>Total</dt><dd>{formatCents(quote.contractTotalCents)}</dd></div>
            <div className="flex justify-between"><dt>{quote.schedule.length > 1 ? "Deposit" : "Due at enrollment"}</dt><dd>{formatCents(quote.depositCents)}</dd></div>
            {quote.schedule.length > 1 && (
              <div className="flex justify-between text-muted-foreground"><dt>Then</dt><dd>{quote.schedule.length - 1} monthly payments</dd></div>
            )}
            <div className="flex justify-between text-muted-foreground"><dt>Plan ends</dt><dd>Dec 31, {quote.termEndDate.slice(0, 4)}</dd></div>
            {quote.totalSavingsCents > 0 && (
              <div className="rounded-md bg-primary/10 text-primary px-2 py-1 text-center font-medium">You save {formatCents(quote.totalSavingsCents)}</div>
            )}
          </dl>
        )}
        <p className="text-[11px] text-muted-foreground mt-3">Pricing {C.version}. {C.approved ? "Enrollment open." : "Enrollment not open yet."}</p>
      </aside>
    </div>
  )
}
