import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { BeforeAfterSlider } from '@/components/before-after-slider'
import { retouchServices, retouchPortfolio } from '@/lib/retouch-data'
import { Check, Clock, Star, Camera, Palette, Zap, FileImage, RefreshCw, Download, AlertCircle } from 'lucide-react'

export const metadata = {
  title: 'Professional Photo Retouching Services - Kolabo Studios',
  description: 'High-quality photo retouching services for photographers. Wedding, portrait, and commercial retouching with fast turnaround times.',
}

export default function RetouchServicesPage() {
  return (
    <div className="pt-16 min-h-screen">
      {/* Hero Section */}
      <section className="py-20 px-4 bg-gradient-to-br from-gray-50 to-white">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6 font-sora">
            Professional Photo Retouching
            <span className="block text-primary">For Photographers</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
            Elevate your photography with our professional retouching services.
            Fast turnaround, consistent quality, and competitive pricing for
            wedding, portrait, and commercial photographers.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-primary hover:bg-primary/90">
              <Link href="#services">View Services & Pricing</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="#before-after">See Results First</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Before & After — moved to top so visitors see quality before pricing */}
      <section id="before-after" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 font-sora">See the Difference</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Drag the slider to compare originals with our professional retouching.
              <span className="block text-sm mt-1 text-muted-foreground/70">Use arrow keys or drag — works on mobile too.</span>
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {retouchPortfolio.map((item) => (
              <div key={item.id} className="space-y-4">
                <BeforeAfterSlider
                  beforeImage={item.beforeImage}
                  afterImage={item.afterImage}
                  alt={item.title}
                />

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold font-sora">{item.title}</h3>
                    <Badge variant="secondary">{item.category}</Badge>
                  </div>

                  <p className="text-sm text-muted-foreground mb-3">
                    {item.description}
                  </p>

                  <div className="flex flex-wrap gap-1">
                    {item.techniques.map((technique, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {technique}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Button asChild variant="outline" size="lg">
              <Link href="/retouch-services/portfolio">View Full Portfolio</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-20 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 font-sora">Retouching Packages</h2>
            <p className="text-lg text-muted-foreground">
              Choose the package that fits your project — pricing is per image, billed at checkout
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {retouchServices.map((service) => (
              <Card key={service.id} className={`relative ${service.popular ? 'ring-2 ring-primary' : ''}`}>
                {service.popular && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary">
                    Most Popular
                  </Badge>
                )}

                <CardHeader>
                  <CardTitle className="font-sora">{service.name}</CardTitle>
                  <div className="flex items-center gap-2">
                    {service.price > 0 ? (
                      <span className="text-3xl font-bold">${service.price}</span>
                    ) : (
                      <span className="text-3xl font-bold">Custom</span>
                    )}
                    <span className="text-muted-foreground">per image</span>
                  </div>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Clock className="h-4 w-4 mr-1" />
                    {service.turnaroundTime}
                  </div>
                </CardHeader>

                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    {service.shortDescription}
                  </p>

                  <ul className="space-y-2 mb-6">
                    {service.features.slice(0, 5).map((feature, index) => (
                      <li key={index} className="flex items-start text-sm">
                        <Check className="h-4 w-4 text-primary mr-2 mt-0.5 flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                    {service.features.length > 5 && (
                      <li className="text-sm text-muted-foreground">
                        +{service.features.length - 5} more features
                      </li>
                    )}
                  </ul>

                  <Button asChild className="w-full">
                    <Link href={`/retouch-services/${service.id}`}>
                      {service.price > 0 ? 'Get Started' : 'Get Quote'}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Policies — file handling, delivery, revisions */}
      <section className="py-16 px-4 bg-white border-y">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold mb-3 font-sora">What to Expect</h2>
            <p className="text-muted-foreground">Everything you need to know before you place your order</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="shrink-0 w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <FileImage className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">File formats accepted</h3>
                  <p className="text-sm text-muted-foreground">
                    RAW (CR2, NEF, ARW, DNG) and JPEG. Minimum 2 MP. Files are uploaded securely after payment via your personal upload link. We do not share your images with third parties.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="shrink-0 w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Download className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Delivery</h3>
                  <p className="text-sm text-muted-foreground">
                    Retouched files are delivered as JPEG, TIFF, or PSD — your choice at checkout. You receive a secure download link by email. Files are available for 30 days after delivery.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="shrink-0 w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Clock className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Turnaround times</h3>
                  <p className="text-sm text-muted-foreground">
                    Basic: 24–48 hours · Standard: 2–3 business days · Premium: 3–5 business days. Rush delivery (24-hour) adds a 50% fee and is available on Basic and Standard packages.
                  </p>
                  <p className="text-xs text-muted-foreground/70 mt-1">
                    Turnaround starts once your files are uploaded, not at time of payment.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="shrink-0 w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <RefreshCw className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Revisions</h3>
                  <p className="text-sm text-muted-foreground">
                    2 rounds of revisions are included with every order. Submit revision requests within 7 days of delivery through your shared workspace. Additional revision rounds are available on request.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="shrink-0 w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Palette className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Style references</h3>
                  <p className="text-sm text-muted-foreground">
                    Include retouching notes, Lightroom presets, or reference images in your order instructions. The more context you provide, the closer the result will be to your vision on the first pass.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="shrink-0 w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Payment and cancellation</h3>
                  <p className="text-sm text-muted-foreground">
                    Payment is collected in full at checkout via Stripe. Orders may be cancelled before files are uploaded for a full refund. Once retouching has begun, refunds are not available.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 font-sora">Why Photographers Choose Us</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              We understand the demands of professional photography and deliver results that exceed expectations.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3 font-sora">Fast Turnaround</h3>
              <p className="text-muted-foreground">
                Most projects completed within 24–48 hours. Rush delivery available for urgent projects.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Star className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3 font-sora">Consistent Quality</h3>
              <p className="text-muted-foreground">
                Professional retouchers with years of experience ensuring consistent, high-quality results.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Camera className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-3 font-sora">Photographer-Focused</h3>
              <p className="text-muted-foreground">
                Built by photographers, for photographers. We understand your workflow and client needs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Process Section */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 font-sora">How It Works</h2>
            <p className="text-lg text-muted-foreground">
              Simple, streamlined workflow designed for busy photographers
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              { n: 1, title: 'Choose & Configure', desc: 'Select your package, image count and delivery format. Rush delivery available.' },
              { n: 2, title: 'Pay Securely', desc: 'Complete checkout via Stripe. You receive a secure upload link by email immediately.' },
              { n: 3, title: 'Upload Your Files', desc: 'Upload RAW or JPEG files through your personal upload portal. Add style notes and references.' },
              { n: 4, title: 'Download Results', desc: 'Receive your professionally retouched images within the agreed turnaround window.' },
            ].map(({ n, title, desc }) => (
              <div key={n} className="text-center">
                <div className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                  {n}
                </div>
                <h3 className="font-semibold mb-2 font-sora">{title}</h3>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6 font-sora">
            Ready to Elevate Your Photography?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Professional retouching from $15 per image. No subscription required.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-primary hover:bg-primary/90">
              <Link href="/retouch-services/order">Start Your Order</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/contact">Contact Us</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
