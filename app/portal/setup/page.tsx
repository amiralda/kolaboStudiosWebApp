"use client"
import React, { Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"

export default function PortalSetupPage() {
  return (
    <Suspense>
      <SetupForm />
    </Suspense>
  )
}

function SetupForm() {
  const router = useRouter()
  const params = useSearchParams()
  const token = params.get("token") ?? ""
  const email = params.get("email") ?? ""
  const role = params.get("role") ?? ""

  const [form, setForm] = React.useState({ password: "", confirm: "" })
  const [showPass, setShowPass] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  if (!token || !email) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border p-8 max-w-sm w-full text-center">
          <p className="text-red-600 text-sm">This setup link is incomplete or expired. Please request a new invitation from Kolabo Studios.</p>
        </div>
      </div>
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.password !== form.confirm) { setError("Passwords do not match."); return }
    setError(null); setLoading(true)
    try {
      const res = await fetch("/api/portal/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, password: form.password, confirmPassword: form.confirm }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || "Could not set up account."); return }
      router.push("/portal/dashboard")
      router.refresh()
    } catch { setError("Something went wrong.") }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Set up your account</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {role && <span className="capitalize font-medium text-teal-600">{role} account</span>} · {email}
          </p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Choose a password <span className="text-gray-400 font-normal">(min 8 chars)</span></span>
              <div className="relative">
                <input type={showPass ? "text" : "password"} required minLength={8}
                  value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
                <button type="button" tabIndex={-1} onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 text-sm">
                  {showPass ? "🙈" : "👁"}
                </button>
              </div>
            </label>
            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Confirm password</span>
              <input type="password" required value={form.confirm}
                onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
            </label>
            {error && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={loading}
              className="w-full bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition-colors">
              {loading ? "Setting up…" : "Set password & sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
