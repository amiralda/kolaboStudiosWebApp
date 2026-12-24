'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Menu, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function Navigation() {
  const [isOpen, setIsOpen] = useState(false)

  const closeMobileMenu = () => {
    setIsOpen(false)
  }

  return (
    <nav className="w-full bg-white/95 backdrop-blur-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link href="/" className="flex items-center">
            <Image
              src="/logo.png?v=2"
              alt="Kolabo Studios"
              width={535}
              height={156}
              className="h-10 w-auto"
              priority
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-6 xl:space-x-8">
            <Link
              href="/"
              className="text-black hover:text-primary transition-colors text-sm xl:text-base"
            >
              Home
            </Link>

            <Link
              href="/galleries"
              className="text-black hover:text-primary transition-colors text-sm xl:text-base"
            >
              Galleries
            </Link>

            <Link
              href="/about"
              className="text-black hover:text-primary transition-colors text-sm xl:text-base"
            >
              About
            </Link>

            <Link
              href="/pricing"
              className="text-black hover:text-primary transition-colors text-sm xl:text-base"
            >
              Pricing
            </Link>

            <Link
              href="/retouch-services"
              className="text-black hover:text-primary transition-colors text-sm xl:text-base"
            >
              Retouching
            </Link>

            <Link
              href="/contact"
              className="text-black hover:text-primary transition-colors text-sm xl:text-base"
            >
              Contact
            </Link>

            <Button asChild variant="outline" size="sm" className="border-primary text-primary hover:bg-primary/5 text-sm">
              <Link href="/plan">Plan My Session</Link>
            </Button>

            <Button asChild size="sm" className="bg-primary text-white hover:bg-primary/90 text-sm">
              <Link href="/portal/login">Sign In</Link>
            </Button>
          </div>

          {/* Mobile menu button */}
          <div className="lg:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="lg:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-white border-t">
              <Link
                href="/"
                className="block px-3 py-2 text-black hover:text-primary transition-colors"
                onClick={closeMobileMenu}
              >
                Home
              </Link>

              <Link
                href="/galleries"
                className="block px-3 py-2 text-black hover:text-primary transition-colors"
                onClick={closeMobileMenu}
              >
                Galleries
              </Link>

              <Link
                href="/about"
                className="block px-3 py-2 text-black hover:text-primary transition-colors"
                onClick={closeMobileMenu}
              >
                About
              </Link>

              <Link
                href="/blog"
                className="block px-3 py-2 text-black hover:text-primary transition-colors"
                onClick={closeMobileMenu}
              >
                Blog
              </Link>

              <Link
                href="/faq"
                className="block px-3 py-2 text-black hover:text-primary transition-colors"
                onClick={closeMobileMenu}
              >
                FAQ
              </Link>

              <Link
                href="/plan"
                className="block px-3 py-2 text-black hover:text-primary transition-colors"
                onClick={closeMobileMenu}
              >
                Plan My Session
              </Link>

              <Link
                href="/pricing"
                className="block px-3 py-2 text-black hover:text-primary transition-colors"
                onClick={closeMobileMenu}
              >
                Pricing
              </Link>

              <Link
                href="/retouch-services"
                className="block px-3 py-2 text-black hover:text-primary transition-colors"
                onClick={closeMobileMenu}
              >
                Retouch Services
              </Link>

              <Link
                href="/contact"
                className="block px-3 py-2 text-black hover:text-primary transition-colors"
                onClick={closeMobileMenu}
              >
                Contact
              </Link>

              {process.env.NODE_ENV === 'development' && (
                <Link
                  href="/admin/orders"
                  className="block px-3 py-2 text-gray-500 hover:text-primary transition-colors text-sm"
                  onClick={closeMobileMenu}
                >
                  Admin
                </Link>
              )}
              
              <div className="px-3 py-2 space-y-2">
                <Button asChild variant="outline" className="w-full border-primary text-primary hover:bg-primary/5">
                  <Link href="/plan" onClick={() => setIsOpen(false)}>Plan My Session</Link>
                </Button>
                <Button asChild className="w-full bg-primary text-white hover:bg-primary/90">
                  <Link href="/portal/login" onClick={() => setIsOpen(false)}>Sign Up / Log In</Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
