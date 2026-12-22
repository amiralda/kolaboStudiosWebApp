// app/layout.tsx

import type { Metadata, Viewport } from 'next'
import { Inter, Sora } from 'next/font/google'
import './globals.css'


import { Navigation } from '@/components/navigation'
import { Footer } from '@/components/footer'
import { ErrorBoundary } from '@/components/error-boundary'
import ChatWidget from '@/components/chat-widget'
import { SiteBanner } from '@/components/site-banner'
import { isMembershipVisible } from '@/lib/membership/flags'
import { BookingCtaButton } from '@/components/booking-cta-button'
import { Analytics } from '@vercel/analytics/react'


const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const sora  = Sora({  subsets: ['latin'], variable: '--font-sora',  display: 'swap' })


export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://kolabostudios.com'),
  title: { default: 'Kolabo Studios', template: '%s | Kolabo Studios' },
  icons: { icon: '/favicon.ico' },
  description:
    'Wedding, engagement, and maternity photography that captures every moment perfectly. Professional photography services in South Jersey.',
  openGraph: {
    type: 'website',
    url: 'https://kolabostudios.com',
    siteName: 'Kolabo Studios',
    images: [{ url: '/og-share.jpg', width: 1200, height: 630, alt: 'Kolabo Studios' }],
  },
  twitter: { card: 'summary_large_image', images: ['/og-share.jpg'] },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`}>
      <body className="font-inter">
        <ErrorBoundary>
          <div className="fixed top-0 left-0 right-0 z-50">
            <SiteBanner membershipLive={isMembershipVisible()} />
            <Navigation />
          </div>
          <main>{children}</main>

          <BookingCtaButton />
          <ChatWidget />

          <Footer />
          <Analytics />
        </ErrorBoundary>
      </body>
    </html>
  )
}
