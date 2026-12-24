import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { getUserByEmail, verifyPassword, createSession, PORTAL_SESSION_COOKIE, SESSION_TTL_DAYS } from "@/lib/portal/auth"
import { createSupabaseServerClient } from "@/lib/database/supabase"

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email, password } = schema.parse(body)

    const user = await getUserByEmail(email)
    if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 })
    }

    if (user.status === "suspended") {
      return NextResponse.json({ error: "Your account has been suspended. Contact us at hello@kolabostudios.com." }, { status: 403 })
    }

    // Update last_login_at
    const supabase = createSupabaseServerClient()
    await supabase.from("users").update({ last_login_at: new Date().toISOString() }).eq("id", user.id)

    const sessionToken = await createSession(user.id)
    const maxAge = SESSION_TTL_DAYS * 86400

    const response = NextResponse.json({
      success: true,
      role: user.role,
      status: user.status,
      firstName: user.first_name,
    })

    response.cookies.set(PORTAL_SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge,
      path: "/",
    })

    return response
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input." }, { status: 400 })
    }
    console.error("portal login error:", err)
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}
