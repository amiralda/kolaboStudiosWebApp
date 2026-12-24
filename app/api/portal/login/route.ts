import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { verifyPassword, createSession, PORTAL_SESSION_COOKIE, SESSION_TTL_DAYS } from "@/lib/portal/auth"
import { signSessionToken, getSessionSecret, SESSION_COOKIE as ADMIN_SESSION_COOKIE, SESSION_TTL_SECONDS } from "@/lib/auth/session"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    if (!(await checkRateLimit(`portal-login:${ip}`, 10, 15 * 60))) {
      return NextResponse.json({ error: 'Too many login attempts. Please wait 15 minutes.' }, {
        status: 429,
        headers: { 'Retry-After': '900' },
      })
    }

    const { email, password } = schema.parse(await req.json())
    const normalEmail = email.toLowerCase().trim()
    const supabase = createSupabaseServerClient()

    // 1. Check portal users table (customers, photographers, retouchers)
    const { data: portalUser } = await supabase
      .from("users")
      .select("id, email, role, status, password_hash, first_name, last_name")
      .eq("email", normalEmail)
      .single()

    if (portalUser) {
      if (!portalUser.password_hash) {
        return NextResponse.json({ error: "No password set. Check your invite email to set up your account." }, { status: 401 })
      }
      if (!verifyPassword(password, portalUser.password_hash)) {
        return NextResponse.json({ error: "Incorrect password." }, { status: 401 })
      }
      if (portalUser.status === "suspended") {
        return NextResponse.json({ error: "Your account has been suspended. Contact hello@kolabostudios.com." }, { status: 403 })
      }
      if (portalUser.status === "pending") {
        return NextResponse.json({
          error: "Your account is pending approval. You'll receive an email once approved.",
          status: "pending"
        }, { status: 403 })
      }

      // Create session
      const token = await createSession(portalUser.id)
      await supabase.from("users").update({ last_login_at: new Date().toISOString() }).eq("id", portalUser.id)

      const response = NextResponse.json({
        success: true,
        role: portalUser.role,
        status: portalUser.status,
        firstName: portalUser.first_name,
        redirectTo: "/portal/dashboard",
      })
      response.cookies.set(PORTAL_SESSION_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * SESSION_TTL_DAYS,
        path: "/",
      })
      return response
    }

    // 2. Check admin_users table (admin, owner, editor, super_admin)
    const { data: adminUser } = await supabase
      .from("admin_users")
      .select("id, email, role, password_hash")
      .eq("email", normalEmail)
      .single()

    if (adminUser) {
      if (!adminUser.password_hash) {
        return NextResponse.json({ error: "No password set. Check your setup email or contact support." }, { status: 401 })
      }
      if (!verifyPassword(password, adminUser.password_hash)) {
        return NextResponse.json({ error: "Incorrect password." }, { status: 401 })
      }

      // Create portal session for admin too (so one cookie system works for all)
      const token = await createSession(adminUser.id)
      await supabase.from("admin_users").update({ last_login_at: new Date().toISOString() }).eq("id", adminUser.id)

      // Set admin session cookie using the same signSessionToken used by the middleware
      const secret = getSessionSecret()
      const adminToken = secret
        ? await signSessionToken({ id: adminUser.id, email: adminUser.email }, secret)
        : null

      const response = NextResponse.json({
        success: true,
        role: adminUser.role,
        redirectTo: "/admin",
      })
      response.cookies.set(PORTAL_SESSION_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * SESSION_TTL_DAYS,
        path: "/",
      })
      if (adminToken) {
        response.cookies.set(ADMIN_SESSION_COOKIE, adminToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: SESSION_TTL_SECONDS,
          path: "/",
        })
      }
      return response
    }

    return NextResponse.json({ error: "No account found with this email address." }, { status: 401 })
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0]?.message }, { status: 400 })
    console.error("login error:", err)
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}
