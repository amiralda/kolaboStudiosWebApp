"use client"

import React from "react"
import Image from "next/image"
import Link from "next/link"
import { SERVICE_CATEGORIES, type ServiceCategory } from "@/lib/services-data"
import { Button } from "@/components/ui/button"
import { ArrowRight, Sparkles } from "lucide-react"

const categories = Object.entries(SERVICE_CATEGORIES) as [
  ServiceCategory,
  { label: string; description: string; heroImage: string }
][]

export function SessionSelector() {
  const [selected, setSelected] = React.useState<ServiceCategory | null>(null)

  const planUrl = selected ? `/plan?cat=${selected}` : "/plan"

  return (
    <section className="py-20 px-4 bg-white">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            Start Here
          </div>
          <h2 className="text-3xl md:text-5xl font-bold font-sora mb-4">
            Your Story. Your Style. Your Session.
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Start creating a photography experience that reflects who you are.
            Choose your session type to begin.
          </p>
        </div>

        {/* Category cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-10">
          {categories.map(([key, cat]) => (
            <button
              key={key}
              onClick={() => setSelected(selected === key ? null : key)}
              className={`group relative rounded-2xl overflow-hidden aspect-[3/4] border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                selected === key
                  ? "border-primary ring-2 ring-primary/20 scale-[1.02]"
                  : "border-transparent hover:border-primary/40 hover:scale-[1.01]"
              }`}
            >
              <Image
                src={cat.heroImage}
                alt={cat.label}
                fill
                className="object-cover transition-transform group-hover:scale-105"
                sizes="(max-width: 768px) 50vw, 20vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

              {selected === key && (
                <div className="absolute inset-0 bg-primary/20" />
              )}

              <div className="absolute bottom-0 left-0 right-0 p-3 text-left">
                <p className="text-white font-semibold text-sm leading-tight">{cat.label}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Selected state preview */}
        {selected && (
          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 mb-8 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0">
              <Image
                src={SERVICE_CATEGORIES[selected].heroImage}
                alt={SERVICE_CATEGORIES[selected].label}
                fill
                className="object-cover"
                sizes="64px"
              />
            </div>
            <div className="flex-1">
              <p className="font-semibold">{SERVICE_CATEGORIES[selected].label} Photography</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                {SERVICE_CATEGORIES[selected].description}
              </p>
            </div>
            <Button asChild size="sm" className="shrink-0">
              <Link href={planUrl}>
                Continue <ArrowRight className="ml-1.5 w-4 h-4" />
              </Link>
            </Button>
          </div>
        )}

        {/* CTA row */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg" className="text-base px-8">
            <Link href={planUrl}>
              <Sparkles className="mr-2 w-5 h-5" />
              Plan My Session
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="text-base px-8">
            <Link href="/contact">Request a Consultation</Link>
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          No account required · Build your concept, then decide
        </p>
      </div>
    </section>
  )
}
