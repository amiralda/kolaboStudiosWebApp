'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Instagram, Facebook, Mail, MapPin, Phone } from 'lucide-react'

export function Footer() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
    // Honeypot — leave empty. Bots fill it; the API drops those submissions.
    company: '',
  })
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [submissionError, setSubmissionError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setSubmissionError(null)

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          message: formData.message,
          serviceType: 'footer',
          company: formData.company,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Unable to send message right now.')
      }

      setFormData({ name: '', email: '', message: '', company: '' })
      setStatus('success')
    } catch (err) {
      setStatus('error')
      setSubmissionError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  return (
    <footer className="bg-black text-white py-16">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <h3 className="text-2xl font-bold mb-6 font-sora">Get In Touch</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  type="text"
                  name="name"
                  placeholder="Your Name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                />
                <Input
                  type="email"
                  name="email"
                  placeholder="Your Email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
                />
              </div>
              <Textarea
                name="message"
                placeholder="Tell us about your vision..."
                value={formData.message}
                onChange={handleChange}
                required
                rows={4}
                className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
              />
              {/* Honeypot — hidden from humans, catches bots */}
              <div aria-hidden="true" style={{ display: 'none' }}>
                <label>
                  Company
                  <input
                    type="text"
                    name="company"
                    value={formData.company}
                    onChange={handleChange}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </label>
              </div>
              <div className="space-y-2">
                <Button type="submit" disabled={status === 'submitting'} className="bg-primary hover:bg-primary/90 w-full">
                  {status === 'submitting' ? 'Sending…' : 'Send Message'}
                </Button>
                <div className="min-h-[1.5rem]" aria-live="polite">
                  {status === 'success' && (
                    <p className="text-sm text-emerald-300">Message sent. We’ll reply within 24 hours.</p>
                  )}
                  {submissionError && (
                    <p className="text-sm text-red-300">{submissionError}</p>
                  )}
                </div>
              </div>
            </form>
          </div>

          {/* Contact Info & Social */}
          <div>
            <Image
              src="/logo-light.png?v=2"
              alt="Kolabo Studios"
              width={535}
              height={156}
              className="h-12 w-auto mb-6"
            />
            
            <div className="space-y-4 mb-8">
              <div className="flex items-center">
                <MapPin className="h-5 w-5 mr-3 text-primary" />
                <span>South Jersey</span>
              </div>
              <div className="flex items-center">
                <Phone className="h-5 w-5 mr-3 text-primary" />
                <span>(856) 390-2347</span>
              </div>
              <div className="flex items-center">
                <Mail className="h-5 w-5 mr-3 text-primary" />
                <span>hello@kolabostudios.com</span>
              </div>
            </div>

            <div className="flex space-x-4 mb-8">
              <Link href="https://instagram.com/kolabostudios" className="text-white hover:text-primary transition-colors">
                <Instagram className="h-6 w-6" />
              </Link>
              <Link href="https://facebook.com/kolabostudios" className="text-white hover:text-primary transition-colors">
                <Facebook className="h-6 w-6" />
              </Link>
              <Link
                href="https://www.tiktok.com/@kolabostudios"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="KolaboStudios on TikTok"
                title="KolaboStudios on TikTok"
                className="text-white hover:text-primary transition-colors"
              >
                {/* lucide-react has no TikTok icon */}
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6" aria-hidden="true">
                  <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
                </svg>
              </Link>
            </div>

            <div className="text-sm text-white/60">
              <p>&copy; 2026 Kolabo Studios. All rights reserved.</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                <Link href="/privacy" className="text-white/60 hover:text-primary transition-colors">
                  Privacy
                </Link>
                <Link href="/terms" className="text-white/60 hover:text-primary transition-colors">
                  Terms
                </Link>
                <Link href="/admin" className="text-white/60 hover:text-primary transition-colors">
                  Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
