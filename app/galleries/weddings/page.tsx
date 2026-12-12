import { GalleryHero } from '@/components/gallery-hero'
import { InfinitePhotoGrid } from '@/components/infinite-photo-grid'
import { galleryData } from '@/lib/gallery-data'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Sparkles, CalendarCheck } from 'lucide-react'

export const metadata = {
  title: 'Wedding Photography - Kolabo Studios',
  description: 'Capturing the magic of your special day with timeless elegance and authentic emotion. Professional wedding photography in South Jersey.',
}

export default function WeddingsPage() {
  const category = galleryData.weddings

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
              Every wedding tells a unique story. Our approach captures not just the big moments, 
              but the quiet glances, joyful tears, and intimate details that make your day truly yours.
            </p>
            {category.photos.length > 0 && (
              <p className="text-sm text-muted-foreground mt-4">
                {category.photos.length} photos in this gallery
              </p>
            )}
          </div>
          
          <InfinitePhotoGrid photos={category.photos} category="weddings" />
        </div>
      </section>

      <section className="py-16 px-4 bg-muted/30 text-center">
        <div className="max-w-2xl mx-auto space-y-4">
          <h2 className="text-2xl font-bold font-sora">Ready to Plan Your Wedding Photography?</h2>
          <p className="text-muted-foreground">Start building your personalized session concept, or request a consultation to discuss your special day.</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button asChild>
              <Link href="/plan?cat=wedding">
                <Sparkles className="w-4 h-4 mr-2" />Plan My Wedding Session
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/booking?service=wedding-4h">
                <CalendarCheck className="w-4 h-4 mr-2" />Request Booking
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
