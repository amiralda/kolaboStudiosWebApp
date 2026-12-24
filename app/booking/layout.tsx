import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Book a Session — Kolabo Studios",
  description:
    "Request a photography session with Kolabo Studios. Choose your service, preferred date and location. We reply within 24–48 hours with a custom estimate.",
  openGraph: {
    title: "Book a Photography Session — Kolabo Studios",
    description: "Portrait, family, wedding, engagement and more. Request your session today.",
    url: "https://kolabostudios.com/booking",
    images: [{ url: "https://kolabostudios.com/og-share.jpg", width: 1200, height: 630 }],
  },
}

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
