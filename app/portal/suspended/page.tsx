import Link from "next/link"
export default function SuspendedPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl border p-10 max-w-md w-full text-center">
        <div className="text-5xl mb-4">🚫</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">Account suspended</h1>
        <p className="text-gray-600 text-sm">Your account has been suspended. Please contact us at <a href="mailto:hello@kolabostudios.com" className="text-teal-600 hover:underline">hello@kolabostudios.com</a> for assistance.</p>
        <Link href="/" className="inline-block mt-6 text-sm text-teal-600 hover:underline">← Back to Kolabo Studios</Link>
      </div>
    </div>
  )
}
