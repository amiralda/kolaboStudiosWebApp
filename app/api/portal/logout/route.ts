import { NextRequest, NextResponse } from "next/server"
import { deleteSession, PORTAL_SESSION_COOKIE } from "@/lib/portal/auth"

export async function POST(req: NextRequest) {
  const raw = req.cookies.get(PORTAL_SESSION_COOKIE)?.value
  if (raw) await deleteSession(raw)

  const res = NextResponse.json({ success: true })
  res.cookies.delete(PORTAL_SESSION_COOKIE)
  return res
}
