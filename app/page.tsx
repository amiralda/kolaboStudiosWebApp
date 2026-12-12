import { Hero } from '@/components/hero'
import { SessionSelector } from '@/components/session-selector'
import { FeaturedGallery } from '@/components/featured-gallery'
import { TestimonialsSlider } from '@/components/testimonials-slider'
import { InstagramFeed } from '@/components/instagram-feed'
import { AboutSnippet } from '@/components/about-snippet'
import { BlogTeaser } from '@/components/blog-teaser'
import { ChristmasBanner } from '@/components/christmas-banner'

export default function HomePage() {
  return (
    <>
      <ChristmasBanner />
      <Hero />
      <SessionSelector />
      <FeaturedGallery />
      <TestimonialsSlider />
      <InstagramFeed />
      <AboutSnippet />
      <BlogTeaser />
    </>
  )
}
