import { Hero } from '@/components/hero'
import { SessionSelector } from '@/components/session-selector'
import { FeaturedGallery } from '@/components/featured-gallery'
import { TestimonialsSlider } from '@/components/testimonials-slider'
import { InstagramFeed } from '@/components/instagram-feed'
import { AboutSnippet } from '@/components/about-snippet'
import { BlogTeaser } from '@/components/blog-teaser'

export default function HomePage() {
  return (
    <>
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
