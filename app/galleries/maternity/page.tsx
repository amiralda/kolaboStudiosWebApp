import { GalleryHero } from '@/components/gallery-hero'
import { InfinitePhotoGrid } from '@/components/infinite-photo-grid'
import { galleryData } from '@/lib/gallery-data'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Sparkles, CalendarCheck } from 'lucide-react'

export const metadata = {
  title: 'Maternity Photography - Kolabo Studios',
  description: 'Documenting the beautiful journey of motherhood with grace and artistry. Professional maternity photography in South Jersey.',
}

export default function MaternityPage() {
  const category = galleryData.maternity

  if (!category) {
    notFound()
  }

  return (
    <div className="pt-16 min-h-screen">
      <GalleryHero
        title={category.title}
        description={category.description}
        heroImage={category.heroImage}
      />

      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
              Pregnancy is a beautiful, transformative time that deserves to be celebrated and remembered.
              Our maternity sessions capture the glow, anticipation, and love that surrounds this special
              chapter in your family&apos;s story.
            </p>
            {category.photos.length > 0 && (
              <p className="text-sm text-muted-foreground mt-4">
                {category.photos.length} photos in this gallery
              </p>
            )}
          </div>

          <InfinitePhotoGrid photos={category.photos} category="maternity" />
        </div>
      </section>

      <section className="py-16 px-4 bg-muted/30 text-center">
        <div className="max-w-2xl mx-auto space-y-4">
          <h2 className="text-2xl font-bold font-sora">Plan Your Maternity Session</h2>
          <p className="text-muted-foreground">Personalize your maternity session experience, or request a booking.</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button asChild>
              <Link href="/plan?cat=maternity">
                <Sparkles className="w-4 h-4 mr-2" />Plan My Maternity Session
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/booking?service=maternity-2h">
                <CalendarCheck className="w-4 h-4 mr-2" />Request Booking
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
