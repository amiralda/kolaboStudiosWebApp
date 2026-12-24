"use client"
import React, { Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"

type Role = "customer" | "photographer" | "retoucher"

const ROLES: { value: Role; label: string; icon: string; desc: string }[] = [
  { value: "customer", icon: "📷", label: "Customer", desc: "Book sessions, view & download your photos" },
  { value: "photographer", icon: "🎨", label: "Photographer / B2B", desc: "Upload photos for retouching, track orders" },
  { value: "retoucher", icon: "✏️", label: "Retoucher", desc: "Apply to join our freelance team" },
]

export default function SignUpPage() {
  return (
    <Suspense>
      <SignUpForm />
    </Suspense>
  )
}

function SignUpForm() {
  const router = useRouter()
  const params = useSearchParams()
  const inviteToken = params.get("token") ?? ""
  const inviteEmail = params.get("email") ?? ""
  const inviteRole = (params.get("role") as Role) ?? ""

  const [role, setRole] = React.useState<Role>(inviteRole || "customer")
  const [form, setForm] = React.useState({
    firstName: "", lastName: "", email: inviteEmail, phone: "",
    password: "", confirm: "", portfolioUrl: "", applicationNote: "",
  })
  const [showPass, setShowPass] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.password !== form.confirm) { setError("Passwords do not match."); return }
    setError(null); setLoading(true)
    try {
      const res = await fetch("/api/portal/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName, lastName: form.lastName,
          email: form.email, phone: form.phone,
          password: form.password, role,
          portfolioUrl: form.portfolioUrl,
          applicationNote: form.applicationNote,
          inviteToken: inviteToken || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || "Could not create account."); return }

      if (data.status === "pending") {
        router.push("/portal/signup/pending")
      } else {
        router.push("/portal/dashboard")
      }
    } catch { setError("Something went wrong.") }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Create your account</h1>
          <p className="text-gray-500 mt-2">Join Kolabo Studios</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border p-8">
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Role picker — hidden if invited */}
            {!inviteRole && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Account type</label>
                <div className="grid grid-cols-1 gap-2">
                  {ROLES.map(r => (
                    <button key={r.value} type="button"
                      onClick={() => setRole(r.value)}
                      className={`flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all ${role === r.value ? "border-teal-500 bg-teal-50" : "border-gray-200 hover:border-teal-300"}`}
                    >
                      <span className="text-xl mt-0.5">{r.icon}</span>
                      <div>
                        <p className="font-medium text-sm">{r.label}</p>
                        <p className="text-xs text-gray-500">{r.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Name row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-sm font-medium text-gray-700 mb-1">First name</span>
                <input required value={form.firstName} onChange={set("firstName")}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
              <label className="block">
                <span className="block text-sm font-medium text-gray-700 mb-1">Last name</span>
                <input required value={form.lastName} onChange={set("lastName")}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
            </div>

            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Email</span>
              <input type="email" required value={form.email} onChange={set("email")}
                readOnly={!!inviteEmail}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 ${inviteEmail ? "bg-gray-50 text-gray-500" : ""}`} />
            </label>

            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Phone <span className="text-gray-400 font-normal">(optional)</span></span>
              <input type="tel" value={form.phone} onChange={set("phone")}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
            </label>

            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Password <span className="text-gray-400 font-normal">(min 8 characters)</span></span>
              <div className="relative">
                <input type={showPass ? "text" : "password"} required minLength={8} value={form.password} onChange={set("password")}
                  className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                <button type="button" tabIndex={-1} onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 text-sm">
                  {showPass ? "🙈" : "👁"}
                </button>
              </div>
            </label>

            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Confirm password</span>
              <input type="password" required value={form.confirm} onChange={set("confirm")}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
            </label>

            {/* Retoucher extras */}
            {role === "retoucher" && (
              <>
                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-1">Portfolio URL</span>
                  <input type="url" value={form.portfolioUrl} onChange={set("portfolioUrl")}
                    placeholder="https://your-portfolio.com"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </label>
                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-1">Why do you want to work with Kolabo Studios?</span>
                  <textarea rows={3} value={form.applicationNote} onChange={set("applicationNote")}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
                </label>
              </>
            )}

            {error && (
              <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</p>
            )}

            <button type="submit" disabled={loading}
              className="w-full bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition-colors">
              {loading ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-4">
            Already have an account?{" "}
            <Link href="/portal/login" className="text-teal-600 hover:underline font-medium">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
