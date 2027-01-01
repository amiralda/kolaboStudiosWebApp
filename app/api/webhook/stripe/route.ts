// app/api/webhook/stripe/route.ts
import Stripe from "stripe"
import {
  sendBookingConfirmationEmail,
  sendBookingAdminNotificationEmail,
} from "@/lib/email/resend-client"
import { createSupabaseServerClient } from "@/lib/database/supabase"

/**
 * Force Node runtime (not Edge) and avoid any static optimization.
 * Using raw body via req.text() is required for Stripe signature verification.
 */
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/** Select the correct webhook signing secret for test/live */
function getSigningSecret(): string {
  const mode = (process.env.NEXT_PUBLIC_STRIPE_MODE || "live").toLowerCase()
  const secret =
    mode === "test"
      ? process.env.STRIPE_WEBHOOK_SECRET_TEST
      : process.env.STRIPE_WEBHOOK_SECRET

  if (!secret) {
    throw new Error(
      `Missing Stripe signing secret for mode="${mode}". ` +
        `Set ${mode === "test" ? "STRIPE_WEBHOOK_SECRET_TEST" : "STRIPE_WEBHOOK_SECRET"} in env.`
    )
  }
  return secret
}

function log(label: string, data?: unknown) {
  try {
    console.log(`[stripe:webhook] ${label}`, data ?? "")
  } catch { /* suppress errors inside the log helper itself */ }
}

async function handleMembershipCheckoutCompleted(session: Stripe.Checkout.Session) {
  const meta = session.metadata ?? {}
  const customerEmail =
    session.customer_details?.email ?? meta.customer_email ?? null
  const customerName = meta.customer_name || session.customer_details?.name || "Valued Customer"
  const members = parseInt(meta.members || "0", 10)
  const settlementOptionId = meta.settlement_option_id || ""
  const contractTotalCents = parseInt(meta.contract_total_cents || "0", 10)
  const depositCents = parseInt(meta.deposit_cents || "0", 10)
  const remainingCents = parseInt(meta.remaining_cents || "0", 10)
  const activationDate = meta.activation_date || "2027-01-01"
  const enrollmentId = meta.enrollment_id || null
  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : null

  log("Membership deposit completed", {
    sessionId: session.id,
    enrollmentId,
    customerEmail,
    members,
    contractTotalCents,
    depositCents,
  })

  // Update enrollment status in DB
  try {
    const supabase = createSupabaseServerClient()
    const { error } = await supabase
      .from("membership_enrollments")
      .update({
        status: "deposit_paid",
        stripe_session_id: session.id,
        stripe_payment_intent_id: paymentIntentId,
        updated_at: new Date().toISOString(),
      })
      .eq(enrollmentId ? "id" : "stripe_session_id", enrollmentId ?? session.id)
    if (error) log("Membership enrollment update error", error.message)
    else log("Membership enrollment marked deposit_paid", { enrollmentId })
  } catch (err) {
    log("Membership enrollment DB update failed", err instanceof Error ? err.message : String(err))
  }

  if (!customerEmail) {
    log("No customer email for membership — skipping emails", { sessionId: session.id })
    return
  }

  // Settlement label for emails
  const settlementLabels: Record<string, string> = {
    full: "Paid in full",
    "3m": "3 monthly payments",
    "6m": "6 monthly payments",
    "9m": "9 monthly payments",
    "12m": "12 monthly payments",
  }
  const settlementLabel = settlementLabels[settlementOptionId] ?? settlementOptionId

  // Customer confirmation email
  const customerHtml = `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#222">
      <h1 style="color:#1a1a2e">Welcome to the Kolabo Family, ${customerName.split(" ")[0]}!</h1>
      <p>Your deposit has been received. Your Kolabo Family Membership is now confirmed for 2027.</p>
      <table style="width:100%;border-collapse:collapse;margin:20px 0">
        <tr><td style="padding:8px;border-bottom:1px solid #eee;color:#555">Members</td><td style="padding:8px;border-bottom:1px solid #eee;font-weight:600">${members}</td></tr>
        <tr><td style="padding:8px;border-bottom:1px solid #eee;color:#555">Payment plan</td><td style="padding:8px;border-bottom:1px solid #eee;font-weight:600">${settlementLabel}</td></tr>
        <tr><td style="padding:8px;border-bottom:1px solid #eee;color:#555">Total contract</td><td style="padding:8px;border-bottom:1px solid #eee;font-weight:600">$${(contractTotalCents / 100).toFixed(2)}</td></tr>
        <tr><td style="padding:8px;border-bottom:1px solid #eee;color:#555">Deposit paid (non-refundable)</td><td style="padding:8px;border-bottom:1px solid #eee;font-weight:600">$${(depositCents / 100).toFixed(2)}</td></tr>
        ${remainingCents > 0 ? `<tr><td style="padding:8px;color:#555">Remaining balance</td><td style="padding:8px;font-weight:600">$${(remainingCents / 100).toFixed(2)}</td></tr>` : ""}
        <tr><td style="padding:8px;color:#555">Membership valid</td><td style="padding:8px;font-weight:600">${activationDate} – Dec 31, 2027</td></tr>
      </table>
      <p>We will be in touch within 24 hours to walk you through your sessions and set up your member account.</p>
      <p>Questions? Reply to this email or text us at <a href="sms:+18565955203">(856) 595-5203</a>.</p>
      <p style="color:#555;font-size:12px">Kolabo Studios · Glassboro, NJ · <a href="https://kolabostudios.com">kolabostudios.com</a></p>
    </div>
  `

  // Admin notification
  const adminHtml = `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
      <h2>🎉 New Membership Enrollment — Deposit Paid</h2>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="padding:6px;color:#555">Customer</td><td style="padding:6px;font-weight:600">${customerName}</td></tr>
        <tr><td style="padding:6px;color:#555">Email</td><td style="padding:6px">${customerEmail}</td></tr>
        <tr><td style="padding:6px;color:#555">Members</td><td style="padding:6px">${members}</td></tr>
        <tr><td style="padding:6px;color:#555">Payment plan</td><td style="padding:6px">${settlementLabel}</td></tr>
        <tr><td style="padding:6px;color:#555">Contract total</td><td style="padding:6px">$${(contractTotalCents / 100).toFixed(2)}</td></tr>
        <tr><td style="padding:6px;color:#555">Deposit paid</td><td style="padding:6px;color:#16a34a;font-weight:600">$${(depositCents / 100).toFixed(2)}</td></tr>
        ${remainingCents > 0 ? `<tr><td style="padding:6px;color:#555">Balance due</td><td style="padding:6px">$${(remainingCents / 100).toFixed(2)}</td></tr>` : ""}
        <tr><td style="padding:6px;color:#555">Activation date</td><td style="padding:6px">${activationDate}</td></tr>
        <tr><td style="padding:6px;color:#555">Stripe session</td><td style="padding:6px;font-size:11px">${session.id}</td></tr>
        ${enrollmentId ? `<tr><td style="padding:6px;color:#555">Enrollment ID</td><td style="padding:6px;font-size:11px">${enrollmentId}</td></tr>` : ""}
      </table>
      <p><strong>Action required:</strong> Contact ${customerName.split(" ")[0]} within 24 hours to set up their member account and go over sessions.</p>
    </div>
  `

  const { Resend } = await import("resend")
  const resend = new Resend(process.env.RESEND_API_KEY)

  const [custResult, adminResult] = await Promise.allSettled([
    resend.emails.send({
      from: "Kolabo Studios <hello@kolabostudios.com>",
      to: customerEmail,
      subject: `Welcome to Kolabo Family Membership — Your Deposit is Confirmed!`,
      html: customerHtml,
    }),
    resend.emails.send({
      from: "Kolabo Studios <hello@kolabostudios.com>",
      to: "hello@kolabostudios.com",
      subject: `🎉 New Membership: ${customerName} (${members} members, $${(contractTotalCents / 100).toFixed(2)})`,
      html: adminHtml,
    }),
  ])

  if (custResult.status === "rejected") log("Membership customer email failed", custResult.reason)
  if (adminResult.status === "rejected") log("Membership admin email failed", adminResult.reason)
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const meta = session.metadata ?? {}

  // Route membership enrollments to their dedicated handler
  if (meta.source === "membership") {
    return handleMembershipCheckoutCompleted(session)
  }

  let customerEmail =
    session.customer_details?.email ?? meta.customer_email ?? null

  const depositCents = session.amount_total ?? 0
  const depositUsd = depositCents / 100
  const fullUsd = parseFloat(meta.full_price_usd ?? "0") || depositUsd

  const bookingData = {
    customerEmail: customerEmail ?? "",
    customerName: meta.customer_name || session.customer_details?.name || "Valued Customer",
    service: meta.service
      ? meta.service.charAt(0).toUpperCase() + meta.service.slice(1)
      : "Photography",
    dateIso: meta.date_iso || undefined,
    location: meta.location || undefined,
    depositAmountUsd: depositUsd,
    fullAmountUsd: fullUsd,
    sessionId: session.id,
  }

  // Booking-request flow: a deposit paid through a Payment Link carries
  // the booking ref in its metadata. Look the request up so the
  // confirmation email uses the real service label, date, location and
  // name — and so the date becomes blocked (no double-booking).
  // Best-effort only: any failure here must never break the emails below.
  const bookingRef = (meta.booking_ref || "").slice(0, 50)
  if (bookingRef) {
    try {
      const supabase = createSupabaseServerClient()
      const { data: booking, error } = await supabase
        .from("booking_requests")
        .select("*")
        .eq("booking_ref", bookingRef)
        .single()
      if (!error && booking) {
        bookingData.customerName = (booking.name as string) || bookingData.customerName
        bookingData.service = (booking.service_label as string) || bookingData.service
        bookingData.dateIso = (booking.date_iso as string) || bookingData.dateIso
        bookingData.location = (booking.location as string) || bookingData.location
        if (!customerEmail && booking.email) {
          customerEmail = booking.email as string
          bookingData.customerEmail = customerEmail
        }
      }
    } catch (err) {
      log("Booking lookup failed (continuing with session metadata)", err instanceof Error ? err.message : String(err))
    }
  }

  log("Checkout completed", {
    sessionId: session.id,
    payment_status: session.payment_status,
    amount_total: session.amount_total,
    customer_email: customerEmail,
    service: meta.service,
    date_iso: meta.date_iso,
  })

  if (!customerEmail) {
    log("No customer email — skipping confirmation email", { sessionId: session.id })
    return
  }

  // Send customer confirmation and admin notification in parallel
  const [confirmResult, adminResult] = await Promise.allSettled([
    sendBookingConfirmationEmail(bookingData),
    sendBookingAdminNotificationEmail(bookingData),
  ])

  if (confirmResult.status === "rejected") {
    log("Customer confirmation email failed", confirmResult.reason)
  } else if (!confirmResult.value.success) {
    log("Customer confirmation email error", confirmResult.value.error)
  }

  if (adminResult.status === "rejected") {
    log("Admin notification email failed", adminResult.reason)
  } else if (!adminResult.value.success) {
    log("Admin notification email error", adminResult.value.error)
  }

  // Deposit paid for a booking request: mark it confirmed so its date
  // becomes unavailable (no double-booking). Best-effort only.
  if (bookingRef) {
    try {
      const supabase = createSupabaseServerClient()
      const { error } = await supabase
        .from("booking_requests")
        .update({ status: "deposit_paid" })
        .eq("booking_ref", bookingRef)
      if (error) {
        log("Booking deposit_paid update error", error.message)
      } else {
        log("Booking marked deposit_paid", { bookingRef })
      }
    } catch (err) {
      log("Booking deposit_paid update failed", err instanceof Error ? err.message : String(err))
    }
  }
}

async function handlePaymentFailed(pi: Stripe.PaymentIntent) {
  log("PaymentIntent FAILED", {
    id: pi.id,
    error: pi.last_payment_error?.message,
    customer_email: pi.receipt_email,
    metadata: pi.metadata,
  })
  // Stripe's hosted payment page already informs the customer of failure.
  // No additional email needed here — they can retry via the same session URL.
}

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature") || ""
  const rawBody = await req.text()

  let event: Stripe.Event

  try {
    event = Stripe.webhooks.constructEvent(rawBody, sig, getSigningSecret())
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    log("Signature verification FAILED", msg)
    return new Response("Invalid signature", { status: 400 })
  }

  log("Event received", { id: event.id, type: event.type })

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session
        await handleCheckoutCompleted(session)
        break
      }

      case "payment_intent.succeeded": {
        // Covered by checkout.session.completed for our deposit flow — just log.
        const pi = event.data.object as Stripe.PaymentIntent
        log("PaymentIntent succeeded", { id: pi.id, amount: pi.amount })
        break
      }

      case "payment_intent.payment_failed": {
        const pi = event.data.object as Stripe.PaymentIntent
        await handlePaymentFailed(pi)
        break
      }

      default:
        log("Unhandled event", event.type)
    }

    return new Response("ok", { status: 200 })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    log("Handler error", { eventId: event.id, error: msg })
    // Return 500 so Stripe retries transient failures (e.g., email service down)
    return new Response("Webhook handler error", { status: 500 })
  }
}

export async function GET() {
  return new Response("stripe webhook ok", { status: 200 })
}
