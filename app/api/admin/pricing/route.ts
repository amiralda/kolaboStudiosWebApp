import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { checkAdminAccess } from "@/lib/auth/admin-access"
import { getDynamicServices } from "@/lib/dynamic-pricing"

export const dynamic = "force-dynamic"

// GET — return all services (for the pricing manager UI)
export async function GET(req: NextRequest) {
  const access = await checkAdminAccess(req)
  if (!access.ok) return NextResponse.json({ error: "Unauthorized" }, { status: access.status })

  const services = await getDynamicServices()
  return NextResponse.json({ services })
}

const patchSchema = z.object({
  key: z.string().min(1),
  price_usd: z.number().int().min(0).max(99999),
  hours: z.number().min(0.5).max(24),
  label: z.string().min(1).max(200),
  name: z.string().min(1).max(100),
  category: z.string().min(1).max(100),
  description: z.string().max(500).nullable().optional(),
  is_active: z.boolean(),
})

// PATCH — update one service
export async function PATCH(req: NextRequest) {
  const access = await checkAdminAccess(req)
  if (!access.ok) return NextResponse.json({ error: "Unauthorized" }, { status: access.status })

  try {
    const body = patchSchema.parse(await req.json())
    const supabase = createSupabaseServerClient()

    const { error } = await supabase
      .from("service_prices")
      .upsert({
        service_key: body.key,
        price_usd: body.price_usd,
        hours: body.hours,
        label: body.label,
        name: body.name,
        category: body.category,
        description: body.description ?? null,
        is_active: body.is_active,
        updated_at: new Date().toISOString(),
        updated_by: access.email ?? "admin",
      }, { onConflict: "service_key" })

    if (error) {
      console.error("pricing PATCH error:", error)
      return NextResponse.json({ error: "Failed to save." }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0]?.message }, { status: 400 })
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}

// POST — add a brand-new service
export async function POST(req: NextRequest) {
  const access = await checkAdminAccess(req)
  if (!access.ok) return NextResponse.json({ error: "Unauthorized" }, { status: access.status })

  try {
    const body = patchSchema.parse(await req.json())
    const supabase = createSupabaseServerClient()

    const { error } = await supabase.from("service_prices").insert({
      service_key: body.key,
      price_usd: body.price_usd,
      hours: body.hours,
      label: body.label,
      name: body.name,
      category: body.category,
      description: body.description ?? null,
      is_active: body.is_active,
      updated_at: new Date().toISOString(),
      updated_by: access.email ?? "admin",
    })

    if (error) {
      if (error.code === "23505") return NextResponse.json({ error: "A service with this key already exists." }, { status: 409 })
      return NextResponse.json({ error: "Failed to create." }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0]?.message }, { status: 400 })
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}
