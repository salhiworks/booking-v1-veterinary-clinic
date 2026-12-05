import type { BlockedDate, BusinessHours } from '@/types/database'
import { businessNow, businessToday, dateKey } from './businessTime'
import { hoursFor, isBlocked } from './availability'
import { formatDbTime as formatTime, toMinutes, WEEKDAYS } from './time'

/** A stored time with a no-break space, so "8:00 AM" never splits across lines. */
const formatDbTime = (t: string | null | undefined) => formatTime(t).replace(/\s/g, '\u00a0')

export interface OpenNow {
  open: boolean
  /** "Open now" or "Closed now". */
  headline: string
  /** "Until 6:00 PM", "Opens tomorrow at 8:00 AM"… */
  detail: string
}

/**
 * Open or closed right now, on the clinic's clock, from business_hours and blocked_dates.
 * Null until the data is known — never a guess.
 */
export function openNow(hours: BusinessHours[], blocked: BlockedDate[], timeZone: string | null): OpenNow | null {
  if (!timeZone || !hours.length) return null
  const today = businessToday(timeZone)
  const now = businessNow(timeZone)
  const nowM = now.getHours() * 60 + now.getMinutes()
  const h = isBlocked(today, blocked) ? null : hoursFor(today, hours)
  if (h && nowM >= toMinutes(h.start_time) && nowM < toMinutes(h.end_time)) {
    return { open: true, headline: 'Open now', detail: `Until ${formatDbTime(h.end_time)} today` }
  }
  if (h && nowM < toMinutes(h.start_time)) {
    return { open: false, headline: 'Closed now', detail: `Opens today at ${formatDbTime(h.start_time)}` }
  }
  for (let i = 1; i <= 14; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
    const next = isBlocked(d, blocked) ? null : hoursFor(d, hours)
    if (next) {
      const when = i === 1 ? 'tomorrow' : WEEKDAYS[d.getDay()]
      return { open: false, headline: 'Closed now', detail: `Opens ${when} at ${formatDbTime(next.start_time)}` }
    }
  }
  return { open: false, headline: 'Closed now', detail: 'No opening hours in the next two weeks' }
}

/**
 * Today's opening hours on the clinic's clock: "8:00 AM – 6:00 PM", or "Closed today" on a closed
 * or blocked day. Null until the data is known.
 */
export function hoursToday(hours: BusinessHours[], blocked: BlockedDate[], timeZone: string | null): string | null {
  if (!timeZone || !hours.length) return null
  const today = businessToday(timeZone)
  const h = isBlocked(today, blocked) ? null : hoursFor(today, hours)
  return h ? `${formatDbTime(h.start_time)} – ${formatDbTime(h.end_time)}` : 'Closed today'
}

/** Today's opening hours on the clinic's clock, in words. Null until the data is known. */
export function todayStatus(hours: BusinessHours[], blocked: BlockedDate[], timeZone: string | null): string | null {
  const s = openNow(hours, blocked, timeZone)
  return s ? `${s.headline} · ${s.detail}` : null
}

/** True when `key` (YYYY-MM-DD) is today on the clinic's clock. */
export function isTodayKey(key: string, timeZone: string | null) {
  return Boolean(timeZone) && dateKey(businessToday(timeZone as string)) === key
}
