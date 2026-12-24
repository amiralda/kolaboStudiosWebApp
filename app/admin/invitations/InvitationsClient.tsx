"use client"
import React from "react"

type Invitation = {
  id: string; email: string; role: string; expires_at: string
  used_at: string | null; invited_by: string | null; created_at: string
}

export default function InvitationsClient({ invitations: initial }: { invitations: Invitation[] }) {
  const [invitations, setInvitations] = React.useState(initial)
  const [form, setForm] = React.useState({ email: "", role: "customer" as "customer" | "photographer" | "retoucher" })
  const [loading, setLoading] = React.useState(false)
  const [msg, setMsg] = React.useState<{ type: "ok" | "err"; text: string } | null>(null)
  const [lastLink, setLastLink] = React.useState<string | null>(null)

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setMsg(null); setLastLink(null)
    const res = await fetch("/api/portal/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (res.ok) {
      setMsg({ type: "ok", text: `Invitation sent to ${form.email}. Link expires in 72 hours.` })
      setLastLink(data.inviteUrl)
      setForm({ email: "", role: "customer" })
      // Refresh list
      const ref = await fetch("/api/admin/invitations")
      if (ref.ok) setInvitations(await ref.json())
    } else {
      setMsg({ type: "err", text: data.error || "Failed to send invitation." })
    }
    setLoading(false)
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-1">Invitations</h1>
      <p className="text-gray-500 text-sm mb-6">Send an invite link to a client or photographer. The link expires in 72 hours.</p>

      {/* Send invite form */}
      <div className="bg-white rounded-xl border p-6 mb-8">
        <h2 className="font-semibold text-sm mb-4">Send new invitation</h2>
        <form onSubmit={sendInvite} className="flex gap-3 flex-wrap items-end">
          <label className="flex-1 min-w-0 block">
            <span className="block text-xs font-medium text-gray-600 mb-1">Email address</span>
            <input type="email" required value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="client@example.com"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-gray-600 mb-1">Account type</span>
            <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as typeof form.role }))}
              className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400">
              <option value="customer">Customer</option>
              <option value="photographer">Photographer</option>
              <option value="retoucher">Retoucher</option>
            </select>
          </label>
          <button type="submit" disabled={loading}
            className="px-5 py-2 bg-teal-500 hover:bg-teal-600 disabled:opacity-60 text-white text-sm font-medium rounded-lg">
            {loading ? "Sending…" : "Send Invite"}
          </button>
        </form>

        {msg && (
          <div className={`mt-3 px-3 py-2 rounded-lg text-sm ${msg.type === "ok" ? "bg-teal-50 text-teal-800 border border-teal-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
            {msg.text}
          </div>
        )}
        {lastLink && (
          <div className="mt-2 p-3 bg-gray-50 border rounded-lg">
            <p className="text-xs text-gray-500 mb-1">Invite link (copy to send manually if email fails):</p>
            <p className="text-xs font-mono text-gray-700 break-all">{lastLink}</p>
          </div>
        )}
      </div>

      {/* Sent invitations list */}
      <h2 className="font-semibold text-sm mb-3">Sent invitations</h2>
      {invitations.length === 0 ? (
        <p className="text-gray-400 text-sm">No invitations sent yet.</p>
      ) : (
        <div className="space-y-2">
          {invitations.map(inv => {
            const expired = new Date(inv.expires_at) < new Date()
            const used = !!inv.used_at
            return (
              <div key={inv.id} className="bg-white rounded-xl border px-4 py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">{inv.email}</p>
                  <p className="text-xs text-gray-400 capitalize">{inv.role} · Sent {new Date(inv.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  used ? "bg-green-100 text-green-700" : expired ? "bg-gray-100 text-gray-500" : "bg-amber-100 text-amber-700"
                }`}>
                  {used ? "Used" : expired ? "Expired" : "Pending"}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
