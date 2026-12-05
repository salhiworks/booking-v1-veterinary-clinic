import { Link } from 'react-router-dom'
import { useClinic, useClinicIdentity } from '@/hooks/useClinic'
import { mapsHref, telHref } from '@/lib/links'
import { formatDbTime, WEEK_ORDER, WEEKDAYS } from '@/lib/time'
import { SITE } from '@/config'
import { BrandMark } from './BrandMark'

/** Groups days with the same hours: "Monday – Friday 8:00 AM – 6:00 PM". */
function hourGroups(hours: ReturnType<typeof useClinic>['hours']) {
  const rows = WEEK_ORDER.map((d) => {
    const h = hours.find((x) => x.weekday === d)
    const label = h?.is_open && h.start_time && h.end_time ? `${formatDbTime(h.start_time)} – ${formatDbTime(h.end_time)}` : null
    return { d, label }
  })
  const groups: { from: number; to: number; label: string | null }[] = []
  for (const r of rows) {
    const last = groups[groups.length - 1]
    if (last && last.label === r.label) last.to = r.d
    else groups.push({ from: r.d, to: r.d, label: r.label })
  }
  return groups
}

export function Footer() {
  const { hours } = useClinic()
  const { name, phone, email, address } = useClinicIdentity()
  const groups = hourGroups(hours)
  const year = new Date().getFullYear()

  return (
    <footer className="on-dark bg-ink text-page/85">
      <div className="wrap grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-3">
            <BrandMark onDark className="h-9 w-9 shrink-0" />
            <p className="font-display text-[21px] font-extrabold tracking-[-0.02em] text-page">{name || SITE.fallbackName}</p>
          </div>
          <p className="mt-4 max-w-xs text-[15px] leading-relaxed">
            Routine visits booked online. Every request stays pending until the clinic confirms it.
          </p>
          <a href="#book" className="btn mt-6 border border-page bg-primary text-ink hover:bg-primary-dark">
            Book an appointment
          </a>
        </div>

        <div className="lg:col-span-3">
          <h2 className="font-sans text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Find the clinic</h2>
          {address ? (
            <p className="mt-3 text-[15px] leading-relaxed">
              {address}
              <br />
              <a href={mapsHref(address)} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center lg:min-h-[32px] font-bold text-page underline underline-offset-4">
                Get directions<span className="sr-only"> (opens Google Maps in a new tab)</span>
              </a>
            </p>
          ) : null}
          <ul className="mt-2 space-y-1 text-[15px]">
            {phone && (
              <li>
                <a href={telHref(phone)} className="tnum inline-flex min-h-[44px] items-center lg:min-h-[32px] text-page underline-offset-4 hover:underline">
                  {phone}
                </a>
              </li>
            )}
            {email && (
              <li>
                <a href={`mailto:${email}`} className="inline-flex min-h-[44px] items-center lg:min-h-[32px] break-all text-page underline-offset-4 hover:underline">
                  {email}
                </a>
              </li>
            )}
          </ul>
        </div>

        <div className="lg:col-span-5">
          <h2 className="font-sans text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Opening hours</h2>
          {hours.length ? (
            <ul className="mt-3 divide-y divide-page/15 text-[15px]">
              {groups.map((g) => (
                <li key={g.from} className="flex flex-wrap justify-between gap-x-6 py-2">
                  <span>{g.from === g.to ? WEEKDAYS[g.from] : `${WEEKDAYS[g.from]} – ${WEEKDAYS[g.to]}`}</span>
                  <span className={`tnum ${g.label ? 'text-page' : ''}`}>{g.label ?? 'Closed'}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[15px]">See the opening hours above.</p>
          )}
        </div>
      </div>
      <div className="border-t border-page/15">
        <div className="wrap flex flex-col gap-2 py-5 text-[14px] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {name || SITE.fallbackName}
          </p>
          <Link to="/admin" className="inline-flex min-h-[44px] items-center text-page/85 underline-offset-4 hover:text-page hover:underline">
            Clinic team sign-in
          </Link>
        </div>
      </div>
    </footer>
  )
}
