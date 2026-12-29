"use client"
import React, { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard, CalendarCheck, Users, UserPlus, UserCheck,
  Camera, Images, DollarSign, CreditCard, Users2, ShieldCheck,
  BarChart3, Settings, Menu, X, LogOut, ChevronRight, Aperture
} from "lucide-react"

const NAV = [
  { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Booking Requests", href: "/admin/bookings", icon: CalendarCheck },
  { label: "Pending Users", href: "/admin/pending-users", icon: UserCheck, badge: "new" },
  { label: "Invitations", href: "/admin/invitations", icon: UserPlus },
  { label: "Client Management", href: "/admin/clients", icon: Users },
  { label: "Photographer Accounts", href: "/admin/photographers", icon: Camera },
  { label: "Gallery Manager", href: "/admin/gallery-manager", icon: Images },
  { label: "Retouching Orders", href: "/admin/retouch-orders", icon: Settings },
  { label: "Pricing Manager", href: "/admin/pricing", icon: DollarSign },
  { label: "Payments", href: "/admin/payments", icon: CreditCard },
  { label: "Memberships", href: "/admin/memberships", icon: Users2 },
  { label: "Photo Club", href: "/admin/photo-club", icon: Aperture },
  { label: "Permissions", href: "/admin/permissions", icon: ShieldCheck },
  { label: "Reports", href: "/admin/reports", icon: BarChart3 },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Don't wrap login/setup pages in the admin shell
  if (pathname === "/admin/login" || pathname === "/admin/setup" || pathname === "/admin/stripe-setup") {
    return <>{children}</>
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-gray-900 text-white flex flex-col z-30 transition-transform duration-200 ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700">
          <Link href="/admin/dashboard" className="font-bold text-lg tracking-tight">
            Kolabo <span className="text-teal-400">Admin</span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
          {NAV.map(({ label, href, icon: Icon, badge }) => {
            const active = pathname === href || (href !== "/admin/dashboard" && pathname.startsWith(href))
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  active
                    ? "bg-teal-600 text-white font-medium"
                    : "text-gray-300 hover:bg-gray-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1">{label}</span>
                {badge && <span className="text-[10px] bg-orange-500 text-white px-1.5 py-0.5 rounded-full font-semibold">{badge}</span>}
                {active && <ChevronRight className="w-3 h-3 opacity-60" />}
              </Link>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-gray-700 px-4 py-3 space-y-2">
          <Link href="/" className="flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors">
            <span>← View site</span>
          </Link>
          <form action="/api/admin/logout" method="POST">
            <button type="submit" className="flex items-center gap-2 text-xs text-gray-400 hover:text-red-400 transition-colors">
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (mobile) */}
        <header className="lg:hidden sticky top-0 z-10 bg-white border-b px-4 py-3 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="text-gray-600 hover:text-gray-900">
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-semibold text-sm text-gray-800">Kolabo Admin</span>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  )
}
