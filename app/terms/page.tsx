import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Terms of Service — Kolabo Studios",
  description: "Terms and conditions for Kolabo Studios photography services, booking policy, and Family Membership.",
}

export default function TermsPage() {
  return (
    <main className="pt-8 pb-20 px-4 max-w-3xl mx-auto min-h-screen">
      <div className="mb-8">
        <Link href="/" className="text-teal-600 hover:underline text-sm">← Back to home</Link>
      </div>

      <h1 className="text-3xl font-bold font-sora mb-2">Terms of Service</h1>
      <p className="text-gray-500 text-sm mb-10">Last updated: December 24, 2026</p>

      <div className="prose prose-gray max-w-none space-y-8">

        <section>
          <h2 className="text-xl font-semibold mb-3">1. About these terms</h2>
          <p className="text-gray-700 leading-relaxed">
            These terms govern your use of Kolabo Studios services (photography sessions, retouching, Family
            Membership) and the website <strong>kolabostudios.com</strong>, operated by Kolabo Services LLC,
            Glassboro, New Jersey. By booking a service or using the website you accept these terms.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">2. Booking policy</h2>
          <div className="space-y-3 text-gray-700 leading-relaxed">
            <p>
              Submitting a booking request does not confirm a session. The studio reviews each request and
              replies within 24–48 hours with an estimate.
            </p>
            <p>
              <strong>Deposit.</strong> A 60% non-refundable deposit, calculated on the agreed session
              price, is required to hold your date. The deposit is paid by Zelle to 856-595-5203 (payee:
              Kolabo Services LLC). Your session date is only locked once the deposit is received and
              confirmed by the studio.
            </p>
            <p>
              <strong>Balance.</strong> The remaining balance (40%) is due on the day of your session,
              before it begins.
            </p>
            <p>
              <strong>Cancellation.</strong> If you cancel or do not show up, Kolabo Studios retains
              whichever is larger: (a) the deposit already paid, or (b) the full price of any sessions
              already delivered at the catalog rate. Any amount you paid above that figure will be
              refunded within 10 business days.
            </p>
            <p>
              <strong>Rescheduling.</strong> You may reschedule once at no extra charge, subject to
              studio availability, provided you notify us at least 48 hours before your session. The
              deposit transfers to the new date.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">3. Family Membership</h2>
          <div className="space-y-3 text-gray-700 leading-relaxed">
            <p>
              <strong>Term.</strong> Every Family Membership plan runs on a fixed calendar year ending
              December 31. Unused sessions do not carry over past December 31; they expire on that date
              regardless of when the plan was purchased.
            </p>
            <p>
              <strong>Deposit.</strong> The enrollment deposit for a Family Membership plan is
              non-refundable once paid.
            </p>
            <p>
              <strong>Sessions.</strong> Session credits included in a plan must be used before December
              31 of the membership year. Sessions not scheduled and completed by December 31 are forfeited
              with no refund or rollover.
            </p>
            <p>
              <strong>Cancellation.</strong> If a member cancels mid-year, Kolabo Studios retains
              whichever is larger: (a) the non-refundable enrollment deposit, or (b) the full catalog
              price of all sessions already used (at the standard rate without membership discount). Any
              amount paid above that figure will be refunded pro-rata.
            </p>
            <p>
              <strong>Waitlist.</strong> Joining the waitlist does not create a contract and does not
              require payment. Waitlist members are notified when enrollment opens; a plan is confirmed
              only after enrollment payment is received.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">4. Photo delivery and intellectual property</h2>
          <div className="space-y-3 text-gray-700 leading-relaxed">
            <p>
              Edited photographs are delivered digitally. Kolabo Studios retains the copyright in all
              photographs taken. You receive a personal-use license to print, share and display the
              photos for non-commercial purposes.
            </p>
            <p>
              Gallery access is provided for 364 days from the delivery date. After that period photos
              are moved to a private archive; access requires a request to the studio.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">5. Retouching services</h2>
          <p className="text-gray-700 leading-relaxed">
            Retouching orders are accepted subject to availability. Pricing shown on the website is
            current at the time of display; confirmed pricing is included in your order summary before
            you confirm. Rush delivery fees apply as stated at checkout. The studio will not retouch
            photos that depict minors in inappropriate contexts or that require fraudulent alteration
            of identity documents.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">6. Limitation of liability</h2>
          <p className="text-gray-700 leading-relaxed">
            In the unlikely event of equipment failure, illness or circumstances beyond the studio's
            control that prevent a session from taking place, our liability is limited to a full refund
            of any amounts paid. We are not liable for indirect or consequential losses.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">7. Changes to these terms</h2>
          <p className="text-gray-700 leading-relaxed">
            We may update these terms as our services evolve. The date at the top of this page reflects
            the most recent revision. Terms in effect at the time of your booking apply to that booking.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">8. Contact</h2>
          <p className="text-gray-700 leading-relaxed">
            Kolabo Studios / Kolabo Services LLC<br />
            Glassboro, New Jersey<br />
            <a href="mailto:hello@kolabostudios.com" className="text-teal-600 hover:underline">
              hello@kolabostudios.com
            </a>
          </p>
        </section>

        <div className="border-t pt-6 flex gap-6 text-sm text-gray-500">
          <Link href="/privacy" className="hover:underline">Privacy Policy</Link>
          <Link href="/" className="hover:underline">Home</Link>
        </div>

        <div className="border-t pt-6">
          <p className="text-xs text-gray-400 italic">
            ⚠️ Flag for professional review before paid enrollment opens: Sections 3 and 6 contain
            cancellation, forfeiture and liability clauses that should be reviewed by a qualified
            attorney for compliance with applicable New Jersey consumer protection law before paid
            Family Membership enrollment is activated.
          </p>
        </div>
      </div>
    </main>
  )
}
