import { NextRequest, NextResponse } from "next/server"
import { checkAdminAccess } from "@/lib/auth/admin-access"
import { createSupabaseServerClient } from "@/lib/database/supabase"

export async function GET(req: NextRequest) {
  const access = await checkAdminAccess(req)
  if (!access.ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from("invitations")
    .select("id, email, role, expires_at, used_at, invited_by, created_at")
    .order("created_at", { ascending: false })
    .limit(50)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}
