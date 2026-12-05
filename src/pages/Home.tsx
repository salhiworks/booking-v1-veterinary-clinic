import { useEffect } from 'react'
import { ClinicProvider, useClinicIdentity } from '@/hooks/useClinic'
import { BookingIntentProvider } from '@/hooks/useBookingIntent'
import { SiteHeader } from '@/components/public/SiteHeader'
import { Hero } from '@/components/public/Hero'
import { Services } from '@/components/public/Services'
import { FirstVisitBoard } from '@/components/public/FirstVisitBoard'
import { Booking } from '@/components/public/Booking'
import { Footer } from '@/components/public/Footer'
import { SITE } from '@/config'

function DocumentTitle() {
  const { name } = useClinicIdentity()
  useEffect(() => {
    document.title = `${name || SITE.fallbackName} — Book an appointment`
  }, [name])
  return null
}

export default function Home() {
  return (
    <ClinicProvider>
      <BookingIntentProvider>
        <DocumentTitle />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:border focus:border-ink focus:bg-primary focus:px-4 focus:py-2 focus:font-bold focus:text-ink"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="outline-none">
          <Hero />
          <Services />
          <FirstVisitBoard />
          <Booking />
        </main>
        <Footer />
      </BookingIntentProvider>
    </ClinicProvider>
  )
}
