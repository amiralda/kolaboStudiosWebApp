import { GalleryHero } from '@/components/gallery-hero'
import { InfinitePhotoGrid } from '@/components/infinite-photo-grid'
import { galleryData } from '@/lib/gallery-data'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Sparkles, CalendarCheck } from 'lucide-react'

export const metadata = {
  title: 'Engagement Photography - Kolabo Studios',
  description: 'Celebrating your love story with romantic and playful engagement photography. Professional engagement sessions in New Jersey.',
}

export default function EngagementPage() {
  const category = galleryData.engagement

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
              Your engagement session is all about celebrating your connection. We create a relaxed,
              fun environment where your personalities shine through, resulting in authentic images
              that capture the excitement of this special time in your lives.
            </p>
            {category.photos.length > 0 && (
              <p className="text-sm text-muted-foreground mt-4">
                {category.photos.length} photos in this gallery
              </p>
            )}
          </div>

          <InfinitePhotoGrid photos={category.photos} category="engagement" />
        </div>
      </section>

      <section className="py-16 px-4 bg-muted/30 text-center">
        <div className="max-w-2xl mx-auto space-y-4">
          <h2 className="text-2xl font-bold font-sora">Plan Your Engagement Session</h2>
          <p className="text-muted-foreground">Create a personalized concept for your engagement session, or book directly.</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button asChild>
              <Link href="/plan?cat=engagement">
                <Sparkles className="w-4 h-4 mr-2" />Plan My Engagement Session
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/booking?service=engagement-4h">
                <CalendarCheck className="w-4 h-4 mr-2" />Request Booking
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
