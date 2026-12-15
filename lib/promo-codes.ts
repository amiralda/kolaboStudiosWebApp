/**
 * Kolabo Studios — Promo Code Registry
 *
 * Add, edit or disable codes here. Changes take effect on next deploy.
 *
 * type: "fixed"   → discountValue is a dollar amount  (e.g. 25 = $25 off)
 * type: "percent" → discountValue is a percentage     (e.g. 10 = 10% off)
 *
 * active: false   → code is recognised but expired; customer sees "Code expired"
 */

export interface PromoCode {
  code: string        // uppercase, no spaces
  type: "fixed" | "percent"
  discountValue: number
  description: string // shown to customer on booking form
  active: boolean
  note?: string       // internal note for Dany (shown in admin email only)
}

export const PROMO_CODES: PromoCode[] = [
  {
    code: "KAT25",
    type: "fixed",
    discountValue: 25,
    description: "$25 off your first session",
    active: true,
    note: "Business card promo — apply $25 discount on estimate",
  },
  // Add more codes below — examples:
  // {
  //   code: "SAVE10",
  //   type: "percent",
  //   discountValue: 10,
  //   description: "10% off your session",
  //   active: true,
  //   note: "Instagram promo",
  // },
  // {
  //   code: "WEDDING100",
  //   type: "fixed",
  //   discountValue: 100,
  //   description: "$100 off any wedding package",
  //   active: true,
  //   note: "Wedding fair special",
  // },
]

/** Look up a code. Returns null if not found. */
export function findPromoCode(raw: string): PromoCode | null {
  const code = raw.trim().toUpperCase()
  return PROMO_CODES.find((p) => p.code === code) ?? null
}

/** Format the discount for display (e.g. "$25 off" or "10% off"). */
export function formatDiscount(promo: PromoCode): string {
  return promo.type === "fixed"
    ? `$${promo.discountValue} off`
    : `${promo.discountValue}% off`
}

/** Calculate the discount amount in dollars given a session price. */
export function calcDiscountUsd(promo: PromoCode, priceUsd: number): number {
  if (promo.type === "fixed") return Math.min(promo.discountValue, priceUsd)
  return Math.round((priceUsd * promo.discountValue) / 100)
}
