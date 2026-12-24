import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import { getSessionFromHeaders } from "@/lib/auth/session"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import PendingUsersClient from "./PendingUsersClient"

export const dynamic = "force-dynamic"

export default async function PendingUsersPage() {
  const cookieStore = await cookies()
  const header = new Headers()
  const sessionCookie = cookieStore.get("kolabo_admin_session")
  if (sessionCookie) header.set("cookie", `kolabo_admin_session=${sessionCookie.value}`)
  const session = await getSessionFromHeaders(header)
  if (!session) redirect("/admin/login")

  const supabase = createSupabaseServerClient()
  const { data: users } = await supabase
    .from("users")
    .select("id, email, first_name, last_name, role, status, portfolio_url, application_note, created_at")
    .order("created_at", { ascending: false })

  return <PendingUsersClient users={users ?? []} />
}
