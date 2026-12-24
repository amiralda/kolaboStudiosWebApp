import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { hashPassword, hashToken, verifyPassword, createSession, PORTAL_SESSION_COOKIE, SESSION_TTL_DAYS } from "@/lib/portal/auth"

const schema = z.object({
  email: z.string().email(),
  token: z.string().min(1),
  password: z.string().min(8).max(128),
  confirmPassword: z.string(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email, token, password, confirmPassword } = schema.parse(body)

    if (password !== confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match." }, { status: 400 })
    }

    const supabase = createSupabaseServerClient()
    const tokenHash = hashToken(token)
    const normalizedEmail = email.toLowerCase().trim()

    // Check invitation
    const { data: invite } = await supabase
      .from("invitations")
      .select("*")
      .eq("token_hash", tokenHash)
      .eq("email", normalizedEmail)
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .single()

    if (!invite) {
      return NextResponse.json({ error: "Invalid or expired setup link." }, { status: 400 })
    }

    // Check if user already exists (re-invite scenario)
    const { data: existing } = await supabase.from("users").select("id, password_hash").eq("email", normalizedEmail).single()

    let userId: string

    if (existing) {
      // Update password
      await supabase.from("users").update({
        password_hash: hashPassword(password),
        status: "approved",
      }).eq("id", existing.id)
      userId = existing.id
    } else {
      // Create new user from invite
      const { data: newUser, error } = await supabase
        .from("users")
        .insert({
          email: normalizedEmail,
          role: invite.role,
          status: "approved",
          password_hash: hashPassword(password),
        })
        .select("id")
        .single()
      if (error || !newUser) {
        return NextResponse.json({ error: "Could not create account." }, { status: 500 })
      }
      userId = newUser.id
    }

    // Mark invite as used
    await supabase.from("invitations").update({ used_at: new Date().toISOString() }).eq("id", invite.id)

    // Create session
    const sessionToken = await createSession(userId)
    const response = NextResponse.json({ success: true, role: invite.role })
    response.cookies.set(PORTAL_SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_TTL_DAYS * 86400,
      path: "/",
    })
    return response
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0]?.message }, { status: 400 })
    console.error("portal setup error:", err)
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}
