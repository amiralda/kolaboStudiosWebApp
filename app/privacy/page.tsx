import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Privacy Policy — Kolabo Studios",
  description: "How Kolabo Studios collects, uses and protects your personal information.",
}

export default function PrivacyPage() {
  return (
    <main className="pt-8 pb-20 px-4 max-w-3xl mx-auto min-h-screen">
      <div className="mb-8">
        <Link href="/" className="text-teal-600 hover:underline text-sm">← Back to home</Link>
      </div>

      <h1 className="text-3xl font-bold font-sora mb-2">Privacy Policy</h1>
      <p className="text-gray-500 text-sm mb-10">Last updated: January 1, 2027</p>

      <div className="prose prose-gray max-w-none space-y-8">

        <section>
          <h2 className="text-xl font-semibold mb-3">1. Who we are</h2>
          <p className="text-gray-700 leading-relaxed">
            Kolabo Studios (trading as Kolabo Services LLC) is a professional photography studio based in Glassboro,
            New Jersey. We operate the website <strong>kolabostudios.com</strong>. Questions about this policy can be
            sent to <a href="mailto:hello@kolabostudios.com" className="text-teal-600 hover:underline">hello@kolabostudios.com</a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">2. What we collect and why</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Booking requests</h3>
              <p className="text-gray-700 leading-relaxed">
                When you submit a booking request we collect your full name, phone number, email address, the
                service you selected, your preferred date, start time and location, and any additional notes
                you provide. We use this information solely to respond to your request, prepare an estimate
                and coordinate your photography session.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Portal accounts</h3>
              <p className="text-gray-700 leading-relaxed">
                If you create a portal account (as a customer, photographer or retoucher) we collect your
                first name, last name, email address, phone number (optional) and a hashed password. Your
                password is never stored in readable form. Portal accounts are approved by the studio before
                access is granted.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Photographs and galleries</h3>
              <p className="text-gray-700 leading-relaxed">
                Photographs taken during your session are stored securely and made available to you through
                a private gallery link. Gallery access is provided for 364 days from the delivery date, after
                which photos are moved to a private archive accessible only to Kolabo Studios staff. Archived
                photos are not deleted without notice.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Sarah chat</h3>
              <p className="text-gray-700 leading-relaxed">
                Messages you send to the on-site Sarah assistant are processed to generate a response. Chat
                history is stored in your browser session only and is not permanently retained on our servers
                after the conversation ends.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Family Membership enrollment and waitlist</h3>
              <p className="text-gray-700 leading-relaxed">
                If you join the Family Membership waitlist or enroll in a plan we collect your name, email
                address, phone number (optional) and your plan preferences (household size and chosen plan).
                We use this to contact you about your enrollment and to administer your membership.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Photo Club waitlist</h3>
              <p className="text-gray-700 leading-relaxed">
                If you join the Photo Club waitlist we collect your name, email address and optionally your
                phone number. We use this only to notify you when Photo Club enrollment opens.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Retouching orders</h3>
              <p className="text-gray-700 leading-relaxed">
                If you place a retouching order you upload photos to our secure platform. These photos are
                used solely to fulfill your order and are not shared with third parties.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Contact form</h3>
              <p className="text-gray-700 leading-relaxed">
                Messages sent through our contact form include your name, email address, phone number
                (optional) and your message. We use this to respond to your inquiry.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Payments</h3>
              <p className="text-gray-700 leading-relaxed">
                Payments are processed by <strong>Stripe</strong>. Kolabo Studios does not store your card
                number, expiry date or CVV. When you pay, your payment data is transmitted directly to
                Stripe under their{" "}
                <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:underline">
                  privacy policy
                </a>. We receive a payment confirmation and the last four digits of your card for reference.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900 mb-1">Analytics</h3>
              <p className="text-gray-700 leading-relaxed">
                We use <strong>Vercel Analytics</strong>, a privacy-first analytics tool. It collects
                anonymous page-view data (page URL, referrer, country, device type). It does <strong>not</strong>{" "}
                use cookies, does not track you across websites and does not store your IP address or any
                personal identifier. No consent banner is required for this tool.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">3. How we store and protect your data</h2>
          <p className="text-gray-700 leading-relaxed">
            Your data is stored in a Supabase database with row-level security enabled. All connections
            use HTTPS. Passwords are hashed using a secure algorithm and are never readable by staff.
            Session tokens are signed and expire automatically. We do not sell, rent or share your personal
            information with third parties except as described in this policy or as required by law.
            Processors we use include:
          </p>
          <ul className="list-disc pl-6 mt-3 space-y-1 text-gray-700">
            <li><strong>Stripe</strong> — payment processing</li>
            <li><strong>Resend</strong> — transactional email delivery</li>
            <li><strong>Vercel</strong> — website hosting and anonymous page-view analytics</li>
            <li><strong>Google Drive</strong> — secure client photo archive</li>
            <li><strong>Upstash</strong> — security rate limiting (processes IP addresses to prevent abuse; no personal data is stored beyond the rate-limit window)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">4. How long we keep your data</h2>
          <p className="text-gray-700 leading-relaxed">
            Booking inquiries and contact messages are kept for the duration of our business relationship
            and up to three years thereafter for accounting purposes. Client gallery access is provided for
            364 days from delivery; galleries are then moved to a private archive. Portal account data is
            kept while your account is active. You may request deletion at any time (see Section 6).
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">5. Cookies</h2>
          <p className="text-gray-700 leading-relaxed">
            Our website sets functional cookies when you log in to your portal account or when staff sign
            in to the admin area. These cookies are strictly necessary for authentication and contain no
            personal information — only encrypted session identifiers. No advertising or tracking cookies
            are used.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">6. Your rights</h2>
          <p className="text-gray-700 leading-relaxed">
            You may request access to, correction of, or deletion of your personal data at any time by
            contacting us at{" "}
            <a href="mailto:hello@kolabostudios.com" className="text-teal-600 hover:underline">
              hello@kolabostudios.com
            </a>. We will respond within 30 days.
          </p>
          <p className="text-gray-700 leading-relaxed mt-3">
            If a data breach affects your personal information, we will notify you as required by New
            Jersey law.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">7. Changes to this policy</h2>
          <p className="text-gray-700 leading-relaxed">
            We may update this policy as our services evolve. The date at the top of this page reflects
            the most recent revision. Continued use of our website after a change constitutes acceptance
            of the updated policy.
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
          <Link href="/terms" className="hover:underline">Terms of Service</Link>
          <Link href="/" className="hover:underline">Home</Link>
        </div>

      </div>
    </main>
  )
}
