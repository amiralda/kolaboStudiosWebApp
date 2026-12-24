import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import { getSessionFromHeaders } from "@/lib/auth/session"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import InvitationsClient from "./InvitationsClient"

export const dynamic = "force-dynamic"

export default async function InvitationsPage() {
  const cookieStore = await cookies()
  const header = new Headers()
  const sessionCookie = cookieStore.get("kolabo_admin_session")
  if (sessionCookie) header.set("cookie", `kolabo_admin_session=${sessionCookie.value}`)
  const session = await getSessionFromHeaders(header)
  if (!session) redirect("/admin/login")

  const supabase = createSupabaseServerClient()
  const { data: invitations } = await supabase
    .from("invitations")
    .select("id, email, role, expires_at, used_at, invited_by, created_at")
    .order("created_at", { ascending: false })
    .limit(50)

  return <InvitationsClient invitations={invitations ?? []} />
}
