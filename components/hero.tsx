import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'

export function Hero() {
  return (
    <section className="relative h-[100svh] min-h-[500px] flex items-center justify-center">
      <div className="absolute inset-0 z-0">
        <Image
          src="/gallery/instagram/ig-01.jpg"
          alt="Romantic wedding photography"
          fill
          className="object-cover"
          priority
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-black/40" />
      </div>
      
      <div className="relative z-10 text-center text-white max-w-4xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-bold mb-4 sm:mb-6 font-sora">
          Every Moment.
          <br />
          Perfectly Captured.
        </h1>
        <p className="text-base sm:text-xl md:text-2xl mb-6 sm:mb-8 max-w-2xl mx-auto">
          Professional photography that blends artistry with storytelling,
          creating timeless memories for your most precious moments.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
          <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-base sm:text-lg px-6 sm:px-8 py-3">
            <Link href="/plan">Plan My Session</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="bg-transparent border-white text-white hover:bg-white/20 hover:text-white text-base sm:text-lg px-6 sm:px-8 py-3">
            <Link href="/galleries">View Galleries</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
