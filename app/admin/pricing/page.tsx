import { getDynamicServices } from "@/lib/dynamic-pricing"
import PricingManagerClient from "./PricingManagerClient"

export const dynamic = "force-dynamic"

export const metadata = { title: "Pricing Manager — Kolabo Studios Admin" }

export default async function PricingManagerPage() {
  const services = await getDynamicServices()
  return <PricingManagerClient initialServices={services} />
}
