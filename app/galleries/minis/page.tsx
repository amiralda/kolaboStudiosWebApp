import { GalleryHero } from '@/components/gallery-hero'
import { InfinitePhotoGrid } from '@/components/infinite-photo-grid'
import { galleryData } from '@/lib/gallery-data'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Sparkles, CalendarCheck } from 'lucide-react'

export const metadata = {
  title: 'Mini Sessions - Kolabo Studios',
  description: 'Quick and beautiful photography sessions perfect for families and couples. Professional mini sessions in South Jersey.',
}

export default function MinisPage() {
  const category = galleryData.minis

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
              Perfect for busy families or couples who want beautiful professional photos without
              the time commitment of a full session. Our mini sessions capture genuine moments
              and create lasting memories in a fun, relaxed setting.
            </p>
            {category.photos.length > 0 && (
              <p className="text-sm text-muted-foreground mt-4">
                {category.photos.length} photos in this gallery
              </p>
            )}
          </div>

          <InfinitePhotoGrid photos={category.photos} category="minis" />
        </div>
      </section>

      <section className="py-16 px-4 bg-muted/30 text-center">
        <div className="max-w-2xl mx-auto space-y-4">
          <h2 className="text-2xl font-bold font-sora">Book a Mini Session</h2>
          <p className="text-muted-foreground">Start planning your mini session or get in touch to check availability.</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button asChild>
              <Link href="/plan?cat=mini-sessions">
                <Sparkles className="w-4 h-4 mr-2" />Plan My Mini Session
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/contact">
                <CalendarCheck className="w-4 h-4 mr-2" />Request a Consultation
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
