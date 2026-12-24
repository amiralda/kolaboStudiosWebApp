import { NextResponse } from "next/server"
import { getActiveServices } from "@/lib/dynamic-pricing"

export const dynamic = "force-dynamic"

/** Public endpoint — returns all active services for the booking form. */
export async function GET() {
  const services = await getActiveServices()
  return NextResponse.json({ services })
}
