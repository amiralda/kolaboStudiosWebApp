"use client"

// Kolabo Family Membership — plan builder (staging).
//
// Engineered Touch: the customer builds the plan instead of reading about it.
//   1. My family      — first touch in the opening screen: the +/- control
//                       instantly redraws their sessions and benefit.
//   2. My memories    — self-investment: they place occasions on their year.
//   3. My generosity  — personalization: the two gifts carry names they type.
//   4. My plan        — control: add-ons, payment speed and deposit move the
//                       live quote immediately.
//   Take-home bridge  — the draft is saved on this device so returning feels
//                       like finishing, not starting.
//
// Honest-use rules: no preselected paid add-ons, no countdowns, no fake
// scarcity; preferred dates are labeled as preferences, not bookings.
// The browser quote is a preview — the server recomputes it (Review step).

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { OCCASIONS, PROVISIONAL_CONFIG as C, type SettlementOption } from "@/lib/membership/config"
import { buildQuote, formatCents, QuoteError, type Quote } from "@/lib/membership/quote"

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const STEPS = ["My family", "My memories", "My generosity", "My plan", "Review"] as const
const DRAFT_KEY = "kolabo-family-membership-draft-v1"

type Memory = { displayName: string; occasion: string; month: number | null }
type Gift = { recipient: string; message: string }
type Draft = {
  step: number
  members: number
  memories: Memory[]
  gifts: Gift[]
  addOns: Record<string, number>
  settlementOptionId: SettlementOption["id"]
  depositCents: number | null
}

const emptyMemory = (): Memory => ({ displayName: "", occasion: "", month: null })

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
  depositCents: null,
}

function pct(bps: number) {
  return `${bps / 100}%`
}

export function PlanBuilder() {
  const [d, setD] = useState<Draft>(initialDraft)
  const [restored, setRestored] = useState(false)
  const [serverCheck, setServerCheck] = useState<
    { state: "idle" | "loading" } | { state: "ok"; matches: boolean; quoteId: string | null } | { state: "error"; message: string }
  >({ state: "idle" })

  // Take-home bridge: restore a saved draft on this device.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const saved = JSON.parse(raw) as Draft
        if (saved && typeof saved.members === "number") {
          setD({ ...initialDraft, ...saved })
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

  const addOnInput = useMemo(
    () => Object.entries(d.addOns).filter(([, q]) => q > 0).map(([key, quantity]) => ({ key, quantity })),
    [d.addOns],
  )

  const result = useMemo((): { quote: Quote; error: null } | { quote: null; error: string } => {
    try {
      const base = buildQuote({ members: d.members, settlementOptionId: d.settlementOptionId, addOns: addOnInput }, C)
      const dep =
        d.depositCents != null && d.depositCents >= base.minDepositCents && d.depositCents <= base.contractTotalCents
          ? d.depositCents
          : undefined
      return {
        quote: dep ? buildQuote({ members: d.members, settlementOptionId: d.settlementOptionId, addOns: addOnInput, depositCents: dep }, C) : base,
        error: null,
      }
    } catch (e) {
      return { quote: null, error: e instanceof QuoteError ? e.message : "Unable to calculate." }
    }
  }, [d.members, d.settlementOptionId, addOnInput, d.depositCents])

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
          settlementOptionId: d.settlementOptionId,
          addOns: addOnInput,
          depositCents: quote.depositCents,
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
        matches: s.contractTotalCents === quote.contractTotalCents && s.depositCents === quote.depositCents,
        quoteId: json.quoteId,
      })
    } catch {
      setServerCheck({ state: "error", message: "Network error" })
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

  const eligibleServices = C.addOns.filter((a) => a.kind === "service")
  const products = C.addOns.filter((a) => a.kind === "product")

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
              <p className="text-xs text-muted-foreground mt-2">
                Larger household? <Link href="/contact" className="underline">Ask us for a custom plan.</Link>
              </p>
              <h3 className="font-semibold mt-8 mb-2">Want to make it yours? (optional)</h3>
              <p className="text-sm text-muted-foreground mb-3">A first name or nickname is enough. We never need birth dates to quote.</p>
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
              <p className="text-muted-foreground mb-6">
                Choose an occasion and a preferred month for each family session. These are preferences to help us plan —
                your actual date is confirmed when you book, based on availability.
              </p>
              <div className="space-y-3">
                {d.memories.map((m, i) => (
                  <div key={i} className="grid sm:grid-cols-[1fr_1fr_140px] gap-2 items-center">
                    <span className="font-medium">{m.displayName || `Family session ${i + 1}`}</span>
                    <label>
                      <span className="sr-only">Occasion for session {i + 1}</span>
                      <select
                        className="w-full rounded-md border px-3 py-2"
                        value={m.occasion}
                        onChange={(e) => {
                          const memories = [...d.memories]
                          memories[i] = { ...m, occasion: e.target.value }
                          update({ memories })
                        }}
                      >
                        <option value="">Choose an occasion</option>
                        {OCCASIONS.map((o) => (
                          <option key={o}>{o}</option>
                        ))}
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
              <h3 className="font-semibold mt-8 mb-3">Your year at a glance</h3>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1">
                {MONTHS.map((mo, idx) => {
                  const here = d.memories.filter((m) => m.month === idx)
                  return (
                    <div key={mo} className={`rounded-md border p-2 min-h-[72px] text-xs ${here.length ? "bg-primary/10 border-primary/40" : "bg-gray-50"}`}>
                      <div className="font-semibold mb-1">{mo}</div>
                      {here.map((m, k) => (
                        <div key={k} className="truncate" title={`${m.displayName || "Family"} — ${m.occasion || "session"}`}>
                          {m.occasion || "Session"}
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
                Your membership includes two standard photography sessions to gift. Add a name and a note now, or decide
                later from your member dashboard.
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
                Gift sessions are standard photography sessions, not cash or gift cards. Eligibility, claiming and
                validity terms will be shown before checkout.
              </p>
            </section>
          )}

          {d.step === 3 && (
            <section aria-labelledby="s-plan">
              <h2 id="s-plan" className="text-2xl font-sora font-bold mb-2">Choose how you pay</h2>
              <p className="text-muted-foreground mb-4">
                Start with a deposit of at least {pct(C.minDepositBps)}. The sooner you settle, the more you save on your membership.
              </p>
              <fieldset className="grid sm:grid-cols-2 gap-3 mb-6">
                <legend className="sr-only">Payment option</legend>
                {C.settlementOptions.map((o) => {
                  let preview: Quote | null = null
                  try {
                    preview = buildQuote({ members: d.members, settlementOptionId: o.id, addOns: addOnInput }, C)
                  } catch {
                    preview = null
                  }
                  const selected = d.settlementOptionId === o.id
                  return (
                    <label key={o.id} className={`cursor-pointer rounded-xl border-2 p-4 ${selected ? "border-primary bg-primary/5" : "border-gray-200"}`}>
                      <input
                        type="radio"
                        name="settlement"
                        className="sr-only"
                        checked={selected}
                        onChange={() => update({ settlementOptionId: o.id, depositCents: null })}
                      />
                      <div className="font-semibold">{o.label}</div>
                      <div className="text-sm text-muted-foreground">
                        {o.settlementDiscountBps > 0 ? `Save ${pct(o.settlementDiscountBps)} on your membership` : "Normal membership price"}
                      </div>
                      {preview && (
                        <div className="text-sm mt-1">
                          {o.installmentCount === 0
                            ? `${formatCents(preview.contractTotalCents)} today`
                            : `${formatCents(preview.minDepositCents)} deposit, then ${o.installmentCount} payments`}
                        </div>
                      )}
                    </label>
                  )
                })}
              </fieldset>

              {quote && quote.schedule.length > 1 && (
                <div className="mb-8">
                  <label htmlFor="deposit" className="font-semibold block mb-1">
                    Your deposit: {formatCents(quote.depositCents)}
                  </label>
                  <p className="text-sm text-muted-foreground mb-2">A larger deposit lowers each remaining payment.</p>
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
              )}

              <h3 className="font-semibold mb-1">Add more to your year (optional)</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Nothing is pre-selected. Member pricing is shown where your benefit applies. You can also add these later.
              </p>
              <div className="space-y-2">
                {[...eligibleServices, ...products].map((a) => {
                  const qty = d.addOns[a.key] ?? 0
                  const memberPrice = quote && a.memberDiscountEligible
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
                            <>{formatCents(a.priceCents)} · not eligible for member discount</>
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
                <li>{quote.familyCredits} family sessions{d.memories.some((m) => m.occasion) ? ": " + d.memories.filter((m) => m.occasion).map((m) => `${m.occasion}${m.month != null ? ` (${MONTHS[m.month]})` : ""}`).join(", ") : ""}</li>
                <li>{quote.giftCredits} gift sessions{d.gifts.some((g) => g.recipient) ? ` for ${d.gifts.map((g) => g.recipient).filter(Boolean).join(" and ")}` : ""}</li>
                <li>{pct(quote.tier.memberDiscountBps)} member discount on eligible additional services</li>
                <li>Membership term: {quote.activationDate} to {quote.termEndDate} (12 months from activation — proposed)</li>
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
                      <td>{s.kind === "installment" ? `Installment ${s.seq}` : s.kind === "full" ? "Payment in full" : "Deposit"}</td>
                      <td className="text-right">{formatCents(s.amountCents)}</td>
                    </tr>
                  ))}
                  <tr className="border-t font-semibold"><td className="py-1" colSpan={2}>Total</td><td className="text-right">{formatCents(quote.contractTotalCents)}</td></tr>
                </tbody>
              </table>
              <div className="rounded-lg bg-gray-50 p-3 text-xs text-muted-foreground mb-4">
                Still to be finalized before enrollment opens: session inclusions and deliverables, gift claiming and validity,
                rescheduling and cancellation, missed payments, unused sessions, renewal, and taxes. You will review and accept
                these terms before paying.
              </div>
              <div className="flex flex-wrap gap-3 items-center">
                <Button type="button" disabled title="Enrollment opens after final approval">
                  Enrollment not open yet (preview)
                </Button>
                <Button type="button" variant="outline" onClick={verifyOnServer} disabled={serverCheck.state === "loading"}>
                  {serverCheck.state === "loading" ? "Checking…" : "Verify quote with server"}
                </Button>
                <Button asChild variant="ghost">
                  <a href={talkHref} target={whatsapp ? "_blank" : undefined} rel="noopener noreferrer">Talk to Kolabo Studios</a>
                </Button>
              </div>
              <p className="text-sm mt-3" aria-live="polite">
                {serverCheck.state === "ok" && (serverCheck.matches ? `Server quote matches${serverCheck.quoteId ? ` (${serverCheck.quoteId})` : " (unsigned — MEMBERSHIP_QUOTE_SECRET not set)"}.` : "Server quote differs — the server price is authoritative.")}
                {serverCheck.state === "error" && `Server check failed: ${serverCheck.message}`}
              </p>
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
            <div className="flex justify-between"><dt>Membership (normal)</dt><dd>{formatCents(quote.core.normalCents)}</dd></div>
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
            <div className="flex justify-between"><dt>{quote.schedule.length > 1 ? "Deposit today" : "Due today"}</dt><dd>{formatCents(quote.depositCents)}</dd></div>
            {quote.schedule.length > 1 && (
              <div className="flex justify-between text-muted-foreground"><dt>Then</dt><dd>{quote.schedule.length - 1} payments</dd></div>
            )}
            {quote.totalSavingsCents > 0 && (
              <div className="rounded-md bg-primary/10 text-primary px-2 py-1 text-center font-medium">You save {formatCents(quote.totalSavingsCents)}</div>
            )}
          </dl>
        )}
        <p className="text-[11px] text-muted-foreground mt-3">Preview pricing ({C.version}). Not an offer.</p>
      </aside>
    </div>
  )
}
