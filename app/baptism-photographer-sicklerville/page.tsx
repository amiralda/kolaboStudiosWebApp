import type { Metadata } from "next"
import Link from "next/link"
import { SERVICES } from "@/lib/booking-services"

// SEO landing page (Dany, Dec 30 2026 — Option 2): NOT in the main menu.
// Reachable from Google and direct links only; listed in app/sitemap.ts.
// Copy: paj-batem-sicklerville-kopi.md (prepared by Sarah). Do not add
// testimonials or numbers that are not verified.

const PAGE_URL = "https://kolabostudios.com/baptism-photographer-sicklerville"
const PHONE_DISPLAY = "(856) 595-5203"
const PHONE_E164 = "+18565955203"
const EMAIL = "hello@kolabostudios.com"
const BOOKING_HREF = "/booking?service=baptism2"
const PRICE_USD = SERVICES.baptism2.priceUsd // $400 (Price Update #2)
const DEPOSIT_PCT = 60
const TOWNS = ["Sicklerville", "Berlin", "Atco", "Williamstown", "Turnersville"]

const TITLE = "Baptism Photographer in Sicklerville, NJ | Kolabo Studios"
const DESCRIPTION =
  "Affordable baptism & christening photography in Sicklerville, NJ — full ceremony coverage, family portraits, online gallery. Nou pale Kreyòl. Book Kolabo Studios: (856) 595-5203."

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: PAGE_URL,
    siteName: "Kolabo Studios",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "https://kolabostudios.com/og-share.jpg", width: 1200, height: 630, alt: "Kolabo Studios" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["https://kolabostudios.com/og-share.jpg"] },
}

const FAQ = [
  {
    q: "How far in advance should we book?",
    a: "Baptisms are often scheduled 3–6 weeks out. As soon as your church confirms the date, check yours — popular Sundays fill first.",
  },
  {
    q: "Do you travel to our church?",
    a: "Yes — we cover churches throughout Sicklerville and Winslow Township, and nearby towns including Berlin, Atco, Williamstown, Turnersville, and Glassboro.",
  },
  {
    q: "When do we receive our photos?",
    a: "Your edited gallery is delivered online, ready to download and share with family.",
  },
  {
    q: "What does it cost?",
    a: `Baptism coverage is $${PRICE_USD}. A ${DEPOSIT_PCT}% deposit confirms your date.`,
  },
]

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "ProfessionalService"],
    "@id": "https://kolabostudios.com/#business",
    name: "Kolabo Studios",
    description: "Baptism and christening photography in Sicklerville, NJ and Winslow Township.",
    url: PAGE_URL,
    telephone: PHONE_E164,
    email: EMAIL,
    image: "https://kolabostudios.com/og-share.jpg",
    knowsLanguage: ["en", "ht", "fr"],
    areaServed: [...TOWNS, "Winslow Township", "Glassboro"].map((name) => ({ "@type": "City", name: `${name}, NJ` })),
    makesOffer: {
      "@type": "Offer",
      name: "Baptism photography package",
      price: String(PRICE_USD),
      priceCurrency: "USD",
      url: PAGE_URL,
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
]

export default function BaptismSicklervillePage() {
  return (
    <main className="min-h-screen bg-white pt-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <h1 className="mb-6 font-sora text-3xl font-bold sm:text-5xl">Baptism Photographer in Sicklerville, NJ</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Your child&apos;s baptism is a once-in-a-lifetime day for your family and your church. Kolabo Studios
            photographs baptisms and christenings in Sicklerville and the surrounding Winslow Township area — the full
            ceremony, the family portraits after, and every small moment in between.
          </p>

          <div className="mt-8 rounded-xl border bg-gray-50 p-6">
            <h2 className="mb-3 font-sora text-2xl font-bold">Baptism package — ${PRICE_USD}</h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>Full ceremony coverage</li>
              <li>Family portraits after the service</li>
              <li>Edited, high-resolution photos in a private online gallery</li>
              <li>Serving churches in {TOWNS.slice(0, -1).join(", ")}, and {TOWNS[TOWNS.length - 1]}</li>
            </ul>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href={BOOKING_HREF} className="inline-flex items-center rounded-md bg-primary px-5 py-2.5 font-medium text-primary-foreground hover:bg-primary/90">
                Check your date →
              </Link>
              <span className="text-sm">
                Or call/text <a className="font-semibold underline" href={`tel:${PHONE_E164}`}>{PHONE_DISPLAY}</a>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section lang="ht" className="bg-gray-50 px-4 py-12">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-3 font-sora text-2xl font-bold">Nou pale Kreyòl</h2>
          <p className="leading-relaxed">
            Nou sèvi fanmi ayisyen nan zòn Sicklerville la. Seremoni an kreyòl, fransè, oswa anglè — nou konprann jou a,
            nou konprann fanmi an, epi nou kaptire l jan l ye a. Rele nou nan{" "}
            <a className="font-semibold underline" href={`tel:${PHONE_E164}`}>{PHONE_DISPLAY}</a>, n ap reponn ou an
            kreyòl si w vle.
          </p>
        </div>
      </section>

      <section className="px-4 py-12">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-4 font-sora text-2xl font-bold">How booking works</h2>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Fill out the booking form with your date, church, and details</li>
            <li>We send you an estimate by email</li>
            <li>A {DEPOSIT_PCT}% deposit confirms your date — the balance is due on the day</li>
          </ol>
          <p className="mt-4 text-sm text-muted-foreground">
            See all our <Link className="underline" href="/pricing">pricing</Link> and browse our{" "}
            <Link className="underline" href="/galleries">photo galleries</Link>.
          </p>
        </div>
      </section>

      <section className="bg-gray-50 px-4 py-12">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-6 font-sora text-2xl font-bold">FAQ</h2>
          <div className="space-y-5">
            {FAQ.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-1 text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-14 text-center">
        <div className="mx-auto max-w-2xl">
          <p className="mb-5 font-sora text-2xl font-bold">Your date may still be open.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href={BOOKING_HREF} className="inline-flex items-center rounded-md bg-primary px-6 py-3 font-medium text-primary-foreground hover:bg-primary/90">
              Check your date →
            </Link>
            <a className="underline" href={`tel:${PHONE_E164}`}>{PHONE_DISPLAY}</a>
            <span aria-hidden="true">·</span>
            <a className="underline" href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </div>
        </div>
      </section>
    </main>
  )
}
