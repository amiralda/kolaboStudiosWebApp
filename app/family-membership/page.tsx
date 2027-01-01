import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { allowsEnrollmentDatePreview, isMembershipVisible } from "@/lib/membership/flags"
import { PlanBuilder } from "@/components/membership/plan-builder"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Kolabo Family Membership — One Family. One Year. A Lifetime of Memories.",
  description:
    "Build a personalized annual photography membership around your family, with two photography sessions to gift.",
  robots: { index: true, follow: true },
  // Dedicated share image for this page only (the rest of the site keeps /og-share.jpg).
  openGraph: {
    type: "website",
    url: "https://kolabostudios.com/family-membership",
    siteName: "Kolabo Studios",
    title: "Kolabo Family Membership — One Family. One Year. A Lifetime of Memories.",
    description:
      "Build a personalized annual photography membership around your family, with two photography sessions to gift.",
    images: [
      {
        url: "https://kolabostudios.com/family-membership-share.jpg",
        width: 1200,
        height: 630,
        alt: "Kolabo Family Membership — One Family. One Year. A Lifetime of Memories.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kolabo Family Membership — One Family. One Year. A Lifetime of Memories.",
    description:
      "Build a personalized annual photography membership around your family, with two photography sessions to gift.",
    images: ["https://kolabostudios.com/family-membership-share.jpg"],
  },
}

export default async function FamilyMembershipPage(props: { searchParams?: Promise<{ src?: string | string[] }> }) {
  const searchParams = await props.searchParams;
  if (!isMembershipVisible()) notFound()
  const rawSrc = Array.isArray(searchParams?.src) ? searchParams?.src[0] : searchParams?.src
  const source = rawSrc && /^[a-z0-9_-]{1,30}$/i.test(rawSrc) ? rawSrc.toLowerCase() : "direct"
  const isProduction = process.env.VERCEL_ENV === "production"

  return (
    <main className="pt-20 min-h-screen bg-gray-50">
      <div className="bg-green-50 border-b border-green-200 text-green-900 text-sm px-4 py-2 text-center">
        Enrollment is now open. Your deposit secures your family&apos;s membership for all of 2027.
      </div>
      <section className="bg-white border-b py-4 sm:py-6 px-4 text-center">
        <div className="max-w-2xl mx-auto">
          <p className="text-primary font-medium text-sm uppercase tracking-wide mb-3">Kolabo Family Membership</p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold font-sora mb-3 sm:mb-4">
            One Family. One Year.
            <br />A Lifetime of Memories.
          </h1>
          <p className="hidden sm:block text-lg text-muted-foreground">
            Build a personalized annual photography membership around your family. Plan your birthdays, anniversaries,
            graduations and everyday milestones, share two included photography sessions with people you love, and enjoy
            membership benefits on eligible additional services.
          </p>
        </div>
      </section>
      <section className="py-2 sm:py-4 px-4">
        <PlanBuilder allowDatePreview={allowsEnrollmentDatePreview()} source={source} />
      </section>
    </main>
  )
}
