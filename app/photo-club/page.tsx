import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { KOLABO_CONTACT, PHOTO_CLUB_CONFIG as C, formatUsd, spotsLeft } from "@/lib/photo-club/config"
import { isPhotoClubVisible } from "@/lib/photo-club/flags"
import { PhotoClubWaitlistForm } from "@/components/photo-club/waitlist-form"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Kolabo Photo Club — A new portrait every month",
  description: "One mini photo session every month for a year, for $99. Join the founding waitlist.",
  // Waitlist phase: keep it out of search results until launch is approved.
  robots: { index: false, follow: false },
}

export default function PhotoClubPage({ searchParams }: { searchParams?: { src?: string | string[] } }) {
  if (!isPhotoClubVisible()) notFound()
  const rawSrc = Array.isArray(searchParams?.src) ? searchParams?.src[0] : searchParams?.src
  const source = rawSrc && /^[a-z0-9_-]{1,30}$/i.test(rawSrc) ? rawSrc.toLowerCase() : "direct"

  const left = spotsLeft()
  const full = left === 0
  const price = formatUsd(C.priceCents)

  return (
    <main className="min-h-screen bg-gray-50 pt-20">
      <div className="border-b border-amber-300 bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
        Waitlist only. Enrollment is not open yet and no payment is taken.
      </div>

      {/* Hero */}
      <section className="border-b bg-white px-4 py-12 text-center">
        <div className="mx-auto max-w-2xl">
          <p className="mb-3 text-sm font-medium uppercase tracking-wide text-primary">{C.name}</p>
          <h1 className="mb-4 font-sora text-3xl font-bold sm:text-5xl">A new portrait every month.</h1>
          <p className="text-lg text-muted-foreground">
            Join the club and get one mini photo session every month for a year, on your group&apos;s Club Day.
          </p>
          <p className="mt-6 font-sora text-4xl font-bold">
            {price}
            <span className="text-lg font-medium text-muted-foreground"> / year</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Paid once, when enrollment opens. Nothing to pay today.</p>

          <div className="mx-auto mt-6 max-w-sm rounded-xl border bg-gray-50 p-4" aria-live="polite">
            <p className="text-sm font-semibold uppercase tracking-wide">Founding cohort — {C.foundingSpotsTotal} spots</p>
            <p className="mt-1 text-2xl font-bold text-primary">
              {full ? "Founding cohort is full" : `${left} of ${C.foundingSpotsTotal} spots left`}
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-200" aria-hidden="true">
              <div className="h-full bg-primary" style={{ width: `${((C.foundingSpotsTotal - left) / C.foundingSpotsTotal) * 100}%` }} />
            </div>
            {full && <p className="mt-2 text-xs text-muted-foreground">Join the waitlist to hear about the next group.</p>}
          </div>
        </div>
      </section>

      <section className="px-4 py-10">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_400px]">
          <div className="space-y-6">
            {/* How it works */}
            <div className="rounded-xl border bg-white p-6">
              <h2 className="mb-3 font-sora text-2xl font-bold">How it works</h2>
              <ol className="list-decimal space-y-2 pl-5 text-sm sm:text-base">
                <li>
                  The founding club has {C.foundingSpotsTotal} members in {C.cohortCount} groups of {C.cohortSize}.
                </li>
                <li>Each group has one Club Day every month.</li>
                <li>
                  On your Club Day, you get a mini session of about {C.miniSessionMinutes} minutes, with{" "}
                  {C.editedPhotosIncluded} edited photo included.
                </li>
                <li>That&apos;s {C.miniSessionsPerYear} mini sessions over 12 months, for {price} a year.</li>
              </ol>
            </div>

            {/* Extras */}
            <div className="rounded-xl border bg-white p-6">
              <h2 className="mb-3 font-sora text-2xl font-bold">Extras and rewards</h2>
              <ul className="space-y-2 text-sm sm:text-base">
                <li>
                  <strong>More photos:</strong> extra edited photos are {formatUsd(C.extraEditedPhotoCents)} each.
                </li>
                <li>
                  <strong>Prints and albums:</strong> available at our standard prices.
                </li>
                <li>
                  <strong>Refer a friend:</strong> get a {formatUsd(C.referralCreditCents)} credit toward additional
                  services for each person you refer who joins.
                </li>
                <li>
                  <strong>Perfect attendance:</strong> come to all 12 Club Days and get a free framed print of your
                  favorite photo at the end of the year.
                </li>
              </ul>
            </div>

            {/* Terms summary */}
            <div className="rounded-xl border bg-white p-6">
              <h2 className="mb-3 font-sora text-2xl font-bold">The rules, in plain words</h2>
              <ul className="space-y-3 text-sm sm:text-base">
                <li>
                  <strong>Club Day rule:</strong> your monthly mini session happens only on your group&apos;s Club
                  Day. It can&apos;t be booked on another day.
                </li>
                <li>
                  <strong>No rollover:</strong> if you miss your Club Day, that month&apos;s mini session is lost. It
                  does not carry over to the next month.
                </li>
                <li>
                  <strong>Referral credit:</strong> you get {formatUsd(C.referralCreditCents)} in credit for each
                  person you refer who joins the club. The credit is used toward additional services, like extra
                  photos or prints. It is not cash.
                </li>
                <li>
                  <strong>Payment:</strong> the membership is {price} per year, paid upfront when enrollment opens.
                  Joining the waitlist is free and does not commit you to anything.
                </li>
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                The full terms will be shared before enrollment opens. The Kolabo Photo Club is separate from the
                Kolabo Family Membership.
              </p>
            </div>
          </div>

          {/* Form */}
          <aside id="join" className="h-fit rounded-xl border bg-white p-6 lg:sticky lg:top-24">
            <h2 className="mb-1 font-sora text-xl font-bold">Join the waitlist</h2>
            <p className="mb-4 text-sm text-muted-foreground">Save your interest in a founding spot. We&apos;ll contact you before enrollment opens.</p>
            <PhotoClubWaitlistForm dayOptions={C.cohortDayOptions} source={source} />
            <div className="mt-6 border-t pt-4 text-sm">
              <p className="font-medium">Questions?</p>
              <p>
                Call <a className="underline" href={KOLABO_CONTACT.phoneHref}>{KOLABO_CONTACT.phoneDisplay}</a>
              </p>
              <p>
                Email <a className="underline" href={`mailto:${KOLABO_CONTACT.email}`}>{KOLABO_CONTACT.email}</a>
              </p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  )
}
