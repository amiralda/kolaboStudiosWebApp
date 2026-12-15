import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { MEMBERSHIP_CONFIG } from "@/lib/membership/config"
import { isMembershipVisible } from "@/lib/membership/flags"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { sendMembershipWaitlistNotification } from "@/lib/email/resend-client"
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
  plannedOccasions: z
    .array(z.object({ occasion: z.string().max(40), month: z.number().int().min(0).max(11).nullable() }))
    .max(10)
    .optional(),
  contactConsent: z.literal(true, { errorMap: () => ({ message: "Please agree to be contacted about the membership." }) }),
  marketingConsent: z.boolean().default(false),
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

  let supabase
  try {
    supabase = createSupabaseServerClient()
  } catch {
    console.error("[membership-waitlist] database not configured")
    return NextResponse.json({ error: "The waitlist is temporarily unavailable. Please contact us directly." }, { status: 503 })
  }

  const { error } = await supabase.from("membership_waitlist").upsert(
    {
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
      config_version: MEMBERSHIP_CONFIG.version,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "email" },
  )
  if (error) {
    console.error("[membership-waitlist] insert error", error.message)
    return NextResponse.json({ error: "We could not save your spot. Please try again." }, { status: 500 })
  }

  const mail = await sendMembershipWaitlistNotification({
    fullName: d.fullName,
    email: d.email,
    phone: d.phone || undefined,
    contactPreference: d.contactPreference,
    members: d.members,
    settlementOption: d.settlementOptionId,
    paymentMethod: d.paymentMethod,
    marketingConsent: d.marketingConsent,
  })
  if (!mail.success) console.error("[membership-waitlist] notification failed", mail.error)

  return NextResponse.json({ ok: true })
}
