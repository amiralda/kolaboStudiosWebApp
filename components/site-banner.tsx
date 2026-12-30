'use client'

// Site-wide top banner. Switches by New York date in the visitor's browser,
// so no redeploy is needed on Dec 23 or Jan 1 (see lib/membership/banner-schedule.ts).

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ChristmasBanner } from '@/components/christmas-banner'
import { bannerFor, newYorkDate, type SiteBannerKind } from '@/lib/membership/banner-schedule'

export function SiteBanner({ membershipLive }: { membershipLive: boolean }) {
  const pathname = usePathname()
  const [kind, setKind] = useState<SiteBannerKind>(null)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const k = bannerFor(newYorkDate(), membershipLive)
    setKind(k)
    if (k && k !== 'xmas') {
      try {
        setDismissed(localStorage.getItem(`kfm-banner-dismissed-${k}`) === '1')
      } catch {
        /* storage unavailable */
      }
    }
  }, [membershipLive])

  if (kind === 'xmas') return <ChristmasBanner />
  if (!kind || dismissed || pathname?.startsWith('/family-membership') || pathname?.startsWith('/photo-club')) return null

  function dismiss() {
    setDismissed(true)
    try {
      localStorage.setItem(`kfm-banner-dismissed-${kind}`, '1')
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="relative w-full text-white" style={{ background: 'linear-gradient(135deg, #00A892 0%, #00C6AE 55%, #0b6e63 100%)' }}>
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 px-8 py-2 text-center min-h-[44px]">
        <p className="text-[12px] sm:text-[13px] font-medium leading-snug">
          <span className="mr-1 select-none" aria-hidden="true">📸</span>
          <span className="font-bold">
            {kind === 'membership-prelaunch' ? 'New for 2027: Kolabo Family Membership' : 'Kolabo Family Membership'}
          </span>
          <span className="hidden sm:inline opacity-90"> &nbsp;·&nbsp; One Family. One Year. A Lifetime of Memories.</span>
        </p>
        <a
          href="/family-membership?src=banner"
          className="shrink-0 text-[11px] sm:text-[11.5px] font-bold uppercase tracking-widest px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-white text-[#0b6e63] transition-opacity hover:opacity-90"
        >
          Join the waitlist
        </a>
      </div>
      <button
        onClick={dismiss}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white text-xl leading-none p-1 z-20"
        aria-label="Dismiss banner"
      >
        ×
      </button>
    </div>
  )
}
