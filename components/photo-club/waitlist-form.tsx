"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

type DayOption = { value: string; label: string }

export function PhotoClubWaitlistForm({ dayOptions, source }: { dayOptions: readonly DayOption[]; source: string }) {
  const [fullName, setFullName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [preferredDay, setPreferredDay] = useState("")
  const [referredBy, setReferredBy] = useState("")
  const [consent, setConsent] = useState(false)
  const [company, setCompany] = useState("") // honeypot
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle")
  const [message, setMessage] = useState("")

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (status === "sending") return
    setStatus("sending")
    setMessage("")
    try {
      const res = await fetch("/api/photo-club/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          preferredDay,
          referredBy,
          source,
          contactConsent: consent,
          company,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setStatus("error")
        setMessage(data.error ?? "Something went wrong. Please try again.")
        return
      }
      setStatus("done")
    } catch {
      setStatus("error")
      setMessage("We couldn't reach the server. Please check your connection and try again.")
    }
  }

  if (status === "done") {
    return (
      <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-6 text-center">
        <p className="text-lg font-semibold text-green-900">You&apos;re on the Photo Club waitlist.</p>
        <p className="mt-2 text-sm text-green-800">
          No payment has been taken. We&apos;ll contact you before enrollment opens.
        </p>
      </div>
    )
  }

  const input = "w-full rounded-md border px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-primary"

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Full name
          <input className={`${input} mt-1`} required maxLength={100} autoComplete="name"
            value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </label>
        <label className="block text-sm font-medium">
          Phone
          <input className={`${input} mt-1`} required type="tel" maxLength={20} autoComplete="tel"
            value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
      </div>
      <label className="block text-sm font-medium">
        Email
        <input className={`${input} mt-1`} required type="email" maxLength={254} autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>

      <fieldset>
        <legend className="text-sm font-medium">Preferred Club Day</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {dayOptions.map((o) => (
            <label key={o.value}
              className={`cursor-pointer rounded-full border px-4 py-2 text-sm transition ${
                preferredDay === o.value ? "border-primary bg-primary text-primary-foreground" : "bg-white hover:border-primary"
              }`}>
              <input type="radio" name="preferredDay" value={o.value} className="sr-only"
                checked={preferredDay === o.value} onChange={() => setPreferredDay(o.value)} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block text-sm font-medium">
        Referred by <span className="font-normal text-muted-foreground">(optional)</span>
        <input className={`${input} mt-1`} maxLength={100} placeholder="Name of the person who told you about the club"
          value={referredBy} onChange={(e) => setReferredBy(e.target.value)} />
      </label>

      {/* Honeypot: hidden from people, bots fill it. */}
      <div aria-hidden="true" style={{ display: "none" }}>
        <label>Company<input tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} /></label>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Kolabo Studios may contact me by phone, text or email about the Photo Club.</span>
      </label>

      {status === "error" && (
        <p role="alert" className="text-sm text-red-700">{message}</p>
      )}

      <Button type="submit" className="w-full" disabled={status === "sending"}>
        {status === "sending" ? "Saving your spot…" : "Join the waitlist"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">No payment today. Enrollment is not open yet.</p>
    </form>
  )
}
