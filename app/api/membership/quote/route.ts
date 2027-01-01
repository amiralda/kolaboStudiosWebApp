import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { MEMBERSHIP_CONFIG } from "@/lib/membership/config"
import { buildQuote, QuoteError } from "@/lib/membership/quote"
import { signQuote } from "@/lib/membership/signing"
import { allowsEnrollmentDatePreview, isMembershipVisible } from "@/lib/membership/flags"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * POST /api/membership/quote — authoritative server-side quote.
 * Never trusts client amounts: the body carries only choices (household
 * size, payment option, payment method, add-on keys, optional deposit).
 * Prices come from the server config; the enrollment date is the server's
 * today (a preview date is accepted on staging only). No payment, no DB write.
 */
const Body = z.object({
  members: z.number().int().min(1).max(50),
  settlementOptionId: z.enum(["full", "3m", "6m", "9m", "12m"]),
  paymentMethod: z.enum(["invoice", "autopay"]).optional(),
  addOns: z
    .array(z.object({ key: z.string().max(80), quantity: z.number().int().min(1).max(20) }))
    .max(30)
    .optional(),
  depositCents: z.number().int().min(0).max(10_000_000).optional(),
  previewEnrollmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

export async function POST(req: NextRequest) {
  if (!isMembershipVisible()) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const ip = getClientIp(req)
  if (!(await checkRateLimit(`membership-quote:${ip}`, 30, 60))) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: { "Retry-After": "60" } })
  }

  let parsed
  try {
    parsed = Body.safeParse(await req.json())
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues.map((i) => i.message) }, { status: 400 })
  }

  try {
    const config = MEMBERSHIP_CONFIG
    const { previewEnrollmentDate, ...choices } = parsed.data
    const activationDate = previewEnrollmentDate && allowsEnrollmentDatePreview() ? previewEnrollmentDate : undefined
    const input = { ...choices, activationDate }
    const quote = buildQuote(input, config)
    const secret = process.env.MEMBERSHIP_QUOTE_SECRET
    const signed = secret && secret.length >= 32
      ? signQuote({ ...choices, activationDate: quote.activationDate }, quote, secret, config.quoteTtlHours)
      : null
    return NextResponse.json({
      quote,
      quoteToken: signed?.token ?? null,
      quoteId: signed?.payload.quoteId ?? null,
      expiresAt: signed?.payload.expiresAt ?? null,
      paymentsEnabled: config.approved === true,
    })
  } catch (err) {
    if (err instanceof QuoteError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 422 })
    }
    console.error("[membership-quote] error", err instanceof Error ? err.message : String(err))
    return NextResponse.json({ error: "Unable to build quote" }, { status: 500 })
  }
}
