import { GalleryHero } from '@/components/gallery-hero'
import { InfinitePhotoGrid } from '@/components/infinite-photo-grid'
import { galleryData } from '@/lib/gallery-data'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Sparkles, CalendarCheck } from 'lucide-react'

export const metadata = {
  title: 'Holiday Mini Sessions - Kolabo Studios',
  description: 'Festive and magical holiday photography sessions for the whole family. Professional holiday photography in South Jersey.',
}

export default function HolidayMinisPage() {
  const category = galleryData['holiday-minis']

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
              Celebrate the magic of the holiday season with beautiful family portraits. 
              Our holiday mini sessions capture the joy, warmth, and festive spirit that 
              make this time of year so special for families.
            </p>
            {category.photos.length > 0 && (
              <p className="text-sm text-muted-foreground mt-4">
                {category.photos.length} photos in this gallery
              </p>
            )}
          </div>
          
          <InfinitePhotoGrid photos={category.photos} category="holiday-minis" />
        </div>
      </section>

      <section className="py-16 px-4 bg-muted/30 text-center">
        <div className="max-w-2xl mx-auto space-y-4">
          <h2 className="text-2xl font-bold font-sora">Book a Holiday Mini Session</h2>
          <p className="text-muted-foreground">Holiday mini sessions are available for limited dates. Get in touch to check availability.</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button asChild>
              <Link href="/plan?cat=holiday-minis">
                <Sparkles className="w-4 h-4 mr-2" />Plan My Holiday Session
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
