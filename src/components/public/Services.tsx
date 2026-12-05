import { useClinic } from '@/hooks/useClinic'
import { useBookingIntent } from '@/hooks/useBookingIntent'
import { formatDuration, formatPrice } from '@/lib/time'
import type { Service } from '@/types/database'

/** A price shown honestly: a real amount, "No charge" for 0, or "Ask the clinic" when none is set. */
function priceText(price: Service['price']): { text: string; amount: boolean } {
  if (price === null || price === undefined || (price as unknown) === '') return { text: 'Ask the clinic', amount: false }
  if (Number(price) === 0) return { text: 'No charge', amount: false }
  const p = formatPrice(price)
  return p ? { text: p, amount: true } : { text: 'Ask the clinic', amount: false }
}

/** The services as a printed price notice: name, dotted leader, length and price, then a Book button. */
export function Services() {
  const { setup, services } = useClinic()
  const { requestBooking } = useBookingIntent()

  return (
    <section id="services" aria-labelledby="services-title" className="scroll-mt-32">
      <div className="wrap pb-16 pt-16 sm:pb-20 lg:pb-24 lg:pt-28">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end lg:gap-8">
          <div className="lg:col-span-7">
            <p className="eyebrow">Services</p>
            <h2 id="services-title" className="mt-3 text-[34px] sm:text-[44px]">
              Visits and prices
            </h2>
          </div>
          <p className="max-w-[34rem] text-[17px] text-ink-muted lg:col-span-5">
            Every visit lists its length and price before you book. Not sure which one fits? Choose a routine visit
            and ask at the appointment.
          </p>
        </div>

        <div className="mt-10 border-y-2 border-ink">
          {setup === 'loading' ? (
            <ul className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-14" aria-label="Loading services">
              {Array.from({ length: 6 }, (_, i) => (
                <li key={i} className="border-t border-line py-6 first:border-t-0 lg:[&:nth-child(2)]:border-t-0">
                  <div className="skeleton h-6 w-3/4" />
                  <div className="skeleton mt-3 h-4 w-1/2" />
                </li>
              ))}
            </ul>
          ) : setup !== 'ready' && !services.length ? (
            <p className="py-6 text-ink-muted">The list of visits will appear here soon. In the meantime, please call the clinic to book.</p>
          ) : services.length === 0 ? (
            <p className="py-6 text-ink-muted">No visits are open for online booking right now. Please call the clinic and we’ll help you find a time.</p>
          ) : (
            <ul className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-14">
              {services.map((s) => {
                const price = priceText(s.price)
                return (
                  <li key={s.id} className="border-t border-line py-6 first:border-t-0 lg:[&:nth-child(2)]:border-t-0">
                    <div className="flex items-baseline gap-3">
                      <h3 className="min-w-0 text-[20px] font-bold tracking-[-0.015em] sm:text-[22px]">{s.name}</h3>
                      <span aria-hidden="true" className="min-w-[1.25rem] flex-1 translate-y-[-0.3em] border-b-2 border-dotted border-ink/30" />
                      <span className="tnum shrink-0 whitespace-nowrap text-[15px] text-ink-muted">{formatDuration(s.duration_minutes)}</span>
                      <span
                        className={`tnum shrink-0 whitespace-nowrap text-right ${
                          price.amount ? 'min-w-[3.75rem] text-[20px] font-bold sm:text-[22px]' : 'text-[15px] font-semibold'
                        }`}
                      >
                        {price.text}
                      </span>
                    </div>
                    <div className="mt-2 flex items-start justify-between gap-5">
                      <p className="max-w-[36ch] text-[15px] leading-relaxed text-ink-muted sm:text-[16px]">{s.description}</p>
                      <button
                        type="button"
                        onClick={() => requestBooking({ serviceId: s.id })}
                        className="btn-secondary min-h-[44px] shrink-0 px-4"
                        aria-label={`Book ${s.name}`}
                      >
                        Book
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
