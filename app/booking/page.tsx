// app/booking/page.tsx
"use client";

import React, { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { trackBookingStarted, trackBookingRequestSubmitted } from "@/lib/analytics";
import { SERVICES, type ServiceKey } from "@/lib/booking-services";

// Map ET-001 hyphenated keys (used by gallery/plan CTAs) to form keys
const SERVICE_KEY_MAP: Record<string, ServiceKey> = {
  "wedding-4h":    "wedding4",
  "wedding-8h":    "wedding8",
  "engagement-4h": "engagement4",
  "engagement-5h": "engagement4",
  "maternity-2h":  "maternity2",
};

function resolveServiceKey(param: string): ServiceKey {
  if (param in SERVICES) return param as ServiceKey;
  if (param in SERVICE_KEY_MAP) return SERVICE_KEY_MAP[param];
  return "wedding4";
}

function BookingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const paramService = searchParams.get("service") ?? "";
  const defaultService = resolveServiceKey(paramService);

  const [service, setService] = React.useState<ServiceKey>(defaultService);
  const [name, setName] = React.useState<string>("");
  const [clientEmail, setClientEmail] = React.useState<string>("");
  const [phone, setPhone] = React.useState<string>("");
  const [date, setDate] = React.useState<string>("");
  const [time, setTime] = React.useState<string>("");
  const [location, setLocation] = React.useState<string>("");
  const [details, setDetails] = React.useState<string>("");
  const [promoCode, setPromoCode] = React.useState<string>(searchParams.get("promo")?.toUpperCase() ?? "");
  const [promoStatus, setPromoStatus] = React.useState<{ valid: boolean; label?: string; description?: string; discountValue?: number; type?: string; error?: string } | null>(null);
  const [promoChecking, setPromoChecking] = React.useState(false);
  const [company, setCompany] = React.useState<string>("");
  const [agree, setAgree] = React.useState<boolean>(false);
  const [photoAuth, setPhotoAuth] = React.useState<boolean>(false);
  const [isTest] = React.useState<boolean>(searchParams.get("test") === "1");
  const [loading, setLoading] = React.useState(false);
  const [status, setStatus] = React.useState<{ type: "error"; message: string } | null>(null);
  const [bookedDates, setBookedDates] = React.useState<string[]>([]);
  const [dateError, setDateError] = React.useState<string | null>(null);
  const [dynamicServices, setDynamicServices] = React.useState<Array<{ key: string; label: string; priceUsd: number; hours: number }> | null>(null);

  // Load dynamic prices from DB (falls back to static if unavailable)
  React.useEffect(() => {
    fetch("/api/services").then(r => r.json()).then(data => {
      if (data?.services) setDynamicServices(data.services.map((s: { key: string; label: string; price_usd?: number; priceUsd?: number; hours: number }) => ({ key: s.key, label: s.label, priceUsd: s.price_usd ?? s.priceUsd ?? 0, hours: s.hours })))
    }).catch((e: unknown) => { console.warn('[booking] could not load dynamic prices, using static fallback:', e instanceof Error ? e.message : String(e)) })
  }, []);

  const serviceList = dynamicServices ?? Object.entries(SERVICES).map(([key, s]) => ({ key, label: s.label, priceUsd: s.priceUsd, hours: s.hours }));
  const selectedDynamic = serviceList.find(s => s.key === service) ?? serviceList[0];
  const selected = { ...SERVICES[service as ServiceKey] ?? SERVICES.wedding4, priceUsd: selectedDynamic?.priceUsd ?? SERVICES[service as ServiceKey]?.priceUsd ?? 0 };
  const discountUsd = promoStatus?.valid ? (promoStatus.discountValue ?? 0) : 0;
  const discountedPrice = Math.max(0, selected.priceUsd - discountUsd);
  const deposit = Math.round(discountedPrice * 0.6);
  const balance = discountedPrice - deposit;

  React.useEffect(() => {
    trackBookingStarted(service);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update selection if URL param changes after mount
  React.useEffect(() => {
    const key = searchParams.get("service") ?? "";
    if (key) setService(resolveServiceKey(key));
  }, [searchParams]);

  // Validate promo code after user stops typing (300ms debounce)
  React.useEffect(() => {
    if (!promoCode.trim()) { setPromoStatus(null); return; }
    const timer = setTimeout(async () => {
      setPromoChecking(true);
      try {
        const res = await fetch(`/api/validate-promo?code=${encodeURIComponent(promoCode.trim())}`);
        const data = await res.json();
        setPromoStatus(data);
      } catch { setPromoStatus({ valid: false, error: "Could not validate code" }); }
      finally { setPromoChecking(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [promoCode]);

  // No double-booking: a date is unavailable once a booking for it is
  // CONFIRMED (deposit paid or Dany marked it confirmed).
  React.useEffect(() => {
    fetch("/api/booked-dates")
      .then((res) => (res.ok ? res.json() : { dates: [] }))
      .then((data) => {
        if (Array.isArray(data?.dates)) setBookedDates(data.dates);
      })
      .catch((e: unknown) => { console.warn('[booking] could not load booked dates:', e instanceof Error ? e.message : String(e)) });
  }, []);

  function handleDateChange(value: string) {
    setDate(value);
    if (value && bookedDates.includes(value)) {
      setDateError("This date is already booked — please choose another date.");
    } else {
      setDateError(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    if (!agree) {
      setStatus({ type: "error", message: "Please accept the terms to continue." });
      return;
    }
    if (!photoAuth) {
      setStatus({ type: "error", message: "Please accept the photo authorization to continue." });
      return;
    }
    if (!name || !clientEmail || !phone || !date || !time || !location || !details) {
      setStatus({ type: "error", message: "Please fill in all fields so we can prepare your estimate." });
      return;
    }
    if (bookedDates.includes(date)) {
      setStatus({ type: "error", message: "That date is already booked. Please choose another date." });
      return;
    }
    trackBookingRequestSubmitted(service);
    setLoading(true);
    try {
      const res = await fetch("/api/booking-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceKey: service, name, email: clientEmail, phone, date, time, location, details, company, promoCode: promoCode.trim().toUpperCase() || undefined, photoAuthorizationGiven: true, isTest }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not send your booking request.");
      router.push("/booking/success");
    } catch (err: unknown) {
      setStatus({ type: "error", message: err instanceof Error ? err.message : "Something went wrong." });
      setLoading(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      {isTest && (
        <div className="mb-4 rounded-md border-2 border-orange-400 bg-orange-50 px-4 py-3 text-sm font-bold text-orange-800 text-center">
          ⚠️ TEST MODE — This booking will be flagged TEST in the admin notification. No real booking will be created.
        </div>
      )}
      <h1 className="text-3xl font-bold mb-2">Book a Session</h1>
      <p className="text-zinc-600 mb-6">
        Tell us about your shoot — we&rsquo;ll send your estimate and a link to pay the deposit.
        <strong> No payment is due today.</strong>
      </p>

      {status && (
        <div className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {status.message}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <label className="block mb-1">
          <span className="block text-sm mb-1">Service</span>
          <select className="w-full border rounded-md px-3 py-2" value={service} onChange={(e) => setService(e.target.value as ServiceKey)}>
            {serviceList.map((s) => (
              <option key={s.key} value={s.key}>{s.label} — ${s.priceUsd.toLocaleString()}</option>
            ))}
          </select>
        </label>


        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
          <label>
            <span className="block text-sm mb-1">Date</span>
            <input type="date" required className="w-full border rounded-md px-3 py-2" value={date} onChange={(e) => handleDateChange(e.target.value)} />
            {dateError && <span className="block text-sm text-red-700 mt-1">{dateError}</span>}
            {bookedDates.length > 0 && (
              <span className="block text-xs text-zinc-500 mt-1">
                Already booked:{" "}
                {bookedDates.map((d) => {
                  try { return new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
                  catch { return d; }
                }).join(", ")}
              </span>
            )}
          </label>
          <label>
            <span className="block text-sm mb-1">Start time</span>
            <input type="time" required className="w-full border rounded-md px-3 py-2" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        </div>

        <label className="block mb-3">
          <span className="block text-sm mb-1">Location</span>
          <input type="text" required className="w-full border rounded-md px-3 py-2" placeholder="City, venue, or address" value={location} onChange={(e) => setLocation(e.target.value)} />
        </label>

        <label className="block mb-3">
          <span className="block text-sm mb-1">Your name</span>
          <input type="text" required className="w-full border rounded-md px-3 py-2" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
          <label>
            <span className="block text-sm mb-1">Your email</span>
            <input type="email" required className="w-full border rounded-md px-3 py-2" placeholder="you@email.com" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} />
          </label>
          <label>
            <span className="block text-sm mb-1">Your phone</span>
            <input type="tel" required className="w-full border rounded-md px-3 py-2" placeholder="(555) 123-4567" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
        </div>

        <label className="block mb-6">
          <span className="block text-sm mb-1">Tell us about your shoot</span>
          <textarea required rows={4} className="w-full border rounded-md px-3 py-2" placeholder="What do you need? Occasion, number of people, style, must-have shots…" value={details} onChange={(e) => setDetails(e.target.value)} />
        </label>

        <div className="mb-6">
          <label>
            <span className="block text-sm mb-1">Promo code <span className="text-zinc-400">(optional)</span></span>
            <input
              type="text"
              className={`w-full border rounded-md px-3 py-2 uppercase tracking-widest ${promoStatus?.valid ? "border-green-500 bg-green-50" : promoStatus?.valid === false ? "border-red-400" : ""}`}
              placeholder="e.g. KAT25"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              maxLength={20}
            />
          </label>
          {promoChecking && <p className="text-xs text-zinc-400 mt-1">Checking code…</p>}
          {promoStatus?.valid && (
            <p className="text-sm text-green-700 font-medium mt-1">✓ {promoStatus.label} — {promoStatus.description}</p>
          )}
          {promoStatus?.valid === false && promoCode.trim() && (
            <p className="text-sm text-red-600 mt-1">✗ {promoStatus.error}</p>
          )}
        </div>

        {/* Honeypot: hidden from humans, catches spam bots. */}
        <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}>
          <label>Company<input type="text" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} /></label>
        </div>

        <div className="text-sm text-zinc-600 mb-4 bg-zinc-50 rounded-lg p-4 border">
          <p className="mb-1">Duration: {selected.hours}h + 30m buffer</p>
          <p className="mb-1">Session price: <strong>${selected.priceUsd}</strong></p>
          {discountUsd > 0 && (
            <p className="mb-1 text-green-700 font-medium">Promo code {promoCode}: −${discountUsd}</p>
          )}
          {discountUsd > 0 && (
            <p className="mb-1">Total after discount: <strong>${discountedPrice}</strong></p>
          )}
          <p className="mb-1">Deposit (60%): <strong>${deposit}</strong> — due after we send your estimate</p>
          <p className="mb-1">Balance due on session day: <strong>${balance}</strong></p>
          <p className="font-medium text-zinc-800 mt-2">No payment due today. Currency: USD</p>
        </div>

        <label className="flex items-start gap-2 mb-3">
          <input type="checkbox" className="mt-0.5" checked={agree} onChange={(e) => setAgree(e.target.checked)} required />
          <span className="text-sm">I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer" className="underline text-teal-700">Terms of Service</a> and understand a 60% non-refundable deposit is required to confirm my date.</span>
        </label>

        <label className="flex items-start gap-2 mb-6">
          <input type="checkbox" className="mt-0.5" checked={photoAuth} onChange={(e) => setPhotoAuth(e.target.checked)} required />
          <span className="text-sm">I authorize Kolabo Studios to use photographs from my session — including photographs of minors under 18 for whom I am the parent or legal representative — in its portfolio, website, social media and marketing.</span>
        </label>

        <Button type="submit" disabled={loading || !agree || !photoAuth} className="w-full">
          {loading ? "Sending…" : "Send Booking Request"}
        </Button>
      </form>
    </main>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<div className="max-w-xl mx-auto px-4 py-12 text-zinc-500">Loading…</div>}>
      <BookingForm />
    </Suspense>
  );
}
