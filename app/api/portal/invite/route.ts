import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { makeToken, hashToken } from "@/lib/portal/auth"
import { checkAdminAccess } from "@/lib/auth/admin-access"

const schema = z.object({
  email: z.string().email(),
  role: z.enum(["customer", "photographer", "retoucher"]),
})

export async function POST(req: NextRequest) {
  // Admin only
  const adminAccess = await checkAdminAccess(req)
  if (!adminAccess.ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const adminEmail = adminAccess.via === "session" ? adminAccess.email : "admin"

  try {
    const body = await req.json()
    const { email, role } = schema.parse(body)
    const supabase = createSupabaseServerClient()

    const normalizedEmail = email.toLowerCase().trim()

    // Check if already registered
    const { data: existing } = await supabase.from("users").select("id").eq("email", normalizedEmail).single()
    if (existing) {
      return NextResponse.json({ error: "This email is already registered." }, { status: 409 })
    }

    const token = makeToken()
    const tokenHash = hashToken(token)
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString() // 72h

    await supabase.from("invitations").insert({
      email: normalizedEmail,
      role,
      token_hash: tokenHash,
      expires_at: expiresAt,
      invited_by: adminEmail,
    })

    const inviteUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://kolabostudios.com"}/portal/setup?token=${token}&email=${encodeURIComponent(normalizedEmail)}&role=${role}`

    // Send invite email via Resend if configured
    if (process.env.RESEND_API_KEY) {
      const { Resend } = await import("resend")
      const resend = new Resend(process.env.RESEND_API_KEY)
      await resend.emails.send({
        from: "Kolabo Studios <noreply@kolabostudios.com>",
        to: [normalizedEmail],
        subject: "You're invited to Kolabo Studios",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
            <h2 style="color:#00C6AE">You have been invited to Kolabo Studios</h2>
            <p>Dany has invited you to create a ${role} account on the Kolabo Studios portal.</p>
            <p>Click the button below to set your password and access your account:</p>
            <a href="${inviteUrl}" style="display:inline-block;background:#00C6AE;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;margin:16px 0">
              Create My Account
            </a>
            <p style="color:#666;font-size:13px">This link expires in 72 hours. If you did not expect this invitation, ignore this email.</p>
          </div>
        `,
      })
    }

    return NextResponse.json({ success: true, inviteUrl, expiresAt })
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: "Invalid input." }, { status: 400 })
    console.error("invite error:", err)
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}
