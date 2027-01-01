import Link from "next/link"
import { createSupabaseServerClient } from "@/lib/database/supabase"
import { PHOTO_CLUB_CONFIG as C, spotsLeft } from "@/lib/photo-club/config"
import { photoClubDataEnvironment } from "@/lib/photo-club/flags"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Photo Club Waitlist - Kolabo Studios Admin",
}

const DAY_LABELS: Record<string, string> = { saturday: "Saturday", sunday: "Sunday", either: "Either" }

type Row = {
  id: string
  full_name: string
  email: string
  phone: string
  preferred_day: string
  referred_by: string | null
  source: string
  status: string
  created_at: string
}

export default async function AdminPhotoClubPage(props: { searchParams?: Promise<{ env?: string }> }) {
  const searchParams = await props.searchParams;
  const current = photoClubDataEnvironment()
  const env = searchParams?.env === "live" || searchParams?.env === "staging" ? searchParams.env : current

  let rows: Row[] = []
  let loadError: string | null = null
  try {
    const supabase = createSupabaseServerClient()
    const { data, error } = await supabase
      .from("photo_club_waitlist")
      .select("id, full_name, email, phone, preferred_day, referred_by, source, status, created_at")
      .eq("environment", env)
      .order("created_at", { ascending: false })
      .limit(500)
    if (error) loadError = "Could not load the waitlist."
    else rows = (data ?? []) as Row[]
  } catch {
    loadError = "The database is not configured for this environment."
  }

  const byDay = rows.reduce<Record<string, number>>((acc, r) => {
    acc[r.preferred_day] = (acc[r.preferred_day] ?? 0) + 1
    return acc
  }, {})
  const referred = rows.filter((r) => r.referred_by).length

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Photo Club waitlist</h1>
          <p className="mt-1 text-sm text-gray-500">
            Kolabo Photo Club only (separate from the Family Membership). Waitlist, no payments.
          </p>
        </div>
        <div className="flex gap-2 text-sm">
          {(["live", "staging"] as const).map((e) => (
            <Link key={e} href={`/admin/photo-club?env=${e}`}
              className={`rounded-md border px-3 py-1.5 ${env === e ? "bg-teal-600 text-white border-teal-600" : "bg-white"}`}>
              {e === "live" ? "Live site" : "Staging"}
            </Link>
          ))}
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <Stat label="On the waitlist" value={String(rows.length)} />
        <Stat label="Spots counter (config)" value={`${spotsLeft()} / ${C.foundingSpotsTotal} left`} />
        <Stat label="Saturday / Sunday / Either" value={`${byDay.saturday ?? 0} / ${byDay.sunday ?? 0} / ${byDay.either ?? 0}`} />
        <Stat label="With a referral" value={String(referred)} />
      </div>
      <p className="mb-4 text-xs text-gray-500">
        The public spots counter comes from <code>foundingSpotsLeft</code> in <code>lib/photo-club/config.ts</code>. It does not change when people join the waitlist.
      </p>

      {loadError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{loadError}</div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border bg-white p-10 text-center text-sm text-gray-500">No sign-ups yet.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-3 py-2">Joined</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Phone</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Club Day</th>
                <th className="px-3 py-2">Referred by</th>
                <th className="px-3 py-2">Source</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="whitespace-nowrap px-3 py-2">{new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                  <td className="px-3 py-2 font-medium">{r.full_name}</td>
                  <td className="whitespace-nowrap px-3 py-2"><a className="underline" href={`tel:${r.phone}`}>{r.phone}</a></td>
                  <td className="px-3 py-2"><a className="underline" href={`mailto:${r.email}`}>{r.email}</a></td>
                  <td className="px-3 py-2">{DAY_LABELS[r.preferred_day] ?? r.preferred_day}</td>
                  <td className="px-3 py-2">{r.referred_by ?? "—"}</td>
                  <td className="px-3 py-2">{r.source}</td>
                  <td className="px-3 py-2">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-gray-900">{value}</p>
    </div>
  )
}
