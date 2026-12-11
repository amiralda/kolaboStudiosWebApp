"use client"

import React, { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { loadStripe } from "@stripe/stripe-js"
import { Button } from "@/components/ui/button"
import { SERVICES, SERVICE_BY_KEY } from "@/lib/services-data"
import { Calendar, Clock, MapPin, Mail, ChevronRight, Shield } from "lucide-react"
import { trackBookingStarted, trackBookingRequestSubmitted } from "@/lib/analytics"

const stripePromise = loadStripe(
  (process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY as string) || ""
)

function BookingForm() {
  const searchParams = useSearchParams()

  // Pre-select from ?service= URL param (e.g. /booking?service=wedding-8h)
  const paramService = searchParams.get("service") ?? ""
  const defaultService = SERVICE_BY_KEY[paramService] ? paramService : SERVICES[0].key

  const [serviceKey, setServiceKey] = React.useState<string>(defaultService)
  const [date, setDate] = React.useState<string>("")
  const [time, setTime] = React.useState<string>("")
  const [location, setLocation] = React.useState<string>("")
  const [clientEmail, setClientEmail] = React.useState<string>("")
  const [clientName, setClientName] = React.useState<string>("")
  const [agree, setAgree] = React.useState<boolean>(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string>("")

  // Track booking page viewed
  React.useEffect(() => {
    trackBookingStarted(defaultService)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update selection if URL param changes after mount
  React.useEffect(() => {
    const key = searchParams.get("service") ?? ""
    if (SERVICE_BY_KEY[key]) setServiceKey(key)
  }, [searchParams])

  const selected = SERVICE_BY_KEY[serviceKey] ?? SERVICES[0]
  const deposit = selected.depositUsd

  async function handleCheckout() {
    setError("")
    if (!agree) { setError("Please accept the deposit policy to continue."); return }
    if (!date || !time || !location || !clientEmail || !clientName) {
      setError("Please fill in all required fields.")
      return
    }

    trackBookingRequestSubmitted(serviceKey)
    setLoading(true)
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceKey,
          date,
          time,
          location,
          customerName: clientName,
          customerEmail: clientEmail,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || "Checkout failed.")

      // Use session URL directly — more reliable than redirectToCheckout
      if (data.url) {
        window.location.href = data.url
        return
      }
      // Fallback: Stripe.js redirect
      const stripe = await stripePromise
      if (data.id) {
        const result = await stripe?.redirectToCheckout({ sessionId: data.id })
        if (result?.error) throw new Error(result.error.message)
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Something went wrong."
      setError(msg)
      setLoading(false)
    }
  }

  return (
    <main className="pt-16 min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <p className="text-sm uppercase tracking-widest text-primary mb-2">Reserve Your Date</p>
          <h1 className="text-4xl font-bold font-sora mb-3">Book a Session</h1>
          <p className="text-muted-foreground">
            A 60% deposit secures your date. The remaining balance is due on the day of your session.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border p-8 space-y-6">
          {/* Service Selection */}
          <div>
            <label className="block text-sm font-medium mb-2">Session Type</label>
            <select
              className="w-full border rounded-lg px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
              value={serviceKey}
              onChange={(e) => setServiceKey(e.target.value)}
            >
              {SERVICES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label} — ${s.priceUsd.toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          {/* Selected service details */}
          <div className="bg-primary/5 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <p className="font-semibold text-sm">{selected.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{selected.description}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-muted-foreground">Session total</p>
              <p className="font-bold text-lg">${selected.priceUsd.toLocaleString()}</p>
              <div className="flex items-center gap-1 justify-end">
                <Clock className="w-3 h-3 text-primary" />
                <p className="text-xs text-primary">{selected.durationHours}h session</p>
              </div>
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 flex items-center gap-1.5">
                <Calendar className="w-4 h-4" /> Date
              </label>
              <input
                type="date"
                className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/30"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> Start Time
              </label>
              <input
                type="time"
                className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/30"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium mb-2 flex items-center gap-1.5">
              <MapPin className="w-4 h-4" /> Location / Venue
            </label>
            <input
              type="text"
              className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="City, venue name, or address"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          {/* Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Your Name</label>
              <input
                type="text"
                className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Full name"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 flex items-center gap-1.5">
                <Mail className="w-4 h-4" /> Email
              </label>
              <input
                type="email"
                className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="you@email.com"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
              />
            </div>
          </div>

          {/* Deposit summary */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Session total</span>
              <span>${selected.priceUsd.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Deposit due today (60%)</span>
              <span className="font-semibold text-primary">${deposit.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Remaining balance (at session)</span>
              <span>${(selected.priceUsd - deposit).toLocaleString()}</span>
            </div>
          </div>

          {/* Terms */}
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 rounded"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
            />
            <span className="text-sm text-muted-foreground leading-relaxed">
              I understand the{" "}
              <strong className="text-foreground">60% deposit is non-refundable</strong>{" "}
              and secures my date. Rescheduling must be requested at least 14 days in advance.
            </span>
          </label>

          {/* Error */}
          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-4 py-3">{error}</p>
          )}

          {/* CTA */}
          <Button
            onClick={handleCheckout}
            disabled={loading || !agree}
            className="w-full text-base py-6"
            size="lg"
          >
            {loading ? (
              "Redirecting to secure payment…"
            ) : (
              <>
                Pay Deposit · ${deposit.toLocaleString()}
                <ChevronRight className="ml-2 w-5 h-5" />
              </>
            )}
          </Button>

          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Shield className="w-3.5 h-3.5" />
            <span>Secure checkout powered by Stripe. Your payment info is never stored.</span>
          </div>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Not sure which package is right for you?{" "}
          <a href="/contact" className="text-primary underline underline-offset-2">
            Request a free consultation
          </a>
        </p>
      </div>
    </main>
  )
}

export default function BookingPage() {
  return (
    <Suspense fallback={
      <main className="pt-16 min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </main>
    }>
      <BookingForm />
    </Suspense>
  )
}
