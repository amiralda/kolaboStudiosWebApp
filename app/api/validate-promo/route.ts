import { type NextRequest, NextResponse } from "next/server"
import { findPromoCode, formatDiscount } from "@/lib/promo-codes"

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code") ?? ""
  if (!code) {
    return NextResponse.json({ valid: false, error: "No code provided" })
  }

  const promo = findPromoCode(code)

  if (!promo) {
    return NextResponse.json({ valid: false, error: "Invalid promo code" })
  }

  if (!promo.active) {
    return NextResponse.json({ valid: false, error: "This promo code has expired" })
  }

  return NextResponse.json({
    valid: true,
    code: promo.code,
    type: promo.type,
    discountValue: promo.discountValue,
    description: promo.description,
    label: formatDiscount(promo),
  })
}
