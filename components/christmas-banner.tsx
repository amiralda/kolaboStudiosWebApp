'use client'

import { useState, useEffect } from 'react'

// Shown through Dec 22, 2026 by components/site-banner.tsx (date-based).
const XMAS = true

export function ChristmasBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!XMAS) return
    try {
      const dismissed = localStorage.getItem('xmas-banner-dismissed')
      if (!dismissed) setVisible(true)
    } catch {
      setVisible(true)
    }
  }, [])

  if (!XMAS || !visible) return null

  function dismiss() {
    setVisible(false)
    try { localStorage.setItem('xmas-banner-dismissed', '1') } catch { /* unavailable in private mode */ }
  }

  return (
    <div
      className="relative overflow-hidden text-white w-full"
      style={{ background: 'linear-gradient(135deg, #1a5c2a 0%, #0d3d1a 40%, #8b0000 100%)' }}
    >
      {/* Snowflakes */}
      <Snowflakes />

      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 px-8 py-2 text-center min-h-[44px]">
        <p className="text-[12px] sm:text-[13px] font-medium leading-snug">
          <span className="text-base mr-1 select-none">🎄</span>
          <span className="font-bold" style={{ color: '#c9a84c' }}>Christmas Mini Sessions — $225</span>
          <span className="hidden sm:inline opacity-80"> &nbsp;·&nbsp; Paid in full &nbsp;·&nbsp; Through Dec 22 &nbsp;·&nbsp; Studio or your location</span>
          <span className="sm:hidden opacity-80"> · Through Dec 22</span>
        </p>
        <a
          href="/booking?service=holiday-minis"
          className="shrink-0 text-[11px] sm:text-[11.5px] font-bold uppercase tracking-widest px-3 sm:px-4 py-1 sm:py-1.5 rounded-full transition-opacity hover:opacity-80"
          style={{ background: '#c9a84c', color: '#1a1a1a' }}
        >
          Book Now
        </a>
      </div>

      <button
        onClick={dismiss}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white text-xl leading-none p-1 z-20"
        aria-label="Dismiss banner"
      >
        ×
      </button>
    </div>
  )
}

function Snowflakes() {
  const flakes = Array.from({ length: 16 }, (_, i) => ({
    left: `${(i * 6.5) % 100}%`,
    delay: `${(i * 0.4) % 3}s`,
    duration: `${1.8 + (i % 3) * 0.7}s`,
    size: `${10 + (i % 4) * 3}px`,
    char: ['❄', '✦', '·', '*'][i % 4],
  }))

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="absolute top-0 opacity-40 animate-bounce select-none"
          style={{
            left: f.left,
            fontSize: f.size,
            animationDuration: f.duration,
            animationDelay: f.delay,
            color: 'white',
          }}
        >
          {f.char}
        </span>
      ))}
    </div>
  )
}
