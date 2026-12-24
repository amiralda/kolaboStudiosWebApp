import { redirect } from "next/navigation"
import { getSessionFromCookie, getUserById } from "@/lib/portal/auth"
import CustomerDashboard from "@/components/portal/CustomerDashboard"
import PhotographerDashboard from "@/components/portal/PhotographerDashboard"
import RetoucherDashboard from "@/components/portal/RetoucherDashboard"

export const dynamic = "force-dynamic"

export default async function PortalDashboardPage() {
  const session = await getSessionFromCookie()
  if (!session) redirect("/portal/login")

  if (session.status === "pending") redirect("/portal/signup/pending")
  if (session.status === "suspended") redirect("/portal/suspended")

  const user = await getUserById(session.userId)
  if (!user) redirect("/portal/login")

  if (session.role === "customer") return <CustomerDashboard user={user} />
  if (session.role === "photographer") return <PhotographerDashboard user={user} />
  if (session.role === "retoucher") return <RetoucherDashboard user={user} />

  redirect("/portal/login")
}
