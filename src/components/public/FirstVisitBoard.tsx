import { Mail, MapPin, Phone } from 'lucide-react'
import { useClinic, useClinicIdentity } from '@/hooks/useClinic'
import { businessToday } from '@/lib/businessTime'
import { mapsHref, telHref } from '@/lib/links'
import { openNow } from '@/lib/openStatus'
import { formatDbTime, WEEK_ORDER, WEEKDAYS } from '@/lib/time'
import { images } from '@/data/images'
import { COPY } from '@/config'

/**
 * The notice board: "First visit with us" (three plain, editable notes from config.ts)
 * beside the weekly hours, today's row in marigold, an "Open now / Closed now" line
 * worked out on the clinic's clock, and the "Not for emergencies" note.
 */
export function FirstVisitBoard() {
  const { setup, hours, blocked, timeZone } = useClinic()
  const { address, phone, email } = useClinicIdentity()
  const loading = setup === 'loading'
  const todayDow = timeZone ? businessToday(timeZone).getDay() : -1
  const status = setup === 'ready' ? openNow(hours, blocked, timeZone) : null

  return (
    <section id="first-visit" aria-labelledby="first-visit-title" className="scroll-mt-32 border-y border-ink/15 bg-band">
      <div className="wrap grid grid-cols-1 gap-12 py-16 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:py-24">
        {/* Left: the first-visit notes and two photos. */}
        <div className="min-w-0 lg:col-span-7">
          <p className="eyebrow">Before you come in</p>
          <h2 id="first-visit-title" className="mt-3 text-[34px] sm:text-[44px]">
            First visit with us
          </h2>
          <ol className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {COPY.firstVisit.map((n, i) => (
              <li key={n.title} className="flex flex-col border border-ink bg-paper p-5">
                <span
                  aria-hidden="true"
                  className="tnum flex h-9 w-9 items-center justify-center border border-ink bg-primary font-display text-[18px] font-extrabold"
                >
                  {i + 1}
                </span>
                <h3 className="mt-4 text-[19px] font-bold leading-tight tracking-[-0.01em]">{n.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{n.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {[images.waitingDog, images.lapCat].map((img) => (
              <img
                key={img.src}
                src={img.src}
                srcSet={img.srcSet}
                sizes="(min-width: 1024px) 22rem, 50vw"
                alt={img.alt}
                width={900}
                height={600}
                loading="lazy"
                className="aspect-[3/2] w-full rounded-md border border-ink/20 bg-page object-cover lg:aspect-[4/3]"
              />
            ))}
          </div>
        </div>

        {/* Right: hours, open now, not for emergencies, contact. */}
        <section id="location" className="min-w-0 scroll-mt-32 lg:col-span-5" aria-labelledby="location-title">
          <div className="border border-ink bg-paper">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b-2 border-ink px-5 pb-4 pt-5 sm:px-6">
              <h2 id="location-title" className="text-[26px] sm:text-[30px]">
                Opening hours
              </h2>
              {loading ? (
                <span className="skeleton h-5 w-36" />
              ) : status ? (
                <p className="flex items-center gap-2 text-[15px]">
                  <span aria-hidden="true" className={`h-3 w-3 shrink-0 border border-ink ${status.open ? 'bg-primary' : 'bg-transparent'}`} />
                  <span>
                    <span className="font-bold">{status.headline}</span>
                    <span className="tnum text-ink-muted"> · {status.detail}</span>
                  </span>
                </p>
              ) : null}
            </div>
            {loading ? (
              <div className="space-y-3 p-5 sm:p-6" aria-hidden="true">
                {Array.from({ length: 7 }, (_, i) => (
                  <div key={i} className="skeleton h-5 w-full" />
                ))}
              </div>
            ) : hours.length === 0 ? (
              <p className="p-5 text-ink-muted sm:p-6">Opening hours will be published soon.</p>
            ) : (
              <table className="w-full text-[16px]">
                <caption className="sr-only">Opening hours, Monday to Sunday</caption>
                <tbody>
                  {WEEK_ORDER.map((dow) => {
                    const h = hours.find((x) => x.weekday === dow)
                    const open = h?.is_open && h.start_time && h.end_time
                    const today = dow === todayDow
                    return (
                      <tr key={dow} className={`border-b border-line last:border-0 ${today ? 'bg-primary font-bold' : ''}`}>
                        <th scope="row" className="py-3 pl-5 pr-4 text-left font-[inherit] sm:pl-6">
                          {WEEKDAYS[dow]}
                          {today && <span className="ml-2 text-[12px] font-bold uppercase tracking-[0.12em]">Today</span>}
                        </th>
                        <td className={`tnum py-3 pl-4 pr-5 text-right sm:pr-6 ${open ? 'text-ink' : today ? 'text-ink' : 'text-ink-muted'}`}>
                          {open ? `${formatDbTime(h!.start_time)} – ${formatDbTime(h!.end_time)}` : 'Closed'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          <div className="on-dark mt-3 bg-ink p-5 text-page sm:p-6">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Not for emergencies</p>
            <p className="mt-2 text-[16px] leading-relaxed">
              {COPY.emergency}
              {phone ? (
                <>
                  {' '}or call the clinic at{' '}
                  <a href={telHref(phone)} className="tnum whitespace-nowrap font-bold text-page underline underline-offset-4">
                    {phone}
                  </a>
                  .
                </>
              ) : (
                ' or call the clinic.'
              )}
            </p>
          </div>

          {!loading && (address || phone || email) && (
            <dl className="mt-6 space-y-2 text-[16px]">
              {address && (
                <div className="flex gap-3">
                  <dt>
                    <span className="sr-only">Address</span>
                    <MapPin size={19} className="mt-0.5 text-accent" aria-hidden="true" />
                  </dt>
                  <dd>
                    <p>{address}</p>
                    <a href={mapsHref(address)} target="_blank" rel="noreferrer" className="link inline-flex min-h-[44px] items-center">
                      Get directions<span className="sr-only"> (opens Google Maps in a new tab)</span>
                    </a>
                  </dd>
                </div>
              )}
              {phone && (
                <div className="flex gap-3">
                  <dt>
                    <span className="sr-only">Phone</span>
                    <span className="flex h-11 items-center">
                      <Phone size={19} className="text-accent" aria-hidden="true" />
                    </span>
                  </dt>
                  <dd>
                    <a href={telHref(phone)} className="tnum inline-flex min-h-[44px] items-center font-bold text-ink underline-offset-4 hover:underline">
                      {phone}
                    </a>
                  </dd>
                </div>
              )}
              {email && (
                <div className="flex gap-3">
                  <dt>
                    <span className="sr-only">Email</span>
                    <span className="flex h-11 items-center">
                      <Mail size={19} className="text-accent" aria-hidden="true" />
                    </span>
                  </dt>
                  <dd className="min-w-0">
                    <a href={`mailto:${email}`} className="inline-flex min-h-[44px] items-center break-all text-ink underline-offset-4 hover:underline">
                      {email}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </section>
      </div>
    </section>
  )
}
