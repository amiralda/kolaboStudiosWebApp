"use client"
import React from "react"
import Link from "next/link"
import type { PortalUser } from "@/lib/portal/auth"
import PortalShell from "./PortalShell"

const QUICK_LINKS = [
  { href: "/portal/bookings", icon: "📅", label: "My Bookings", desc: "View & manage your sessions" },
  { href: "/booking", icon: "➕", label: "Book a Session", desc: "Schedule a new photography session" },
  { href: "/portal/gallery", icon: "🖼️", label: "My Gallery", desc: "View your photos" },
  { href: "/portal/downloads", icon: "⬇️", label: "Downloads", desc: "Download authorized photos" },
  { href: "/portal/orders", icon: "📦", label: "Orders", desc: "Track your orders" },
  { href: "/portal/payments", icon: "💳", label: "Payments", desc: "Deposits, balances, receipts" },
  { href: "/portal/messages", icon: "💬", label: "Messages", desc: "Contact Kolabo Studios" },
  { href: "/portal/profile", icon: "👤", label: "Profile", desc: "Manage your info" },
]

export default function CustomerDashboard({ user }: { user: PortalUser }) {
  const name = user.first_name || user.email.split("@")[0]

  return (
    <PortalShell user={user}>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Welcome back, {name} 👋</h1>
        <p className="text-gray-500 text-sm mb-8">Here's your Kolabo Studios portal.</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {QUICK_LINKS.map(link => (
            <Link key={link.href} href={link.href}
              className="bg-white rounded-xl border hover:border-teal-400 hover:shadow-sm transition-all p-4 flex flex-col gap-2 group">
              <span className="text-2xl">{link.icon}</span>
              <p className="font-semibold text-sm text-gray-800 group-hover:text-teal-700">{link.label}</p>
              <p className="text-xs text-gray-400 leading-tight">{link.desc}</p>
            </Link>
          ))}
        </div>

        {/* Quick book CTA */}
        <div className="mt-8 bg-gradient-to-r from-teal-500 to-teal-600 rounded-2xl p-6 text-white flex items-center justify-between">
          <div>
            <h2 className="font-bold text-lg">Ready for your next session?</h2>
            <p className="text-teal-100 text-sm mt-1">Book now — no payment required at reservation.</p>
          </div>
          <Link href="/booking"
            className="shrink-0 bg-white text-teal-700 font-semibold px-5 py-2 rounded-lg hover:bg-teal-50 transition-colors text-sm">
            Book Now
          </Link>
        </div>
      </div>
    </PortalShell>
  )
}
