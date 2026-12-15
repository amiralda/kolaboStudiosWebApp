// lib/booking-services.ts
//
// SINGLE SOURCE OF TRUTH for session prices and hours.
// To change a price, edit it here only. These pages and routes read from this file:
//   - app/booking/page.tsx              (booking form)
//   - app/api/booking-request/route.ts  (server-side price check + zod enum)
//   - app/api/checkout/route.ts         (Stripe deposit amount)
//   - app/pricing/page.tsx              (pricing page)
//   - app/faq/page.tsx                  (FAQ answer about starting prices)
//   - lib/kolabo-knowledge.ts           (Sarah chat assistant)
//
// Renaming a key breaks old /booking?service=<key> links, so prefer changing
// label/hours/price and keeping the key unless the hours change.
//
// Keep this file free of server-only imports: the booking page (client) imports it.

export type ServiceCategory =
  | "Wedding"
  | "Engagement"
  | "Family & Portrait"
  | "Life Events"
  | "Professional"
  | "Specialty"

type Service = {
  /** Shown in the booking form dropdown, e.g. "Graduation (6h)" */
  label: string
  /** Short name without hours, e.g. "Graduation" */
  name: string
  hours: number
  priceUsd: number
  category: ServiceCategory
}

export const SERVICES = {
  wedding4: { label: "Wedding (4h)", name: "Wedding", hours: 4, priceUsd: 1500, category: "Wedding" },
  wedding8: { label: "Wedding (8h)", name: "Wedding", hours: 8, priceUsd: 2800, category: "Wedding" },
  engagement4: { label: "Engagement (4h)", name: "Engagement", hours: 4, priceUsd: 900, category: "Engagement" },
  engagement5: { label: "Engagement (5h)", name: "Engagement", hours: 5, priceUsd: 1100, category: "Engagement" },
  maternity2: { label: "Maternity (2h)", name: "Maternity", hours: 2, priceUsd: 550, category: "Life Events" },
  portrait2: { label: "Portrait (2h)", name: "Portrait", hours: 2, priceUsd: 250, category: "Family & Portrait" },
  family3: { label: "Family (3h)", name: "Family", hours: 3, priceUsd: 300, category: "Family & Portrait" },
  birthday4: { label: "Birthday Party (4h)", name: "Birthday Party", hours: 4, priceUsd: 400, category: "Life Events" },
  newborn2: { label: "Newborn (2h)", name: "Newborn", hours: 2, priceUsd: 400, category: "Life Events" },
  graduation6: { label: "Graduation (6h)", name: "Graduation", hours: 6, priceUsd: 800, category: "Life Events" },
  headshots1: { label: "Headshots (1h)", name: "Headshots", hours: 1, priceUsd: 150, category: "Professional" },
  event4: { label: "Event Coverage (4h)", name: "Event Coverage", hours: 4, priceUsd: 1000, category: "Specialty" },
  couples4: { label: "Couples / Anniversary (4h)", name: "Couples / Anniversary", hours: 4, priceUsd: 500, category: "Life Events" },
  baptism2: { label: "Baptism / Christening (2h)", name: "Baptism / Christening", hours: 2, priceUsd: 300, category: "Life Events" },
  boudoir2: { label: "Boudoir (2h)", name: "Boudoir", hours: 2, priceUsd: 400, category: "Specialty" },
  corporate2: { label: "Corporate / Business (2h)", name: "Corporate / Business", hours: 2, priceUsd: 450, category: "Professional" },
  realestate2: { label: "Real Estate (2h)", name: "Real Estate", hours: 2, priceUsd: 650, category: "Professional" },
  pet2: { label: "Pet Photography (2h)", name: "Pet Photography", hours: 2, priceUsd: 300, category: "Specialty" },
  sports2: { label: "Sports (2h)", name: "Sports", hours: 2, priceUsd: 400, category: "Specialty" },
  fashion3: { label: "Fashion (3h)", name: "Fashion", hours: 3, priceUsd: 550, category: "Professional" },
  xmas_mini: { label: "Christmas Mini Session ✦ $225 (reg. $450)", name: "Christmas Mini Session", hours: 1, priceUsd: 225, category: "Specialty" },
} as const satisfies Record<string, Service>

export type ServiceKey = keyof typeof SERVICES

/** All keys, typed as a non-empty tuple so it can feed z.enum(). */
export const SERVICE_KEYS = Object.keys(SERVICES) as [ServiceKey, ...ServiceKey[]]

/** { wedding4: 1500, ... } — handy for server price maps. */
export const SERVICE_PRICES_USD = Object.fromEntries(
  SERVICE_KEYS.map((k) => [k, SERVICES[k].priceUsd]),
) as Record<ServiceKey, number>

export function servicesInCategory(category: ServiceCategory): ServiceKey[] {
  return SERVICE_KEYS.filter((k) => SERVICES[k].category === category)
}

/** $1,500 style formatting for display text. */
export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`
}
