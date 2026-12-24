import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { hashPassword, hashToken, makeToken } from "@/lib/portal/auth"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"

const schema = z.object({
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8).max(128),
  role: z.enum(["customer", "photographer", "retoucher"]),
  portfolioUrl: z.string().url().optional().or(z.literal("")),
  applicationNote: z.string().max(1000).optional(),
  inviteToken: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    if (!(await checkRateLimit(`portal-signup:${ip}`, 5, 60))) {
      return NextResponse.json({ error: 'Too many sign-up attempts. Please wait a minute.' }, {
        status: 429,
        headers: { 'Retry-After': '60' },
      })
    }

    const body = await req.json()
    const data = schema.parse(body)
    const supabase = createSupabaseServerClient()

    const email = data.email.toLowerCase().trim()

    // Check if email already registered
    const { data: existing } = await supabase.from("users").select("id").eq("email", email).single()
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 })
    }

    // Check invite token if provided
    let inviteRole: string | null = null
    if (data.inviteToken) {
      const tokenHash = hashToken(data.inviteToken)
      const { data: invite } = await supabase
        .from("invitations")
        .select("*")
        .eq("token_hash", tokenHash)
        .is("used_at", null)
        .gt("expires_at", new Date().toISOString())
        .single()
      if (!invite) {
        return NextResponse.json({ error: "Invalid or expired invite link." }, { status: 400 })
      }
      if (invite.email !== email) {
        return NextResponse.json({ error: "This invite is for a different email address." }, { status: 400 })
      }
      inviteRole = invite.role
      // Mark invite used
      await supabase.from("invitations").update({ used_at: new Date().toISOString() }).eq("id", invite.id)
    }

    const finalRole = inviteRole || data.role
    // Invited users are pre-approved; self-registered are pending
    const status = data.inviteToken ? "approved" : "pending"

    const { data: newUser, error } = await supabase
      .from("users")
      .insert({
        email,
        first_name: data.firstName,
        last_name: data.lastName,
        phone: data.phone || null,
        password_hash: hashPassword(data.password),
        role: finalRole,
        status,
        portfolio_url: data.portfolioUrl || null,
        application_note: data.applicationNote || null,
      })
      .select("id, email, role, status")
      .single()

    if (error || !newUser) {
      console.error("signup insert error:", error)
      return NextResponse.json({ error: "Could not create account." }, { status: 500 })
    }

    return NextResponse.json({ success: true, status, role: finalRole })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0]?.message ?? "Invalid input." }, { status: 400 })
    }
    console.error("signup error:", err)
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}
