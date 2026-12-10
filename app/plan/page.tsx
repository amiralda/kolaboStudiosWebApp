"use client"

import React, { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { SessionPlanner } from "@/components/session-planner"
import { Sparkles } from "lucide-react"

function PlanContent() {
  const searchParams = useSearchParams()

  return (
    <main className="pt-16 min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="bg-white border-b py-12 px-4 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            My Kolabo Session
          </div>
          <h1 className="text-4xl md:text-5xl font-bold font-sora mb-4">
            Your Story.<br />Your Style.<br />Your Session.
          </h1>
          <p className="text-lg text-muted-foreground">
            Create a personalized photography experience before you book.
            No account required — take your concept with you.
          </p>
        </div>
      </section>

      {/* Planner */}
      <section className="py-12 px-4">
        <SessionPlanner initialParams={searchParams} />
      </section>
    </main>
  )
}

export default function PlanPage() {
  return (
    <Suspense fallback={
      <main className="pt-16 min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </main>
    }>
      <PlanContent />
    </Suspense>
  )
}
