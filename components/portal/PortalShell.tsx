"use client"
import React from "react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import type { PortalUser } from "@/lib/portal/auth"

const NAV_CUSTOMER = [
  { href: "/portal/dashboard", icon: "🏠", label: "Dashboard" },
  { href: "/portal/bookings", icon: "📅", label: "My Bookings" },
  { href: "/portal/gallery", icon: "🖼️", label: "My Gallery" },
  { href: "/portal/downloads", icon: "⬇️", label: "Downloads" },
  { href: "/portal/orders", icon: "📦", label: "Orders" },
  { href: "/portal/payments", icon: "💳", label: "Payments" },
  { href: "/portal/profile", icon: "👤", label: "Profile" },
]

const NAV_PHOTOGRAPHER = [
  { href: "/portal/dashboard", icon: "🏠", label: "Dashboard" },
  { href: "/portal/upload", icon: "📤", label: "Upload Photos" },
  { href: "/portal/calculator", icon: "🧮", label: "Price Calculator" },
  { href: "/portal/orders", icon: "📦", label: "My Orders" },
  { href: "/portal/profile", icon: "👤", label: "Profile" },
]

const NAV_RETOUCHER = [
  { href: "/portal/dashboard", icon: "🏠", label: "Dashboard" },
  { href: "/portal/jobs", icon: "✏️", label: "My Jobs" },
  { href: "/portal/profile", icon: "👤", label: "Profile" },
]

export default function PortalShell({ user, children }: { user: PortalUser; children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = React.useState(false)

  const nav = user.role === "photographer" ? NAV_PHOTOGRAPHER
    : user.role === "retoucher" ? NAV_RETOUCHER
    : NAV_CUSTOMER

  async function handleLogout() {
    await fetch("/api/portal/logout", { method: "POST" })
    router.push("/portal/login")
    router.refresh()
  }

  const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.email

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top nav */}
      <header className="bg-white border-b sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="font-bold text-gray-900 text-sm shrink-0">
            🎞 Kolabo Studios
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {nav.map(item => (
              <Link key={item.href} href={item.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${pathname === item.href ? "bg-teal-50 text-teal-700" : "text-gray-600 hover:bg-gray-100"}`}>
                <span>{item.icon}</span>{item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:block text-xs text-gray-500 capitalize">{user.role}</span>
            <div className="relative">
              <button onClick={() => setMenuOpen(v => !v)}
                className="w-8 h-8 rounded-full bg-teal-500 text-white text-xs font-bold flex items-center justify-center uppercase">
                {(user.first_name?.[0] || user.email[0])}
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-lg border py-1 z-50">
                  <div className="px-4 py-2 border-b">
                    <p className="text-xs font-semibold text-gray-800 truncate">{name}</p>
                    <p className="text-xs text-gray-400 truncate">{user.email}</p>
                  </div>
                  <Link href="/portal/profile" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    onClick={() => setMenuOpen(false)}>
                    Profile
                  </Link>
                  <button onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                    Sign out
                  </button>
                </div>
              )}
            </div>
            {/* Mobile hamburger */}
            <button className="md:hidden" onClick={() => setMenuOpen(v => !v)}>
              <span className="text-lg">☰</span>
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {menuOpen && (
          <div className="md:hidden border-t bg-white px-4 pb-3 pt-2 flex flex-col gap-1">
            {nav.map(item => (
              <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${pathname === item.href ? "bg-teal-50 text-teal-700" : "text-gray-700 hover:bg-gray-100"}`}>
                <span>{item.icon}</span>{item.label}
              </Link>
            ))}
            <button onClick={handleLogout}
              className="mt-2 text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg">
              Sign out
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>
    </div>
  )
}
