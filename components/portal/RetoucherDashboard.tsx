"use client"
import Link from "next/link"
import type { PortalUser } from "@/lib/portal/auth"
import PortalShell from "./PortalShell"

export default function RetoucherDashboard({ user }: { user: PortalUser }) {
  const name = user.first_name || user.email.split("@")[0]
  return (
    <PortalShell user={user}>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Hello, {name} ✏️</h1>
        <p className="text-gray-500 text-sm mb-8">Retoucher portal — your assigned jobs appear here.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { href: "/portal/jobs", icon: "✏️", label: "My Jobs", desc: "Assigned retouching work" },
            { href: "/portal/profile", icon: "👤", label: "Profile", desc: "Manage your info" },
          ].map(l => (
            <Link key={l.href} href={l.href}
              className="bg-white rounded-xl border hover:border-teal-400 transition-all p-4 flex flex-col gap-2 group">
              <span className="text-2xl">{l.icon}</span>
              <p className="font-semibold text-sm text-gray-800 group-hover:text-teal-700">{l.label}</p>
              <p className="text-xs text-gray-400">{l.desc}</p>
            </Link>
          ))}
        </div>
        <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
          <strong>Phase 1:</strong> Your account is approved and your workspace is ready.
          Full freelancer job assignment launches in Phase 2. Contact <a href="mailto:hello@kolabostudios.com" className="underline">hello@kolabostudios.com</a> with questions.
        </div>
      </div>
    </PortalShell>
  )
}
