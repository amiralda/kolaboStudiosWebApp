import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { randomBytes, createHash } from "node:crypto"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { Resend } from "resend"

const schema = z.object({ email: z.string().email() })

function hashToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex")
}

export async function POST(req: NextRequest) {
  try {
    const { email } = schema.parse(await req.json())
    const normalEmail = email.toLowerCase().trim()
    const supabase = createSupabaseServerClient()

    // Check if email exists in either table (don't reveal which)
    const [{ data: portalUser }, { data: adminUser }] = await Promise.all([
      supabase.from("users").select("id, first_name").eq("email", normalEmail).single(),
      supabase.from("admin_users").select("id").eq("email", normalEmail).single(),
    ])

    // Always return success to prevent email enumeration
    if (!portalUser && !adminUser) {
      return NextResponse.json({ success: true })
    }

    // Generate token
    const token = randomBytes(32).toString("hex")
    const tokenHash = hashToken(token)
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    // Delete any existing tokens for this email
    await supabase.from("password_reset_tokens").delete().eq("email", normalEmail)

    // Store new token
    await supabase.from("password_reset_tokens").insert({
      email: normalEmail,
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
    })

    // Send email
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://kolabostudios.com"
    const resetUrl = `${baseUrl}/reset-password?token=${token}&email=${encodeURIComponent(normalEmail)}`
    const firstName = portalUser?.first_name || "there"

    const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null
    if (resend) {
      await resend.emails.send({
        from: "Kolabo Studios <hello@kolabostudios.com>",
        to: normalEmail,
        subject: "Reset your Kolabo Studios password",
        html: `
          <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#fff">
            <img src="${baseUrl}/logo.png" alt="Kolabo Studios" style="height:40px;margin-bottom:24px"/>
            <h2 style="font-size:22px;color:#111;margin:0 0 12px">Reset your password</h2>
            <p style="color:#555;line-height:1.6">Hi ${firstName},</p>
            <p style="color:#555;line-height:1.6">We received a request to reset your password. Click the button below — this link expires in <strong>1 hour</strong>.</p>
            <div style="text-align:center;margin:32px 0">
              <a href="${resetUrl}" style="background:#0d9488;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;display:inline-block">
                Reset my password
              </a>
            </div>
            <p style="color:#888;font-size:13px">If you didn't request this, ignore this email — your password won't change.</p>
            <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
            <p style="color:#aaa;font-size:12px;text-align:center">Kolabo Studios · Glassboro, NJ · <a href="${baseUrl}" style="color:#aaa">kolabostudios.com</a></p>
          </div>
        `,
      })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: "Invalid email." }, { status: 400 })
    console.error("forgot-password error:", err instanceof Error ? err.message : String(err))
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}
