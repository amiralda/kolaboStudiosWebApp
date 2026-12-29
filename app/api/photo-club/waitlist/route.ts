import { type NextRequest, NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { isPhotoClubVisible, photoClubDataEnvironment } from "@/lib/photo-club/flags"
import { PhotoClubWaitlistBody } from "@/lib/photo-club/schema"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * POST /api/photo-club/waitlist — Kolabo Photo Club waitlist (Dany, 2026-12-28).
 * Waitlist only: no payment, no enrollment. One row per email per
 * environment; a repeat sign-up updates the same row. If the database is not
 * configured the sign-up is refused (503) rather than silently lost.
 * No webhooks are involved in this flow.
 */
export async function POST(req: NextRequest) {
  if (!isPhotoClubVisible()) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // Rate limit: 5 per minute and 20 per hour per IP.
  const ip = getClientIp(req)
  const minuteOk = await checkRateLimit(`photo-club-waitlist:m:${ip}`, 5, 60)
  const hourOk = minuteOk && (await checkRateLimit(`photo-club-waitlist:h:${ip}`, 20, 60 * 60))
  if (!minuteOk || !hourOk) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": "60" } },
    )
  }

  let parsed
  try {
    parsed = PhotoClubWaitlistBody.safeParse(await req.json())
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 })
  }
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 })
  }
  const d = parsed.data
  if (d.company) return NextResponse.json({ ok: true }) // bot: pretend success, store nothing

  let supabase
  try {
    supabase = createSupabaseServerClient()
  } catch {
    console.error("[photo-club-waitlist] database not configured")
    return NextResponse.json(
      { error: "The waitlist is temporarily unavailable. Please call or email us." },
      { status: 503 },
    )
  }

  const now = new Date().toISOString()
  const { error } = await supabase.from("photo_club_waitlist").upsert(
    {
      environment: photoClubDataEnvironment(),
      full_name: d.fullName,
      email: d.email,
      phone: d.phone,
      preferred_day: d.preferredDay,
      referred_by: d.referredBy ? d.referredBy : null,
      source: d.source?.toLowerCase() ?? "direct",
      contact_consent: true,
      contact_consent_at: now,
      updated_at: now,
    },
    { onConflict: "environment,email" },
  )
  if (error) {
    // Never log the person's details; the error code is enough to debug.
    console.error("[photo-club-waitlist] insert failed", error.code)
    return NextResponse.json(
      { error: "We couldn't save your spot. Please try again or contact us." },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true })
}
