/**
 * Dynamic pricing — server-only.
 * Reads from the service_prices DB table (admin-editable).
 * Falls back to the static SERVICES object if the DB is unavailable.
 */
import { unstable_noStore as noStore } from "next/cache"
import { SERVICES, type ServiceKey } from "@/lib/booking-services"
import { createSupabaseServerClient } from "@/lib/database/supabase"

export interface DynamicService {
  key: string
  label: string
  name: string
  hours: number
  priceUsd: number
  category: string
  description: string | null
  isActive: boolean
  updatedAt: string | null
  updatedBy: string | null
}

/** Fetch all services from DB; falls back to static on error. */
export async function getDynamicServices(): Promise<DynamicService[]> {
  // Never serve prices from Next's data cache: an admin price change must show
  // on /pricing and /booking right away (it was stuck on a Dec 24 snapshot).
  noStore()
  try {
    const supabase = createSupabaseServerClient()
    const { data, error } = await supabase
      .from("service_prices")
      .select("*")
      .order("category")
      .order("price_usd")

    if (error || !data || data.length === 0) {
      return staticFallback()
    }

    return data.map((row) => ({
      key: row.service_key,
      label: row.label,
      name: row.name,
      hours: Number(row.hours),
      priceUsd: row.price_usd,
      category: row.category,
      description: row.description ?? null,
      isActive: row.is_active,
      updatedAt: row.updated_at ?? null,
      updatedBy: row.updated_by ?? null,
    }))
  } catch {
    return staticFallback()
  }
}

/** Active services only — used by booking form + pricing page. */
export async function getActiveServices(): Promise<DynamicService[]> {
  const all = await getDynamicServices()
  return all.filter((s) => s.isActive)
}

/** Single service by key. */
export async function getDynamicService(key: string): Promise<DynamicService | null> {
  const all = await getDynamicServices()
  return all.find((s) => s.key === key) ?? null
}

function staticFallback(): DynamicService[] {
  return Object.entries(SERVICES).map(([key, s]) => ({
    key,
    label: s.label,
    name: s.name,
    hours: s.hours,
    priceUsd: s.priceUsd,
    category: s.category,
    description: null,
    isActive: true,
    updatedAt: null,
    updatedBy: null,
  }))
}
