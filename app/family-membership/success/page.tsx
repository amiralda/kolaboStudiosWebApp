"use client"
import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { CheckCircle, Calendar, Mail, Phone } from "lucide-react"

function SuccessContent() {
  const params = useSearchParams()
  const sessionId = params.get("session_id")
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <main className="pt-24 min-h-screen bg-gray-50 px-4">
      <div className="max-w-2xl mx-auto py-12 text-center">
        <div className="bg-white rounded-2xl shadow-sm border p-8 sm:p-12">
          <div className="flex justify-center mb-6">
            <CheckCircle className="w-16 h-16 text-green-500" />
          </div>
          <h1 className="text-3xl font-bold font-sora mb-3">Welcome to the Family!</h1>
          <p className="text-lg text-muted-foreground mb-8">
            Your deposit has been received. Your Kolabo Family Membership is now active for 2027.
          </p>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-left mb-8 space-y-3">
            <h2 className="font-semibold text-amber-900">What happens next</h2>
            <div className="flex gap-3 text-sm text-amber-800">
              <Mail className="w-4 h-4 mt-0.5 shrink-0" />
              <span>You will receive a confirmation email with your membership details and payment schedule within a few minutes.</span>
            </div>
            <div className="flex gap-3 text-sm text-amber-800">
              <Phone className="w-4 h-4 mt-0.5 shrink-0" />
              <span>Kolabo Studios will contact you within 24 hours to go over your sessions, set up your member account, and answer any questions.</span>
            </div>
            <div className="flex gap-3 text-sm text-amber-800">
              <Calendar className="w-4 h-4 mt-0.5 shrink-0" />
              <span>Your membership is valid January 1 – December 31, 2027. Start planning your sessions any time.</span>
            </div>
          </div>

          {mounted && sessionId && (
            <p className="text-xs text-muted-foreground mb-6">
              Reference: <span className="font-mono">{sessionId.slice(-12).toUpperCase()}</span>
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/booking"
              className="inline-flex items-center justify-center rounded-lg bg-primary text-primary-foreground px-6 py-3 font-semibold hover:bg-primary/90 transition-colors"
            >
              Book Your First Session
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-lg border px-6 py-3 font-semibold hover:bg-gray-50 transition-colors"
            >
              Back to Home
            </Link>
          </div>

          <p className="mt-8 text-sm text-muted-foreground">
            Questions? Email us at{" "}
            <a href="mailto:hello@kolabostudios.com" className="text-primary hover:underline">
              hello@kolabostudios.com
            </a>{" "}
            or text{" "}
            <a href="sms:+18565955203" className="text-primary hover:underline">
              (856) 595-5203
            </a>
            .
          </p>
        </div>
      </div>
    </main>
  )
}

export default function MembershipSuccessPage() {
  return (
    <Suspense fallback={
      <main className="pt-24 min-h-screen bg-gray-50 px-4 flex items-center justify-center">
        <div className="text-muted-foreground">Loading…</div>
      </main>
    }>
      <SuccessContent />
    </Suspense>
  )
}
