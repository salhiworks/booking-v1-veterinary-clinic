import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { dateKey } from '@/lib/businessTime'
import { SITE } from '@/config'

export interface DayOption {
  day: Date
  key: string
  free: number
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(SITE.locale, opts)
const wk = fmt({ weekday: 'short' })
const mo = fmt({ month: 'short' })
const full = fmt({ weekday: 'long', month: 'long', day: 'numeric' })

/** Dates as a horizontal strip of real buttons — thumb-friendly on phones, arrow buttons on larger screens. */
export function DayStrip({
  days,
  selected,
  onSelect,
}: {
  days: DayOption[]
  selected: string | null
  onSelect: (key: string) => void
}) {
  const scroller = useRef<HTMLDivElement>(null)

  // Keep the chosen day in view by scrolling the strip sideways only. Never scroll the page:
  // that would interrupt the scroll that brings the booking step into view.
  useEffect(() => {
    const strip = scroller.current
    if (!selected || !strip) return
    const el = strip.querySelector<HTMLElement>(`[data-day="${selected}"]`)
    if (!el) return
    const s = strip.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    let left: number | null = null
    if (r.left < s.left) left = strip.scrollLeft - (s.left - r.left) - 4
    else if (r.right > s.right) left = strip.scrollLeft + (r.right - s.right) + 4
    if (left === null) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    strip.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' })
  }, [selected])

  const nudge = (dir: 1 | -1) => {
    const el = scroller.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <div className="relative">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[15px] font-bold text-ink" id="day-strip-label">
          Date
        </p>
        <div className="hidden gap-1 sm:flex">
          <button type="button" className="btn-quiet h-10 w-10 px-0" aria-label="Earlier dates" onClick={() => nudge(-1)}>
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" className="btn-quiet h-10 w-10 px-0" aria-label="Later dates" onClick={() => nudge(1)}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div
        ref={scroller}
        role="group"
        aria-labelledby="day-strip-label"
        className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:thin]"
      >
        {days.map(({ day, key, free }) => {
          const on = key === selected
          const none = free === 0
          return (
            <button
              key={dateKey(day)}
              type="button"
              data-day={key}
              aria-pressed={on}
              disabled={none}
              aria-label={`${full.format(day)}${none ? ', fully booked' : `, ${free} free ${free === 1 ? 'time' : 'times'}`}`}
              onClick={() => onSelect(key)}
              className={`flex min-h-[84px] w-[68px] shrink-0 snap-start flex-col items-center justify-center rounded-md border text-center transition-colors duration-150 ${
                on
                  ? 'border-ink bg-primary text-ink ring-1 ring-ink'
                  : none
                    ? 'cursor-not-allowed border-dashed border-ink/30 bg-transparent text-ink-soft'
                    : 'border-ink/55 bg-white text-ink hover:border-ink'
              }`}
            >
              <span className={`text-[13px] ${on ? 'font-bold' : ''}`}>{wk.format(day)}</span>
              <span className="tnum font-display text-[22px] font-bold leading-tight">{day.getDate()}</span>
              <span className={`text-[12px] ${on ? 'text-ink' : 'text-ink-muted'}`}>{none ? 'Full' : mo.format(day)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
