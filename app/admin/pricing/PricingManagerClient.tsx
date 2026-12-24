"use client"
import React, { useState, useMemo } from "react"
import type { DynamicService } from "@/lib/dynamic-pricing"

const CATEGORIES = ["All", "Wedding", "Engagement", "Family & Portrait", "Life Events", "Professional", "Specialty"]

interface EditState {
  key: string
  price_usd: number
  hours: number
  label: string
  name: string
  category: string
  description: string
  is_active: boolean
}

export default function PricingManagerClient({ initialServices }: { initialServices: DynamicService[] }) {
  const [services, setServices] = useState<DynamicService[]>(initialServices)
  const [filterCat, setFilterCat] = useState("All")
  const [search, setSearch] = useState("")
  const [editing, setEditing] = useState<EditState | null>(null)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [newService, setNewService] = useState<EditState>({
    key: "", price_usd: 0, hours: 1, label: "", name: "", category: "Life Events", description: "", is_active: true
  })

  function showToast(msg: string, ok: boolean) {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3500)
  }

  const filtered = useMemo(() => services.filter(s => {
    const matchCat = filterCat === "All" || s.category === filterCat
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.label.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  }), [services, filterCat, search])

  function startEdit(s: DynamicService) {
    setEditing({
      key: s.key, price_usd: s.priceUsd, hours: s.hours, label: s.label,
      name: s.name, category: s.category, description: s.description ?? "", is_active: s.isActive
    })
  }

  async function saveEdit() {
    if (!editing) return
    setSaving(true)
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      })
      const data = await res.json()
      if (!res.ok) { showToast(data.error || "Failed to save.", false); return }
      setServices(prev => prev.map(s => s.key === editing.key ? {
        ...s, priceUsd: editing.price_usd, hours: editing.hours, label: editing.label,
        name: editing.name, category: editing.category, description: editing.description || null, isActive: editing.is_active,
        updatedAt: new Date().toISOString()
      } : s))
      setEditing(null)
      showToast("✓ Price saved successfully.", true)
    } catch { showToast("Network error.", false) }
    finally { setSaving(false) }
  }

  async function saveNew() {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newService),
      })
      const data = await res.json()
      if (!res.ok) { showToast(data.error || "Failed to create.", false); return }
      setServices(prev => [...prev, {
        key: newService.key, priceUsd: newService.price_usd, hours: newService.hours,
        label: newService.label, name: newService.name, category: newService.category,
        description: newService.description || null, isActive: newService.is_active,
        updatedAt: new Date().toISOString(), updatedBy: null
      }])
      setShowAdd(false)
      setNewService({ key: "", price_usd: 0, hours: 1, label: "", name: "", category: "Life Events", description: "", is_active: true })
      showToast("✓ New service added.", true)
    } catch { showToast("Network error.", false) }
    finally { setSaving(false) }
  }

  const totalActive = services.filter(s => s.isActive).length
  const avgPrice = services.filter(s => s.isActive).reduce((a, s) => a + s.priceUsd, 0) / (totalActive || 1)

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg text-white text-sm font-medium transition-all ${toast.ok ? "bg-teal-600" : "bg-red-600"}`}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pricing Manager</h1>
          <p className="text-gray-500 text-sm mt-1">Edit service prices, hours, and labels — changes go live immediately on the booking form and pricing page.</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
          + Add service
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total services", value: services.length },
          { label: "Active", value: totalActive },
          { label: "Inactive", value: services.length - totalActive },
          { label: "Avg price", value: `$${Math.round(avgPrice).toLocaleString()}` },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 px-4 py-3">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wide leading-tight">{label}</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search services…"
          className="border rounded-lg px-3 py-2 text-sm flex-1 min-w-48 focus:outline-none focus:ring-2 focus:ring-teal-400" />
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map(cat => (
            <button key={cat} onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterCat === cat ? "bg-teal-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Service</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Category</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Price</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Hours</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Deposit (60%)</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.key} className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${!s.isActive ? "opacity-50" : ""}`}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{s.name}</p>
                    <p className="text-xs text-gray-400">{s.key}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{s.category}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">${s.priceUsd.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-600">{s.hours}h</td>
                  <td className="px-4 py-3 text-right text-teal-700 font-medium">${Math.round(s.priceUsd * 0.6).toLocaleString()}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${s.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {s.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => startEdit(s)}
                      className="text-xs text-teal-600 hover:text-teal-800 font-medium hover:underline">
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-400 text-sm">No services found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setEditing(null)}>
          <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 max-h-[90dvh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Edit — {editing.name}</h2>
              <button onClick={() => setEditing(null)} className="text-gray-400 hover:text-gray-700 text-xl leading-none">×</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-gray-600">Display label (shown in dropdown)</span>
                <input value={editing.label} onChange={e => setEditing(v => v && ({ ...v, label: e.target.value }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-gray-600">Short name</span>
                <input value={editing.name} onChange={e => setEditing(v => v && ({ ...v, name: e.target.value }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-gray-600">Category</span>
                <select value={editing.category} onChange={e => setEditing(v => v && ({ ...v, category: e.target.value }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400">
                  {CATEGORIES.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-gray-600">Price (USD $)</span>
                <input type="number" min="0" max="99999" value={editing.price_usd}
                  onChange={e => setEditing(v => v && ({ ...v, price_usd: parseInt(e.target.value) || 0 }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-gray-600">Duration (hours)</span>
                <input type="number" min="0.5" max="24" step="0.5" value={editing.hours}
                  onChange={e => setEditing(v => v && ({ ...v, hours: parseFloat(e.target.value) || 1 }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-gray-600">Description (optional — shown to customers)</span>
                <textarea value={editing.description} rows={2}
                  onChange={e => setEditing(v => v && ({ ...v, description: e.target.value }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
              </label>
            </div>

            {/* Live deposit preview */}
            <div className="bg-teal-50 border border-teal-200 rounded-xl px-4 py-3 text-sm">
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-teal-800">
                <span><span className="font-semibold">Price:</span> ${editing.price_usd.toLocaleString()}</span>
                <span><span className="font-semibold">60% deposit:</span> ${Math.round(editing.price_usd * 0.6).toLocaleString()}</span>
                <span><span className="font-semibold">Balance due:</span> ${Math.round(editing.price_usd * 0.4).toLocaleString()}</span>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" checked={editing.is_active}
                onChange={e => setEditing(v => v && ({ ...v, is_active: e.target.checked }))}
                className="w-4 h-4 rounded accent-teal-600" />
              <span className="text-sm text-gray-700">Active (shows in booking form &amp; pricing page)</span>
            </label>

            <div className="flex gap-3 pt-2">
              <button onClick={() => setEditing(null)}
                className="flex-1 border border-gray-300 text-gray-700 font-medium py-2 rounded-lg hover:bg-gray-50 text-sm transition-colors">
                Cancel
              </button>
              <button onClick={saveEdit} disabled={saving}
                className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold py-2 rounded-lg text-sm transition-colors">
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add new service modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Add New Service</h2>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-700 text-xl leading-none">×</button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-gray-600">Service key (unique, no spaces)</span>
                <input value={newService.key} placeholder="e.g. quinces2"
                  onChange={e => setNewService(v => ({ ...v, key: e.target.value.toLowerCase().replace(/\s+/g, "_") }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-gray-600">Short name</span>
                <input value={newService.name} placeholder="Quinceañera"
                  onChange={e => setNewService(v => ({ ...v, name: e.target.value }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
              <label className="block col-span-2">
                <span className="text-xs font-medium text-gray-600">Display label</span>
                <input value={newService.label} placeholder="Quinceañera (4h)"
                  onChange={e => setNewService(v => ({ ...v, label: e.target.value }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-gray-600">Price (USD $)</span>
                <input type="number" min="0" value={newService.price_usd}
                  onChange={e => setNewService(v => ({ ...v, price_usd: parseInt(e.target.value) || 0 }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-gray-600">Duration (hours)</span>
                <input type="number" min="0.5" max="24" step="0.5" value={newService.hours}
                  onChange={e => setNewService(v => ({ ...v, hours: parseFloat(e.target.value) || 1 }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400" />
              </label>
              <label className="block col-span-2">
                <span className="text-xs font-medium text-gray-600">Category</span>
                <select value={newService.category} onChange={e => setNewService(v => ({ ...v, category: e.target.value }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400">
                  {CATEGORIES.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}
                </select>
              </label>
            </div>
            <div className="bg-teal-50 border border-teal-200 rounded-xl px-4 py-3 text-sm text-teal-800">
              <span className="font-semibold">60% deposit:</span> ${Math.round(newService.price_usd * 0.6).toLocaleString()}
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowAdd(false)}
                className="flex-1 border border-gray-300 text-gray-700 font-medium py-2 rounded-lg hover:bg-gray-50 text-sm">
                Cancel
              </button>
              <button onClick={saveNew} disabled={saving || !newService.key || !newService.name}
                className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold py-2 rounded-lg text-sm">
                {saving ? "Saving…" : "Add service"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
