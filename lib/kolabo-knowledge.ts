// Kolabo Studios — comprehensive knowledge base for Sarah AI assistant
// Update this file to teach Sarah new information

import { SERVICES, SERVICE_KEYS, formatUsd, type ServiceCategory } from './booking-services'

// Prices come from lib/booking-services.ts — edit them there, not here.
const CATEGORY_ORDER: ServiceCategory[] = [
  'Wedding',
  'Engagement',
  'Family & Portrait',
  'Life Events',
  'Professional',
  'Specialty',
]

const PRICING_KNOWLEDGE = CATEGORY_ORDER.map((category) => {
  const lines = SERVICE_KEYS.filter((k) => SERVICES[k].category === category).map((k) => {
    const s = SERVICES[k]
    return `- ${s.label}: ${formatUsd(s.priceUsd)} | 60% deposit = ${formatUsd(Math.round(s.priceUsd * 0.6))}`
  })
  return `### ${category}\n${lines.join('\n')}`
}).join('\n\n')

export const KOLABO_KNOWLEDGE = `
## About Kolabo Studios
Kolabo Studios is a professional photography studio based in South Jersey (serving NJ, PA, and surrounding areas).
Owner: AmiralDA
Phone (calls): (856) 462-4062
Text / WhatsApp: (856) 595-5203
Website: kolabostudios.com
Booking: kolabostudios.com/booking
Contact form: kolabostudios.com/contact
Session Planner: kolabostudios.com/plan
Instagram: instagram.com/kolabostudios
Facebook: facebook.com/kolabostudios
TikTok: @kolabostudios (tiktok.com/@kolabostudios, shows as "KolaboStudios")

## Photography Services & Pricing (USD)
${PRICING_KNOWLEDGE}

## Retouching Services
Ordered at kolabostudios.com/retouch-services

- Basic Retouch: skin smoothing, blemish removal, basic color correction
- Standard Retouch: full professional edit, teeth whitening, skin contouring
- Premium Retouch: full edit + background replacement, compositing
- Custom Retouch: fully tailored to specific requirements

Delivery: 3–7 business days standard, rush available
Revisions: included per package
Files accepted: JPG, RAW
Delivery format: high-resolution JPG via gallery link

## Visual Styles Available
- Timeless: classic, elegant, enduring
- Editorial: bold, magazine-style, dramatic
- Natural: soft, candid, organic light
- Cinematic: moody, film-inspired, story-driven

## Booking Process
1. Customer submits booking request at kolabostudios.com/booking (no payment required)
2. Studio reviews availability and sends a written confirmation with estimate
3. Customer pays 60% non-refundable deposit to secure the date
4. Remaining balance due at or before the session day
5. Photos delivered within 2–4 weeks via private online gallery link

## Policies
- Deposit: 60% non-refundable once paid
- Rescheduling: notify at least 7 days before the session; studio will accommodate when possible
- Cancellation: deposit is forfeited; a credit toward rebooking may apply at studio discretion
- Late arrivals: session time is not extended for late arrivals
- Photo delivery: 2–4 weeks after the session via private gallery link
- Number of edited photos: varies by package; discussed at booking

## Session Planner (My Kolabo Session)
Visitors can design their own personalized session concept at kolabostudios.com/plan:
- Choose photography category
- Choose visual style (Timeless, Editorial, Natural, Cinematic)
- Choose environment (Studio, Outdoor, Client Location)
- Save favorite inspiration photos
- Get a shareable session summary with pricing and deposit estimate
- No registration or payment required to use the planner

## Service Area
South Jersey and surrounding areas including Philadelphia, PA and nearby communities.
Studio sessions and outdoor sessions available.
Client-location sessions available (travel may apply for distant locations).

## Languages
Studio communicates in English. Sarah the assistant responds in English, French, Spanish, Haitian Creole, and other languages.

## What Sarah Cannot Confirm
- Real-time date availability (direct the customer to submit a booking request)
- Whether a specific date is already booked
- Custom pricing not listed above
- Turnaround times for specific retouching orders beyond standard estimates
`

// Questions Sarah could not answer — loaded dynamically from /api/sarah-knowledge
// Admin can add answers at /admin/sarah-learns
export const LEARNED_KNOWLEDGE_PLACEHOLDER = `
## Additional Knowledge (learned from customer questions)
{LEARNED_KNOWLEDGE}
`
