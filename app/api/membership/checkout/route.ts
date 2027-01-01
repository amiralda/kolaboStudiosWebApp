// app/api/membership/checkout/route.ts
import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import Stripe from "stripe"
import { MEMBERSHIP_CONFIG } from "@/lib/membership/config"
import { assertPayable, buildQuote } from "@/lib/membership/quote"
import { verifyQuoteToken } from "@/lib/membership/signing"
import { isMembershipVisible } from "@/lib/membership/flags"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const STRIPE_SECRET_KEY =
  process.env.STRIPE_SECRET_KEY_LIVE ||
  process.env.STRIPE_SECRET_KEY ||
  process.env.STRIPE_SECRET_KEY_TEST

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://kolabostudios.com"

const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null

const Body = z.object({
  quoteToken: z.string().min(10),
  fullName: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  contactPreference: z.enum(["email", "sms", "whatsapp"]).default("email"),
  smsConsent: z.boolean().default(false),
  marketingConsent: z.boolean().default(false),
  source: z.string().regex(/^[a-z0-9_-]{1,30}$/i).optional(),
  contactConsent: z.literal(true, { errorMap: () => ({ message: "Please agree to be contacted." }) }),
  company: z.string().max(100).optional(), // honeypot
})

export async function POST(req: NextRequest) {
  if (!isMembershipVisible()) return NextResponse.json({ error: "Not found" }, { status: 404 })

  try {
    assertPayable(MEMBERSHIP_CONFIG)
  } catch {
    return NextResponse.json({ error: "Enrollment is not yet open." }, { status: 503 })
  }

  const ip = getClientIp(req)
  if (!(await checkRateLimit(`membership-checkout:${ip}`, 5, 60))) {
    return NextResponse.json({ error: "Too many requests. Please wait." }, { status: 429 })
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
  if (d.company) return NextResponse.json({ ok: true, url: `${SITE_URL}/family-membership` }) // honeypot

  if (!stripe) {
    return NextResponse.json({ error: "Payment system not configured. Please contact us at hello@kolabostudios.com." }, { status: 503 })
  }

  // Verify signed quote — ensures amounts come from the server, not the client
  const secret = process.env.MEMBERSHIP_QUOTE_SECRET
  if (!secret || secret.length < 32) {
    console.error("[membership-checkout] MEMBERSHIP_QUOTE_SECRET not set or too short")
    return NextResponse.json({ error: "Configuration error. Please contact us." }, { status: 503 })
  }

  const verified = verifyQuoteToken(d.quoteToken, secret, new Date())
  if (!verified.ok) {
    return NextResponse.json(
      { error: verified.reason === "expired" ? "Your quote has expired. Please rebuild your plan." : "Invalid quote. Please rebuild your plan." },
      { status: 400 }
    )
  }

  const payload = verified.payload
  const contractTotalCents = payload.contractTotalCents
  const depositCents = payload.depositCents
  const configVersion = payload.configVersion

  // Re-build the quote server-side from the signed inputs to get schedule + termEndDate
  const signedInput = payload.input
  const members = signedInput.members
  const settlementOptionId = signedInput.settlementOptionId
  const paymentMethod = signedInput.paymentMethod ?? "invoice"
  const addOns = signedInput.addOns ?? []

  let activationDate: string
  let termEndDate: string
  let paymentSchedule: unknown[]
  try {
    const rebuiltQuote = buildQuote(signedInput, MEMBERSHIP_CONFIG)
    activationDate = rebuiltQuote.activationDate
    termEndDate = rebuiltQuote.termEndDate
    paymentSchedule = rebuiltQuote.schedule
    // Sanity check: server amounts must match signed token
    if (rebuiltQuote.contractTotalCents !== contractTotalCents || rebuiltQuote.depositCents !== depositCents) {
      console.warn("[membership-checkout] rebuilt quote differs from signed payload", {
        signedContract: contractTotalCents, rebuiltContract: rebuiltQuote.contractTotalCents,
        signedDeposit: depositCents, rebuiltDeposit: rebuiltQuote.depositCents,
      })
      return NextResponse.json({ error: "Quote mismatch. Please rebuild your plan and try again." }, { status: 400 })
    }
  } catch (err) {
    console.error("[membership-checkout] quote rebuild error:", err instanceof Error ? err.message : String(err))
    return NextResponse.json({ error: "Could not validate quote. Please try again." }, { status: 400 })
  }

  const remainingCents = contractTotalCents - depositCents

  if (!depositCents || depositCents < 5000) {
    return NextResponse.json({ error: "Deposit amount is invalid." }, { status: 400 })
  }

  // Persist pending enrollment before redirecting — so we have a record even if
  // the browser doesn't return from Stripe. The stripe_session_id is filled in below.
  let supabase
  let enrollmentId: string | null = null
  try {
    supabase = createSupabaseServerClient()
    const { data, error } = await supabase
      .from("membership_enrollments")
      .insert({
        environment: process.env.VERCEL_ENV === "production" ? "production" : "staging",
        status: "pending_payment",
        full_name: d.fullName,
        email: d.email,
        phone: d.phone || null,
        contact_preference: d.contactPreference,
        sms_consent: d.smsConsent,
        marketing_consent: d.marketingConsent,
        members_count: members,
        settlement_option_id: settlementOptionId,
        payment_method: paymentMethod,
        activation_date: activationDate,
        term_end_date: termEndDate,
        add_ons: addOns ?? [],
        source: d.source?.toLowerCase() ?? "direct",
        contract_total_cents: contractTotalCents,
        deposit_cents: depositCents,
        remaining_cents: remainingCents,
        config_version: configVersion,
        payment_schedule: paymentSchedule ?? [],
      })
      .select("id")
      .single()
    if (!error && data) enrollmentId = data.id as string
  } catch (err) {
    console.error("[membership-checkout] DB write failed (continuing to Stripe):", err instanceof Error ? err.message : String(err))
  }

  const planLabel = `Kolabo Family Membership — ${members} member${members > 1 ? "s" : ""}`
  const settlementLabel =
    settlementOptionId === "full" ? "Pay in full" :
    settlementOptionId === "3m" ? "3-month plan" :
    settlementOptionId === "6m" ? "6-month plan" :
    settlementOptionId === "9m" ? "9-month plan" : "12-month plan"

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: d.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: depositCents,
            product_data: {
              name: `${planLabel} — Deposit (${settlementLabel})`,
              description: `Non-refundable deposit. Membership valid Jan 1 – Dec 31, 2027. ${remainingCents > 0 ? `Balance: $${(remainingCents / 100).toFixed(2)} due in installments.` : "Paid in full."}`,
            },
          },
        },
      ],
      metadata: {
        source: "membership",
        enrollment_id: enrollmentId ?? "",
        customer_name: d.fullName.slice(0, 500),
        customer_email: d.email,
        members: String(members),
        settlement_option_id: settlementOptionId,
        contract_total_cents: String(contractTotalCents),
        deposit_cents: String(depositCents),
        remaining_cents: String(remainingCents),
        activation_date: activationDate,
        term_end_date: termEndDate,
        config_version: configVersion,
        payment_method: paymentMethod,
      },
      success_url: `${SITE_URL}/family-membership/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}/family-membership?cancelled=1`,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // 30-minute window
    })

    // Update the pending enrollment with the Stripe session ID
    if (supabase && enrollmentId && session.id) {
      supabase
        .from("membership_enrollments")
        .update({ stripe_session_id: session.id, updated_at: new Date().toISOString() })
        .eq("id", enrollmentId)
        .then(({ error }) => {
          if (error) console.error("[membership-checkout] session_id update failed:", error.message)
        })
    }

    return NextResponse.json({ url: session.url })
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unable to create checkout session"
    console.error("[membership-checkout] Stripe error:", msg)
    return NextResponse.json({ error: "Payment system unavailable. Please try again or contact us." }, { status: 503 })
  }
}
