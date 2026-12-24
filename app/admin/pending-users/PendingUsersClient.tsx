"use client"
import React from "react"

type User = {
  id: string; email: string; first_name: string | null; last_name: string | null
  role: string; status: string; portfolio_url: string | null
  application_note: string | null; created_at: string
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-green-100 text-green-700",
  suspended: "bg-red-100 text-red-700",
}

const ROLE_ICONS: Record<string, string> = {
  customer: "👤", photographer: "📷", retoucher: "✏️",
}

export default function PendingUsersClient({ users: initial }: { users: User[] }) {
  const [users, setUsers] = React.useState(initial)
  const [filter, setFilter] = React.useState<string>("all")
  const [loading, setLoading] = React.useState<string | null>(null)
  const [msg, setMsg] = React.useState<string | null>(null)

  const filtered = filter === "all" ? users : users.filter(u => u.status === filter)

  async function updateStatus(id: string, status: string) {
    setLoading(id)
    const res = await fetch("/api/admin/portal-users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    })
    const data = await res.json()
    if (res.ok) {
      setUsers(us => us.map(u => u.id === id ? { ...u, status } : u))
      setMsg(`Account ${status}.`)
    } else {
      setMsg(data.error || "Failed.")
    }
    setLoading(null)
    setTimeout(() => setMsg(null), 3000)
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-1">Portal Users</h1>
      <p className="text-gray-500 text-sm mb-6">Approve or suspend customer, photographer and retoucher accounts.</p>

      {msg && <div className="mb-4 px-4 py-2 bg-teal-50 border border-teal-200 rounded-lg text-sm text-teal-800">{msg}</div>}

      <div className="flex gap-2 mb-5 flex-wrap">
        {["all", "pending", "approved", "suspended"].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${filter === s ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
            {s} {s !== "all" && `(${users.filter(u => u.status === s).length})`}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400">No {filter === "all" ? "" : filter} accounts.</div>
      ) : (
        <div className="space-y-3">
          {filtered.map(user => (
            <div key={user.id} className="bg-white rounded-xl border p-4 flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-lg">{ROLE_ICONS[user.role] || "👤"}</span>
                  <span className="font-semibold text-sm">
                    {[user.first_name, user.last_name].filter(Boolean).join(" ") || user.email}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${STATUS_COLORS[user.status] || "bg-gray-100 text-gray-600"}`}>
                    {user.status}
                  </span>
                  <span className="text-xs text-gray-400 capitalize">{user.role}</span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{user.email}</p>
                {user.application_note && (
                  <p className="text-xs text-gray-600 mt-1 italic">"{user.application_note}"</p>
                )}
                {user.portfolio_url && (
                  <a href={user.portfolio_url} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-teal-600 hover:underline">Portfolio ↗</a>
                )}
                <p className="text-xs text-gray-400 mt-1">
                  Registered {new Date(user.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                {user.status !== "approved" && (
                  <button onClick={() => updateStatus(user.id, "approved")}
                    disabled={loading === user.id}
                    className="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-xs font-medium rounded-lg disabled:opacity-60">
                    Approve
                  </button>
                )}
                {user.status !== "suspended" && (
                  <button onClick={() => updateStatus(user.id, "suspended")}
                    disabled={loading === user.id}
                    className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-medium rounded-lg disabled:opacity-60">
                    Suspend
                  </button>
                )}
                {user.status === "suspended" && (
                  <button onClick={() => updateStatus(user.id, "pending")}
                    disabled={loading === user.id}
                    className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-lg disabled:opacity-60">
                    Restore
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
