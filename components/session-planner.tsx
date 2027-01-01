"use client"

import React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  SERVICES,
  SERVICE_CATEGORIES,
  VISUAL_STYLES,
  SESSION_ENVIRONMENTS,
  type ServiceCategory,
  type VisualStyle,
  type SessionEnvironment,
} from "@/lib/services-data"
import { galleryData } from "@/lib/gallery-data"
import { Button } from "@/components/ui/button"
import {
  ChevronRight,
  ChevronLeft,
  Heart,
  Share2,
  Download,
  Calendar,
  Sparkles,
  Check,
  Camera,
  Star,
  MessageCircle,
} from "lucide-react"
import {
  trackSessionPlanStarted,
  trackSessionPlanCompleted,
  trackSessionPlanSaved,
  trackSessionPlanShared,
  trackSessionTypeSelected,
  trackStyleSelected,
} from "@/lib/analytics"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SessionPlan {
  category: ServiceCategory | null
  style: VisualStyle | null
  environment: SessionEnvironment | null
  favoritePhotoIds: string[]
  creativeNotes: string
}

type Step = "category" | "style" | "environment" | "gallery" | "summary"

const STEPS: Step[] = ["category", "style", "environment", "gallery", "summary"]

function stepLabel(step: Step) {
  switch (step) {
    case "category":    return "Session Type"
    case "style":       return "Visual Style"
    case "environment": return "Setting"
    case "gallery":     return "Inspirations"
    case "summary":     return "Your Concept"
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const STORAGE_KEY = "kolabo_session_plan"

function savePlan(plan: SessionPlan) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plan))
  } catch { /* unavailable in private mode or when storage is full */ }
}

function loadPlan(): SessionPlan | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function buildShareUrl(plan: SessionPlan) {
  const params = new URLSearchParams()
  if (plan.category)    params.set("cat", plan.category)
  if (plan.style)       params.set("style", plan.style)
  if (plan.environment) params.set("env", plan.environment)
  if (plan.favoritePhotoIds.length) params.set("photos", plan.favoritePhotoIds.join(","))
  return `${window.location.origin}/plan?${params.toString()}`
}

function parsePlanFromParams(params: URLSearchParams): Partial<SessionPlan> {
  const categories = Object.keys(SERVICE_CATEGORIES) as ServiceCategory[]
  const styles = Object.keys(VISUAL_STYLES) as VisualStyle[]
  const envs = Object.keys(SESSION_ENVIRONMENTS) as SessionEnvironment[]
  return {
    category:    categories.includes(params.get("cat") as ServiceCategory) ? (params.get("cat") as ServiceCategory) : null,
    style:       styles.includes(params.get("style") as VisualStyle) ? (params.get("style") as VisualStyle) : null,
    environment: envs.includes(params.get("env") as SessionEnvironment) ? (params.get("env") as SessionEnvironment) : null,
    favoritePhotoIds: params.get("photos")?.split(",").filter(Boolean) ?? [],
  }
}

// All photos across all gallery categories
function getAllPhotos() {
  return Object.values(galleryData).flatMap((cat) => cat.photos)
}

// ---------------------------------------------------------------------------
// Step components
// ---------------------------------------------------------------------------

function CategoryStep({ value, onChange }: { value: ServiceCategory | null; onChange: (v: ServiceCategory) => void }) {
  const categories = Object.entries(SERVICE_CATEGORIES) as [ServiceCategory, { label: string; description: string; heroImage: string }][]
  return (
    <div>
      <h2 className="text-2xl font-bold font-sora mb-2">What are you capturing?</h2>
      <p className="text-muted-foreground mb-8">Choose the type of session you're envisioning.</p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {categories.map(([key, cat]) => (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={`relative group rounded-2xl overflow-hidden aspect-[4/3] border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              value === key ? "border-primary ring-2 ring-primary/30" : "border-transparent hover:border-primary/40"
            }`}
          >
            <Image
              src={cat.heroImage}
              alt={cat.label}
              fill
              className="object-cover transition-transform group-hover:scale-105"
              sizes="(max-width: 768px) 50vw, 33vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            {value === key && (
              <div className="absolute top-3 right-3 bg-primary text-white rounded-full p-1">
                <Check className="w-4 h-4" />
              </div>
            )}
            <div className="absolute bottom-0 left-0 right-0 p-4 text-left">
              <p className="text-white font-semibold text-sm">{cat.label}</p>
              <p className="text-white/70 text-xs mt-0.5">{cat.description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

function StyleStep({ value, onChange }: { value: VisualStyle | null; onChange: (v: VisualStyle) => void }) {
  const styles = Object.entries(VISUAL_STYLES) as [VisualStyle, { label: string; description: string; keywords: string[] }][]
  const styleImages: Record<VisualStyle, string> = {
    timeless:  "/gallery/featured/hero (1).jpg",
    editorial: "/gallery/featured/hero (3).jpg",
    natural:   "/gallery/featured/hero (8).jpg",
    cinematic: "/gallery/featured/hero (9).jpg",
  }
  return (
    <div>
      <h2 className="text-2xl font-bold font-sora mb-2">Choose your visual style</h2>
      <p className="text-muted-foreground mb-8">This shapes the mood, lighting and editing of your session.</p>
      <div className="grid grid-cols-2 gap-4">
        {styles.map(([key, style]) => (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={`relative group rounded-2xl overflow-hidden border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              value === key ? "border-primary ring-2 ring-primary/30" : "border-transparent hover:border-primary/40"
            }`}
          >
            <div className="relative aspect-[3/2]">
              <Image
                src={styleImages[key]}
                alt={style.label}
                fill
                className="object-cover transition-transform group-hover:scale-105"
                sizes="(max-width: 768px) 50vw, 33vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
              {value === key && (
                <div className="absolute top-3 right-3 bg-primary text-white rounded-full p-1">
                  <Check className="w-4 h-4" />
                </div>
              )}
            </div>
            <div className="p-4 text-left">
              <p className="font-semibold mb-1">{style.label}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{style.description}</p>
              <div className="flex flex-wrap gap-1 mt-2">
                {style.keywords.map((kw) => (
                  <span key={kw} className="text-xs bg-primary/10 text-primary rounded-full px-2 py-0.5">{kw}</span>
                ))}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

function EnvironmentStep({ value, onChange }: { value: SessionEnvironment | null; onChange: (v: SessionEnvironment) => void }) {
  const environments = Object.entries(SESSION_ENVIRONMENTS) as [SessionEnvironment, { label: string; description: string }][]
  const envImages: Record<SessionEnvironment, string> = {
    outdoor:          "/gallery/featured/hero (10).jpg",
    studio:           "/gallery/featured/hero (12).jpg",
    "client-location": "/gallery/featured/hero (13).jpg",
  }
  return (
    <div>
      <h2 className="text-2xl font-bold font-sora mb-2">Where would you like to shoot?</h2>
      <p className="text-muted-foreground mb-8">The setting shapes the entire feel of your photographs.</p>
      <div className="flex flex-col gap-4">
        {environments.map(([key, env]) => (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={`relative group rounded-2xl overflow-hidden border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary flex items-stretch ${
              value === key ? "border-primary ring-2 ring-primary/30" : "border-gray-200 hover:border-primary/40"
            }`}
          >
            <div className="relative w-32 h-24 shrink-0">
              <Image
                src={envImages[key]}
                alt={env.label}
                fill
                className="object-cover rounded-l-xl"
                sizes="128px"
              />
            </div>
            <div className="flex-1 p-4 text-left flex items-center gap-4">
              <div className="flex-1">
                <p className="font-semibold">{env.label}</p>
                <p className="text-sm text-muted-foreground mt-0.5">{env.description}</p>
              </div>
              {value === key && (
                <div className="bg-primary text-white rounded-full p-1 shrink-0">
                  <Check className="w-4 h-4" />
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

function GalleryStep({
  favorites,
  onToggle,
}: {
  favorites: string[]
  onToggle: (id: string) => void
}) {
  const photos = getAllPhotos().slice(0, 24) // Show up to 24 for selection
  return (
    <div>
      <h2 className="text-2xl font-bold font-sora mb-2">Pick your inspirations</h2>
      <p className="text-muted-foreground mb-2">
        Select photos that speak to you — these help us understand your vision.
      </p>
      <p className="text-sm text-primary mb-6">
        {favorites.length === 0
          ? "Tap photos to add them to your concept"
          : `${favorites.length} photo${favorites.length !== 1 ? "s" : ""} selected`}
      </p>
      <div className="grid grid-cols-3 gap-2">
        {photos.map((photo) => {
          const isFav = favorites.includes(photo.id)
          return (
            <button
              key={photo.id}
              onClick={() => onToggle(photo.id)}
              className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isFav ? "border-primary" : "border-transparent"
              }`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 33vw, 20vw"
              />
              <div className={`absolute inset-0 transition-opacity ${isFav ? "bg-primary/30" : "bg-black/0 hover:bg-black/20"}`} />
              {isFav && (
                <div className="absolute top-2 right-2 bg-primary text-white rounded-full p-1">
                  <Heart className="w-3 h-3 fill-white" />
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function SummaryStep({
  plan,
  onEdit,
}: {
  plan: SessionPlan
  onEdit: (step: Step) => void
}) {
  const [copied, setCopied] = React.useState(false)
  const [notesSaved, setNotesSaved] = React.useState(false)
  const [notes, setNotes] = React.useState(plan.creativeNotes)

  // Find matching service (cheapest in category)
  const categoryServices = SERVICES.filter((s) => s.category === plan.category)
  const baseService = categoryServices[0]
  const allPhotos = getAllPhotos()
  const favPhotos = allPhotos.filter((p) => plan.favoritePhotoIds.includes(p.id)).slice(0, 6)

  const categoryInfo = plan.category ? SERVICE_CATEGORIES[plan.category] : null
  const styleInfo = plan.style ? VISUAL_STYLES[plan.style] : null
  const envInfo = plan.environment ? SESSION_ENVIRONMENTS[plan.environment] : null

  const sessionName = [
    categoryInfo?.label,
    styleInfo ? `· ${styleInfo.label} Style` : null,
  ]
    .filter(Boolean)
    .join(" ")

  async function handleShare() {
    const url = buildShareUrl(plan)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      trackSessionPlanShared('clipboard')
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard access denied or unavailable */ }
  }

  function handleWhatsApp() {
    const url = buildShareUrl(plan)
    const text = encodeURIComponent(`Check out my Kolabo Studios session concept: ${url}`)
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer')
    trackSessionPlanShared('whatsapp')
  }

  function handlePrint() {
    window.print()
  }

  function handleSaveNotes() {
    savePlan({ ...plan, creativeNotes: notes })
    setNotesSaved(true)
    trackSessionPlanSaved()
    setTimeout(() => setNotesSaved(false), 2000)
  }

  const bookingUrl = `/booking${baseService ? `?service=${baseService.key}` : ""}`

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <div className="bg-primary/10 rounded-full p-2">
          <Sparkles className="w-6 h-6 text-primary" />
        </div>
        <h2 className="text-2xl font-bold font-sora">Your Session Concept</h2>
      </div>
      <p className="text-muted-foreground mb-8">
        Here's what your personalized Kolabo Studios session looks like. Everything is a starting point — we'll refine it together.
      </p>

      {/* Concept card */}
      <div className="bg-white border rounded-2xl shadow-sm overflow-hidden mb-6 print:shadow-none">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-5 border-b">
          <div className="flex items-center gap-2 mb-1">
            <Star className="w-4 h-4 text-primary fill-primary" />
            <span className="text-xs uppercase tracking-widest text-primary font-medium">My Kolabo Session</span>
          </div>
          <h3 className="text-xl font-bold font-sora">{sessionName || "Custom Session"}</h3>
        </div>

        {/* Details grid */}
        <div className="p-6 grid gap-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            {categoryInfo && (
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Session Type</p>
                <p className="font-medium">{categoryInfo.label}</p>
                <button
                  onClick={() => onEdit("category")}
                  className="text-xs text-primary underline underline-offset-2 mt-0.5"
                >
                  Change
                </button>
              </div>
            )}
            {styleInfo && (
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Visual Style</p>
                <p className="font-medium">{styleInfo.label}</p>
                <button
                  onClick={() => onEdit("style")}
                  className="text-xs text-primary underline underline-offset-2 mt-0.5"
                >
                  Change
                </button>
              </div>
            )}
            {envInfo && (
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Setting</p>
                <p className="font-medium">{envInfo.label}</p>
                <button
                  onClick={() => onEdit("environment")}
                  className="text-xs text-primary underline underline-offset-2 mt-0.5"
                >
                  Change
                </button>
              </div>
            )}
            {baseService && (
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Session Duration</p>
                <p className="font-medium">{baseService.durationHours}h (starting)</p>
              </div>
            )}
          </div>

          {/* Inspiration photos */}
          {favPhotos.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Your Inspirations</p>
              <div className="flex gap-2 flex-wrap">
                {favPhotos.map((p) => (
                  <div key={p.id} className="relative w-16 h-16 rounded-lg overflow-hidden shrink-0">
                    <Image src={p.src} alt={p.alt} fill className="object-cover" sizes="64px" />
                  </div>
                ))}
                {plan.favoritePhotoIds.length > 6 && (
                  <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center text-xs text-muted-foreground shrink-0">
                    +{plan.favoritePhotoIds.length - 6} more
                  </div>
                )}
              </div>
              <button
                onClick={() => onEdit("gallery")}
                className="text-xs text-primary underline underline-offset-2 mt-1"
              >
                Edit inspirations
              </button>
            </div>
          )}

          {/* Pricing estimate */}
          {baseService && (
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Pricing Estimate</p>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Starting price</span>
                  <span className="font-medium">${baseService.priceUsd.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">60% deposit to book</span>
                  <span className="font-semibold text-primary">${baseService.depositUsd.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Balance at session</span>
                  <span>${(baseService.priceUsd - baseService.depositUsd).toLocaleString()}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-3 italic">
                This is an estimate. Final pricing is confirmed at booking based on your specific requirements.
              </p>
            </div>
          )}

          {/* Creative notes */}
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">
              Creative Notes (optional)
            </label>
            <textarea
              className="w-full border rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
              rows={3}
              placeholder="Special moments to capture, locations you love, specific requests…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <button
              onClick={handleSaveNotes}
              className="text-xs text-primary underline underline-offset-2 mt-1"
            >
              {notesSaved ? "Saved ✓" : "Save notes"}
            </button>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <Button asChild size="lg" className="flex-1">
          <Link href={bookingUrl}>
            <Calendar className="w-4 h-4 mr-2" />
            Request This Session
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="flex-1">
          <Link href="/contact">Request a Consultation</Link>
        </Button>
      </div>

      <div className="flex gap-3">
        <Button variant="ghost" size="sm" onClick={handleShare} className="flex-1">
          <Share2 className="w-4 h-4 mr-2" />
          {copied ? "Link copied!" : "Share concept"}
        </Button>
        <Button variant="ghost" size="sm" onClick={handleWhatsApp} className="flex-1">
          <MessageCircle className="w-4 h-4 mr-2" />
          WhatsApp
        </Button>
        <Button variant="ghost" size="sm" onClick={handlePrint} className="flex-1">
          <Download className="w-4 h-4 mr-2" />
          Save as PDF
        </Button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main planner
// ---------------------------------------------------------------------------

interface SessionPlannerProps {
  initialParams?: URLSearchParams
}

export function SessionPlanner({ initialParams }: SessionPlannerProps) {
  const [currentStep, setCurrentStep] = React.useState<Step>("category")
  const hasTrackedStart = React.useRef(false)

  const [plan, setPlan] = React.useState<SessionPlan>(() => {
    const saved = typeof window !== "undefined" ? loadPlan() : null
    const fromParams = initialParams ? parsePlanFromParams(initialParams) : {}
    return {
      category: fromParams.category ?? saved?.category ?? null,
      style: fromParams.style ?? saved?.style ?? null,
      environment: fromParams.environment ?? saved?.environment ?? null,
      favoritePhotoIds: fromParams.favoritePhotoIds ?? saved?.favoritePhotoIds ?? [],
      creativeNotes: saved?.creativeNotes ?? "",
    }
  })

  React.useEffect(() => {
    if (!hasTrackedStart.current) {
      hasTrackedStart.current = true
      trackSessionPlanStarted()
    }
  }, [])

  React.useEffect(() => {
    if (currentStep === "summary") {
      trackSessionPlanCompleted(plan.category, plan.style, plan.favoritePhotoIds.length)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep])

  function update<K extends keyof SessionPlan>(key: K, value: SessionPlan[K]) {
    setPlan((prev) => {
      const next = { ...prev, [key]: value }
      savePlan(next)
      if (key === "category" && value) trackSessionTypeSelected(String(value))
      if (key === "style" && value) trackStyleSelected(String(value))
      return next
    })
  }

  function toggleFavorite(id: string) {
    setPlan((prev) => {
      const next = prev.favoritePhotoIds.includes(id)
        ? prev.favoritePhotoIds.filter((x) => x !== id)
        : [...prev.favoritePhotoIds, id]
      const updated = { ...prev, favoritePhotoIds: next }
      savePlan(updated)
      return updated
    })
  }

  function advance() {
    const idx = STEPS.indexOf(currentStep)
    if (idx < STEPS.length - 1) setCurrentStep(STEPS[idx + 1])
  }

  function back() {
    const idx = STEPS.indexOf(currentStep)
    if (idx > 0) setCurrentStep(STEPS[idx - 1])
  }

  const stepIndex = STEPS.indexOf(currentStep)
  const isSummary = currentStep === "summary"
  const canAdvance =
    (currentStep === "category" && plan.category != null) ||
    (currentStep === "style" && plan.style != null) ||
    (currentStep === "environment" && plan.environment != null) ||
    currentStep === "gallery"

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress */}
      <div className="mb-8">
        <div className="flex gap-2 mb-3">
          {STEPS.map((step, i) => (
            <div
              key={step}
              className={`h-1 flex-1 rounded-full transition-all ${
                i <= stepIndex ? "bg-primary" : "bg-gray-200"
              }`}
            />
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>
            Step {stepIndex + 1} of {STEPS.length}: {stepLabel(currentStep)}
          </span>
          <button
            onClick={() => setCurrentStep("summary")}
            className="text-primary underline underline-offset-2"
          >
            Preview concept
          </button>
        </div>
      </div>

      {/* Step content */}
      <div className="min-h-[400px]">
        {currentStep === "category" && (
          <CategoryStep value={plan.category} onChange={(v) => update("category", v)} />
        )}
        {currentStep === "style" && (
          <StyleStep value={plan.style} onChange={(v) => update("style", v)} />
        )}
        {currentStep === "environment" && (
          <EnvironmentStep value={plan.environment} onChange={(v) => update("environment", v)} />
        )}
        {currentStep === "gallery" && (
          <GalleryStep favorites={plan.favoritePhotoIds} onToggle={toggleFavorite} />
        )}
        {currentStep === "summary" && (
          <SummaryStep plan={plan} onEdit={setCurrentStep} />
        )}
      </div>

      {/* Navigation */}
      {!isSummary && (
        <div className="flex gap-3 mt-8 pt-6 border-t">
          <Button
            variant="outline"
            onClick={back}
            disabled={stepIndex === 0}
            className="flex items-center gap-2"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </Button>
          <Button
            onClick={advance}
            disabled={!canAdvance}
            className="flex-1"
          >
            {currentStep === "gallery" ? (
              <>
                See My Concept <Sparkles className="ml-2 w-4 h-4" />
              </>
            ) : (
              <>
                Continue <ChevronRight className="ml-2 w-4 h-4" />
              </>
            )}
          </Button>
        </div>
      )}

      {currentStep === "gallery" && plan.favoritePhotoIds.length === 0 && (
        <p className="text-xs text-muted-foreground text-center mt-3">
          You can skip this step — inspirations are optional.
        </p>
      )}

      {/* Camera icon hint at bottom */}
      {!isSummary && (
        <div className="flex items-center justify-center gap-2 mt-4 text-xs text-muted-foreground">
          <Camera className="w-3.5 h-3.5" />
          <span>Your concept is saved automatically as you build it.</span>
        </div>
      )}
    </div>
  )
}
