import type { ReactNode } from 'react'
import { ArrowRight, MapPin, Phone } from 'lucide-react'
import { useClinic, useClinicIdentity } from '@/hooks/useClinic'
import { useBookingIntent } from '@/hooks/useBookingIntent'
import { images } from '@/data/images'
import { mapsHref, telHref } from '@/lib/links'
import { openNow } from '@/lib/openStatus'
import { COPY } from '@/config'

/**
 * The poster hero: one wide, calm check-up photo with a solid marigold notice pinned to
 * its lower-left edge. The text always sits on the solid block, never on the photo.
 * On phones the photo comes first and the notice runs full width under it.
 */
export function Hero() {
  const { setup, hours, blocked, timeZone } = useClinic()
  const { address, phone } = useClinicIdentity()
  const { requestBooking } = useBookingIntent()
  const status = setup === 'ready' ? openNow(hours, blocked, timeZone) : null
  const loading = setup === 'loading'

  return (
    <section id="top" aria-labelledby="hero-title" className="scroll-mt-32">
      <div className="wrap pt-4 sm:pt-6 lg:pt-8">
        <div className="relative">
          <picture>
            <source media="(min-width: 640px)" srcSet={images.hero.srcSet} sizes="(min-width: 1248px) 1184px, 100vw" />
            <img
              src={images.hero.phoneSrc}
              alt={images.hero.alt}
              width={900}
              height={675}
              fetchPriority="high"
              className="block aspect-[4/3] w-full rounded-t-md bg-band object-cover sm:aspect-[16/8] sm:rounded-md lg:aspect-[16/7]"
            />
          </picture>

          {/* The pinned notice. */}
          <div className="on-primary relative border border-ink bg-primary px-5 pb-7 pt-6 text-ink sm:mx-6 sm:-mt-20 sm:px-8 sm:pb-9 sm:pt-8 lg:absolute lg:-bottom-16 lg:left-0 lg:mx-0 lg:mt-0 lg:w-[min(36rem,47%)] lg:px-10 lg:pb-10 lg:pt-9">
            <span
              aria-hidden="true"
              className="absolute right-4 top-4 h-3.5 w-3.5 rounded-full border-[3px] border-ink bg-page sm:right-5 sm:top-5"
            />
            <p className="text-[13px] font-bold uppercase tracking-[0.14em]">{COPY.heroEyebrow}</p>
            <h1
              id="hero-title"
              className="mt-3 text-[36px] font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-[46px] lg:text-[50px] xl:text-[56px]"
            >
              {COPY.heroTitle}
            </h1>
            <p className="mt-4 max-w-[30rem] text-[17px] leading-relaxed sm:text-[18px]">{COPY.heroLine}</p>
            <button
              type="button"
              onClick={() => requestBooking({})}
              className="btn-ink mt-6 h-[52px] w-full px-7 text-[16px] sm:w-auto"
            >
              Book an appointment
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Three plain facts beside the notice, all from the database. */}
        <dl className="grid grid-cols-1 border-b border-ink/15 sm:mx-6 sm:grid-cols-3 lg:mx-0 lg:min-h-[4rem] lg:border-0 lg:pl-[calc(min(36rem,47%)+2.5rem)] lg:pt-5">
          <Fact label="Today" loading={loading}>
            {status ? (
              <>
                <span className="font-bold">{status.headline}</span>
                <span className="tnum block text-[15px] text-ink-muted">{status.detail}</span>
              </>
            ) : null}
          </Fact>
          <Fact label="Address" loading={loading}>
            {address ? (
              <>
                <span className="block">{address}</span>
                <a href={mapsHref(address)} target="_blank" rel="noreferrer" className="link inline-flex min-h-[32px] items-center gap-1 text-[15px]">
                  <MapPin size={15} aria-hidden="true" />
                  Directions<span className="sr-only"> (opens Google Maps in a new tab)</span>
                </a>
              </>
            ) : null}
          </Fact>
          <Fact label="Phone" loading={loading}>
            {phone ? (
              <a href={telHref(phone)} className="tnum inline-flex min-h-[32px] items-center gap-1.5 font-bold text-ink underline-offset-4 hover:underline">
                <Phone size={15} aria-hidden="true" className="text-accent" />
                {phone}
              </a>
            ) : null}
          </Fact>
        </dl>
      </div>
    </section>
  )
}

function Fact({ label, loading, children }: { label: string; loading: boolean; children: ReactNode }) {
  if (!loading && !children) return null
  return (
    <div className="border-t border-ink/15 py-4 first:border-t-0 sm:border-l sm:border-t-0 sm:px-5 sm:first:border-l-0 sm:first:pl-0 lg:py-0">
      <dt className="text-[12px] font-bold uppercase tracking-[0.14em] text-ink-muted">{label}</dt>
      <dd className="mt-1 text-[16px] leading-snug">{loading ? <span className="skeleton mt-1 block h-5 w-40" /> : children}</dd>
    </div>
  )
}
