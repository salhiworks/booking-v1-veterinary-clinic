import { useEffect, useId, useState } from 'react'
import { Menu, Phone, X } from 'lucide-react'
import { useClinic, useClinicIdentity } from '@/hooks/useClinic'
import { openNow } from '@/lib/openStatus'
import { telHref } from '@/lib/links'
import { SITE } from '@/config'
import { BrandMark } from './BrandMark'

const LINKS = [
  { href: '#services', label: 'Services' },
  { href: '#first-visit', label: 'First visit' },
  { href: '#location', label: 'Hours' },
  { href: '#book', label: 'Booking' },
]

export function SiteHeader() {
  const { setup, hours, blocked, timeZone } = useClinic()
  const { name, phone } = useClinicIdentity()
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const status = setup === 'ready' ? openNow(hours, blocked, timeZone) : null

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="sticky top-0 z-30 border-b border-ink/15 bg-page">
      {/* Open or closed right now, and the phone number: what a client looks for first. */}
      <div className="on-dark bg-ink text-page">
        <div className="wrap flex min-h-[38px] items-center justify-between gap-4 text-[14px]">
          <p className="flex min-w-0 items-center gap-2.5">
            {status ? (
              <>
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 shrink-0 ${status.open ? 'bg-primary' : 'border border-page/70'}`}
                />
                <span className="truncate">
                  <span className="font-bold">{status.headline}</span>
                  <span className="tnum text-page/80"> · {status.detail}</span>
                </span>
              </>
            ) : (
              <span aria-hidden="true">&nbsp;</span>
            )}
          </p>
          {phone && (
            <a
              href={telHref(phone)}
              className="hidden shrink-0 items-center gap-1.5 font-bold text-page underline-offset-4 hover:underline sm:inline-flex"
            >
              <Phone size={14} aria-hidden="true" className="text-primary" />
              <span className="tnum">{phone}</span>
            </a>
          )}
        </div>
      </div>

      <div className="wrap flex h-[70px] items-center justify-between gap-3">
        <a href="#top" className="flex min-w-0 items-center gap-3 rounded">
          <BrandMark className="h-9 w-9 shrink-0" />
          <span className="line-clamp-2 font-display text-[17px] font-extrabold leading-[1.1] tracking-[-0.02em] min-[360px]:text-[19px] sm:text-[21px]">
            {name || (setup === 'loading' ? '' : SITE.fallbackName)}
          </span>
        </a>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded px-3 py-2 text-[15px] font-semibold text-ink-muted underline-offset-[6px] transition-colors duration-150 hover:text-ink hover:underline"
            >
              {l.label}
            </a>
          ))}
          <a href="#book" className="btn-primary ml-4">
            Book an appointment
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-1 lg:hidden">
          {phone && (
            <a href={telHref(phone)} className="btn-quiet h-11 w-11 px-0 sm:hidden" aria-label={`Call ${phone}`}>
              <Phone size={19} aria-hidden="true" />
            </a>
          )}
          <a href="#book" className="btn-primary hidden px-4 sm:inline-flex">
            Book
          </a>
          <button
            type="button"
            className="btn-quiet h-11 w-11 px-0 text-ink"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id={menuId} hidden={!open} className="border-t border-ink/15 bg-page lg:hidden">
        <nav aria-label="Mobile" className="wrap flex flex-col py-3">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="flex min-h-[48px] items-center border-b border-line px-1 font-display text-[18px] font-bold text-ink last:border-0"
            >
              {l.label}
            </a>
          ))}
          <a href="#book" onClick={() => setOpen(false)} className="btn-primary mt-4 w-full">
            Book an appointment
          </a>
        </nav>
      </div>
    </header>
  )
}
