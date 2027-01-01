import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createHash } from "node:crypto"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { hashPassword } from "@/lib/portal/auth"

const schema = z.object({
  email: z.string().email(),
  token: z.string().min(1),
  password: z.string().min(8).max(128),
})

function hashToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex")
}

export async function POST(req: NextRequest) {
  try {
    const { email, token, password } = schema.parse(await req.json())
    const normalEmail = email.toLowerCase().trim()
    const tokenHash = hashToken(token)
    const supabase = createSupabaseServerClient()

    // Verify token
    const { data: resetRecord } = await supabase
      .from("password_reset_tokens")
      .select("*")
      .eq("email", normalEmail)
      .eq("token_hash", tokenHash)
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .single()

    if (!resetRecord) {
      return NextResponse.json({ error: "This reset link is invalid or has expired. Please request a new one." }, { status: 400 })
    }

    const newHash = hashPassword(password)

    // Update password in both tables (whichever has this email)
    const [portalResult, adminResult] = await Promise.all([
      supabase.from("users").update({ password_hash: newHash }).eq("email", normalEmail),
      supabase.from("admin_users").update({ password_hash: newHash }).eq("email", normalEmail),
    ])

    if (portalResult.error && adminResult.error) {
      return NextResponse.json({ error: "Could not update password." }, { status: 500 })
    }

    // Mark token used
    await supabase.from("password_reset_tokens")
      .update({ used_at: new Date().toISOString() })
      .eq("id", resetRecord.id)

    return NextResponse.json({ success: true })
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.issues[0]?.message }, { status: 400 })
    console.error("reset-password error:", err instanceof Error ? err.message : String(err))
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}
