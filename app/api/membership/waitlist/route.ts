import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { MEMBERSHIP_CONFIG } from "@/lib/membership/config"
import { dataEnvironment, isMembershipVisible } from "@/lib/membership/flags"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { notifyWaitlistJoined } from "@/lib/membership/notify"
import { waitlistSummary } from "@/lib/membership/summary"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * POST /api/membership/waitlist — Decision #11: the Jan 1 launch collects a
 * waitlist; no payment. Stores only what is needed to follow up: contact,
 * household size, payment preferences and planned occasions (no family
 * names, no birth dates). One row per email; a repeat sign-up updates it.
 * If the database is not configured the sign-up is refused (503) rather
 * than silently lost.
 */
const Body = z.object({
  fullName: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  contactPreference: z.enum(["email", "sms", "whatsapp"]).default("email"),
  members: z.number().int().min(2).max(50),
  settlementOptionId: z.enum(["full", "3m", "6m", "9m", "12m"]).optional(),
  paymentMethod: z.enum(["invoice", "autopay"]).optional(),
  addOns: z
    .array(z.object({ key: z.string().max(80), quantity: z.number().int().min(1).max(20) }))
    .max(30)
    .optional(),
  depositCents: z.number().int().min(0).max(10_000_000).optional(),
  // Where the visitor came from: qr, link, banner, direct… (for Dany's tracking)
  source: z.string().regex(/^[a-z0-9_-]{1,30}$/i).optional(),
  plannedOccasions: z
    .array(z.object({ occasion: z.string().max(40), month: z.number().int().min(0).max(11).nullable() }))
    .max(10)
    .optional(),
  contactConsent: z.literal(true, { errorMap: () => ({ message: "Please agree to be contacted about the membership." }) }),
  marketingConsent: z.boolean().default(false),
  // Separate, explicit opt-in to text messages (needs a phone number).
  smsConsent: z.boolean().default(false),
  // Honeypot: hidden in the form; humans leave it empty.
  company: z.string().max(100).optional(),
})

export async function POST(req: NextRequest) {
  if (!isMembershipVisible()) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const ip = getClientIp(req)
  if (!(await checkRateLimit(`membership-waitlist:${ip}`, 5, 60))) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment." }, { status: 429, headers: { "Retry-After": "60" } })
  }

  let parsed
  try {
    parsed = Body.safeParse(await req.json())
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 })
  }
  const d = parsed.data
  if (d.company) return NextResponse.json({ ok: true }) // bot: pretend success
  if (d.smsConsent && !d.phone) {
    return NextResponse.json({ error: "Please add a phone number to receive text messages." }, { status: 400 })
  }

  let supabase
  try {
    supabase = createSupabaseServerClient()
  } catch {
    console.error("[membership-waitlist] database not configured")
    return NextResponse.json({ error: "The waitlist is temporarily unavailable. Please contact us directly." }, { status: 503 })
  }

  const { error } = await supabase.from("membership_waitlist").upsert(
    {
      environment: dataEnvironment(),
      email: d.email,
      full_name: d.fullName,
      phone: d.phone || null,
      contact_preference: d.contactPreference,
      members_count: d.members,
      settlement_option: d.settlementOptionId ?? null,
      payment_method: d.paymentMethod ?? null,
      planned_occasions: (d.plannedOccasions ?? []).filter((o) => o.occasion),
      contact_consent: true,
      marketing_consent: d.marketingConsent,
      sms_consent: d.smsConsent,
      add_ons: (d.addOns ?? []).filter((a) => MEMBERSHIP_CONFIG.addOns.some((x) => x.key === a.key)),
      chosen_deposit_cents: d.depositCents ?? null,
      source: d.source?.toLowerCase() ?? "direct",
      sms_consent_at: d.smsConsent ? new Date().toISOString() : null,
      config_version: MEMBERSHIP_CONFIG.version,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "environment,email" },
  )
  if (error) {
    console.error("[membership-waitlist] insert error", error.message)
    return NextResponse.json({ error: "We could not save your spot. Please try again." }, { status: 500 })
  }

  // Plan summary for the emails: same engine as the page, so totals match.
  const summary = waitlistSummary({
    members: d.members,
    settlementOptionId: d.settlementOptionId,
    paymentMethod: d.paymentMethod,
    addOns: (d.addOns ?? []).filter((a) => MEMBERSHIP_CONFIG.addOns.some((x) => x.key === a.key)),
    depositCents: d.depositCents,
  })

  await notifyWaitlistJoined(supabase, {
    fullName: d.fullName,
    email: d.email,
    phone: d.phone || null,
    smsConsent: d.smsConsent,
    contactPreference: d.contactPreference,
    members: d.members,
    settlementOptionId: d.settlementOptionId,
    paymentMethod: d.paymentMethod,
    marketingConsent: d.marketingConsent,
    summary,
  })

  return NextResponse.json({ ok: true })
}
