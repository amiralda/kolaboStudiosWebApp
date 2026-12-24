import Link from "next/link"

export default function PendingPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border p-10 max-w-md w-full text-center">
        <div className="text-5xl mb-4">⏳</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">Account created — pending approval</h1>
        <p className="text-gray-600 text-sm leading-relaxed">
          Your account has been submitted. The Kolabo Studios team will review your request and
          send you a confirmation email once it is approved. This usually takes 1–2 business days.
        </p>
        <p className="text-gray-500 text-sm mt-4">
          Questions? Email us at{" "}
          <a href="mailto:hello@kolabostudios.com" className="text-teal-600 hover:underline">
            hello@kolabostudios.com
          </a>
        </p>
        <Link href="/" className="inline-block mt-6 text-sm text-teal-600 hover:underline">
          ← Back to Kolabo Studios
        </Link>
      </div>
    </div>
  )
}
