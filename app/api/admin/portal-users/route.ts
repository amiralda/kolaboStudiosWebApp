import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { checkAdminAccess } from "@/lib/auth/admin-access"
import { createSupabaseServerClient } from "@/lib/database/supabase"

const patchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "approved", "suspended"]),
})

export async function PATCH(req: NextRequest) {
  const access = await checkAdminAccess(req)
  if (!access.ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    const body = await req.json()
    const { id, status } = patchSchema.parse(body)
    const supabase = createSupabaseServerClient()

    const updateData: Record<string, unknown> = { status }
    if (status === "approved") {
      updateData.approved_at = new Date().toISOString()
      updateData.approved_by = access.via === "session" ? access.email : "admin"
    }

    const { error } = await supabase.from("users").update(updateData).eq("id", id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ success: true })
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0]?.message }, { status: 400 })
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 })
  }
}
