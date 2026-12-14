// app/booking/page.tsx
"use client";

import React, { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { trackBookingStarted, trackBookingRequestSubmitted } from "@/lib/analytics";

type ServiceKey = "wedding4" | "wedding8" | "engagement4" | "engagement5" | "maternity2" | "portrait2" | "family3" | "birthday4" | "newborn2" | "graduation6" | "headshots1" | "event4" | "couples4" | "baptism2" | "boudoir2" | "corporate2" | "realestate2" | "pet2" | "sports2" | "fashion3";

const SERVICES: Record<ServiceKey, { label: string; hours: number; priceUsd: number }> = {
  wedding4:     { label: "Wedding (4h)",      hours: 4, priceUsd: 1500 },
  wedding8:     { label: "Wedding (8h)",      hours: 8, priceUsd: 2800 },
  engagement4:  { label: "Engagement (4h)",   hours: 4, priceUsd: 900  },
  engagement5:  { label: "Engagement (5h)",   hours: 5, priceUsd: 1100 },
  maternity2:   { label: "Maternity (2h)",    hours: 2, priceUsd: 550  },
  portrait2:    { label: "Portrait (2h)",     hours: 2, priceUsd: 250  },
  family3:      { label: "Family (3h)",       hours: 3, priceUsd: 300  },
  birthday4:    { label: "Birthday Party (4h)", hours: 4, priceUsd: 400 },
  newborn2:     { label: "Newborn (2h)",      hours: 2, priceUsd: 400  },
  graduation6:  { label: "Graduation (6h)",   hours: 6, priceUsd: 800  },
  headshots1:   { label: "Headshots (1h)",    hours: 1, priceUsd: 150  },
  event4:       { label: "Event Coverage (4h)", hours: 4, priceUsd: 1000 },
  couples4:     { label: "Couples / Anniversary (4h)", hours: 4, priceUsd: 500 },
  baptism2:     { label: "Baptism / Christening (2h)", hours: 2, priceUsd: 300 },
  boudoir2:     { label: "Boudoir (2h)",      hours: 2, priceUsd: 400  },
  corporate2:   { label: "Corporate / Business (2h)", hours: 2, priceUsd: 450 },
  realestate2:  { label: "Real Estate (2h)",  hours: 2, priceUsd: 650  },
  pet2:         { label: "Pet Photography (2h)", hours: 2, priceUsd: 300 },
  sports2:      { label: "Sports (2h)",       hours: 2, priceUsd: 400  },
  fashion3:     { label: "Fashion (3h)",      hours: 3, priceUsd: 550  },
};

// Map ET-001 hyphenated keys (used by gallery/plan CTAs) to form keys
const SERVICE_KEY_MAP: Record<string, ServiceKey> = {
  "wedding-4h":    "wedding4",
  "wedding-8h":    "wedding8",
  "engagement-4h": "engagement4",
  "engagement-5h": "engagement5",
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
  const [company, setCompany] = React.useState<string>("");
  const [agree, setAgree] = React.useState<boolean>(false);
  const [loading, setLoading] = React.useState(false);
  const [status, setStatus] = React.useState<{ type: "error"; message: string } | null>(null);
  const [bookedDates, setBookedDates] = React.useState<string[]>([]);
  const [dateError, setDateError] = React.useState<string | null>(null);

  const selected = SERVICES[service];
  const deposit = Math.round(selected.priceUsd * 0.6);

  React.useEffect(() => {
    trackBookingStarted(service);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update selection if URL param changes after mount
  React.useEffect(() => {
    const key = searchParams.get("service") ?? "";
    if (key) setService(resolveServiceKey(key));
  }, [searchParams]);

  // No double-booking: a date is unavailable once a booking for it is
  // CONFIRMED (deposit paid or Dany marked it confirmed).
  React.useEffect(() => {
    fetch("/api/booked-dates")
      .then((res) => (res.ok ? res.json() : { dates: [] }))
      .then((data) => {
        if (Array.isArray(data?.dates)) setBookedDates(data.dates);
      })
      .catch(() => {});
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
        body: JSON.stringify({ serviceKey: service, name, email: clientEmail, phone, date, time, location, details, company }),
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
    <main className="max-w-xl mx-auto px-4 py-12">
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
        <label className="block mb-3">
          <span className="block text-sm mb-1">Service</span>
          <select className="w-full border rounded-md px-3 py-2" value={service} onChange={(e) => setService(e.target.value as ServiceKey)}>
            {Object.entries(SERVICES).map(([key, s]) => (
              <option key={key} value={key}>{s.label} — ${s.priceUsd}</option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3 mb-3">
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

        <div className="grid grid-cols-2 gap-3 mb-3">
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

        {/* Honeypot: hidden from humans, catches spam bots. */}
        <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}>
          <label>Company<input type="text" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} /></label>
        </div>

        <div className="text-sm text-zinc-600 mb-4">
          <p>Duration: {selected.hours}h + 30m buffer • Session price: <strong>${selected.priceUsd}</strong></p>
          <p>Deposit: <strong>${deposit}</strong> (60% of total) — due after we send your estimate • Currency: USD</p>
          <p className="font-medium text-zinc-800">No payment due today.</p>
        </div>

        <label className="flex items-center gap-2 mb-6">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span className="text-sm">I agree to the terms and understand a 60% non-refundable deposit is required to confirm my date.</span>
        </label>

        <Button type="submit" disabled={loading || !agree} className="w-full">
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
