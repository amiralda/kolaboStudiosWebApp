/**
 * Single authoritative source for all photography service definitions.
 * Used by the booking page, session planner, pricing page and checkout API.
 * Keys must match the SERVER_PRICES_USD table in app/api/checkout/route.ts.
 */

export type ServiceCategory = "wedding" | "engagement" | "maternity" | "minis" | "portrait"

export interface ServiceOption {
  key: string
  category: ServiceCategory
  label: string
  shortLabel: string
  durationHours: number
  priceUsd: number
  depositUsd: number          // 60 % of priceUsd
  description: string
  includes: string[]
  heroImage: string
  recommended?: boolean
}

const DEPOSIT_RATE = 0.6

function deposit(price: number) {
  return Math.round(price * DEPOSIT_RATE)
}

export const SERVICES: ServiceOption[] = [
  {
    key: "wedding-4h",
    category: "wedding",
    label: "Wedding – 4 Hours",
    shortLabel: "Wedding (4h)",
    durationHours: 4,
    priceUsd: 1500,
    depositUsd: deposit(1500),
    description: "Perfect for intimate ceremonies and small receptions.",
    includes: ["Ceremony coverage", "Portrait session", "150+ edited images", "Online gallery"],
    heroImage: "/gallery/featured/hero (1).jpg",
  },
  {
    key: "wedding-8h",
    category: "wedding",
    label: "Wedding – Full Day (8 Hours)",
    shortLabel: "Wedding (8h)",
    durationHours: 8,
    priceUsd: 2800,
    depositUsd: deposit(2800),
    description: "Complete wedding day coverage from getting ready to reception.",
    includes: ["Getting-ready coverage", "Full ceremony & reception", "400+ edited images", "Online gallery", "Engagement mini-session"],
    heroImage: "/gallery/featured/hero (3).jpg",
    recommended: true,
  },
  {
    key: "engagement-4h",
    category: "engagement",
    label: "Engagement – 4 Hours",
    shortLabel: "Engagement (4h)",
    durationHours: 4,
    priceUsd: 900,
    depositUsd: deposit(900),
    description: "Relaxed couples session at a location meaningful to you.",
    includes: ["Location scouting", "2 outfit changes", "80+ edited images", "Online gallery"],
    heroImage: "/gallery/featured/hero (8).jpg",
  },
  {
    key: "engagement-5h",
    category: "engagement",
    label: "Engagement – 5 Hours",
    shortLabel: "Engagement (5h)",
    durationHours: 5,
    priceUsd: 1100,
    depositUsd: deposit(1100),
    description: "Extended session with multiple looks and locations.",
    includes: ["Multiple locations", "3 outfit changes", "120+ edited images", "Online gallery"],
    heroImage: "/gallery/featured/hero (9).jpg",
    recommended: true,
  },
  {
    key: "maternity-2h",
    category: "maternity",
    label: "Maternity – 2 Hours",
    shortLabel: "Maternity (2h)",
    durationHours: 2,
    priceUsd: 550,
    depositUsd: deposit(550),
    description: "Celebrate this beautiful chapter with timeless maternity portraits.",
    includes: ["Studio or outdoor setting", "Wardrobe guidance", "60+ edited images", "Online gallery"],
    heroImage: "/gallery/featured/hero (10).jpg",
  },
]

export const SERVICE_BY_KEY: Record<string, ServiceOption> = Object.fromEntries(
  SERVICES.map((s) => [s.key, s])
)

export const SERVICE_CATEGORIES: Record<ServiceCategory, { label: string; description: string; heroImage: string }> = {
  wedding: {
    label: "Portrait",
    description: "Bold, expressive portraits that capture personality and style.",
    heroImage: "/gallery/featured/hero (1).jpg",
  },
  engagement: {
    label: "Fashion",
    description: "Editorial and fashion photography that highlights your style.",
    heroImage: "/gallery/featured/hero (8).jpg",
  },
  maternity: {
    label: "Kid Photography",
    description: "Joyful, natural photography capturing the energy of children.",
    heroImage: "/gallery/featured/hero (10).jpg",
  },
  minis: {
    label: "Indoor Photography & Portrait",
    description: "Studio and indoor sessions that bring out the best in every subject.",
    heroImage: "/gallery/featured/hero (12).jpg",
  },
  portrait: {
    label: "Outdoor Photography",
    description: "Natural light outdoor sessions capturing authentic moments.",
    heroImage: "/gallery/featured/hero (13).jpg",
  },
}

export type VisualStyle = "timeless" | "editorial" | "natural" | "cinematic"

export const VISUAL_STYLES: Record<VisualStyle, { label: string; description: string; keywords: string[] }> = {
  timeless: {
    label: "Timeless",
    description: "Classic, clean and elegant — photos that feel as beautiful decades from now.",
    keywords: ["soft tones", "clean backgrounds", "elegant composition"],
  },
  editorial: {
    label: "Editorial",
    description: "Bold, fashion-forward images with strong composition and drama.",
    keywords: ["high contrast", "fashion-inspired", "dramatic lighting"],
  },
  natural: {
    label: "Natural",
    description: "Warm, organic light and candid moments that feel true to life.",
    keywords: ["golden hour", "candid emotion", "warm tones"],
  },
  cinematic: {
    label: "Cinematic",
    description: "Movie-inspired frames with rich color grading and storytelling depth.",
    keywords: ["wide angles", "rich color", "narrative depth"],
  },
}

export type SessionEnvironment = "outdoor" | "studio" | "client-location"

export const SESSION_ENVIRONMENTS: Record<SessionEnvironment, { label: string; description: string }> = {
  outdoor: {
    label: "Outdoor / Nature",
    description: "Parks, beaches, fields — natural light at its best.",
  },
  studio: {
    label: "Studio",
    description: "Controlled environment with professional lighting and backdrops.",
  },
  "client-location": {
    label: "Your Venue / Location",
    description: "We come to you — your home, venue or a place with meaning.",
  },
}
