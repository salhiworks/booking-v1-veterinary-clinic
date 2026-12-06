import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, ArrowLeft, Check, CheckCircle2, Loader2, Phone, RotateCw } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useClinic, useClinicIdentity } from '@/hooks/useClinic'
import { useBookingIntent } from '@/hooks/useBookingIntent'
import { businessNow, businessToday, dateKey } from '@/lib/businessTime'
import { openDays, slotsForDay, type Slot } from '@/lib/availability'
import { isOverlap, readableError } from '@/lib/dbErrors'
import { formatClock, formatDateKey, formatDuration, formatPrice, minutesOf, toDbTime } from '@/lib/time'
import { telHref } from '@/lib/links'
import { NOTES_MAX, validateDetails, type DetailErrors, type ClientDetails } from '@/lib/validation'
import { COPY, SITE } from '@/config'
import type { Service } from '@/types/database'
import { DayStrip, type DayOption } from './booking/DayStrip'
import { SetupNotice } from './booking/SetupNotice'

type Step = 1 | 2 | 3 | 'done'

const STEPS: { n: 1 | 2 | 3; label: string }[] = [
  { n: 1, label: 'Visit' },
  { n: 2, label: 'Date & time' },
  { n: 3, label: 'Details' },
]

/** On phones the current step gets the wider column so its label fits at 320 px. */
const STEP_COLS: Record<1 | 2 | 3, string> = {
  1: 'grid-cols-[3fr_1fr_1fr]',
  2: 'grid-cols-[1fr_3fr_1fr]',
  3: 'grid-cols-[1fr_1fr_3fr]',
}

const EMPTY: ClientDetails = { full_name: '', email: '', phone: '', notes: '' }

interface Receipt {
  service: Service
  date: string
  start: Date
  end: Date
  name: string
  email: string
  phone: string
}

export function Booking() {
  const { setup, services, hours, blocked, busy, settings, timeZone, reload, reloadBusy } = useClinic()
  const { name: clinicName, phone: clinicPhone } = useClinicIdentity()
  const { intent } = useBookingIntent()

  const [step, setStep] = useState<Step>(1)
  const [serviceId, setServiceId] = useState<string | null>(null)
  const [day, setDay] = useState<string | null>(null)
  const [startMin, setStartMin] = useState<number | null>(null)
  const [details, setDetails] = useState<ClientDetails>(EMPTY)
  const [errors, setErrors] = useState<DetailErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const moveFocus = useRef(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  const service = services.find((s) => s.id === serviceId) ?? null

  // Bookable days and their free times, on the clinic's clock.
  const days: DayOption[] = useMemo(() => {
    if (!timeZone || !service || busy.status !== 'ready') return []
    const now = businessNow(timeZone)
    return openDays(hours, blocked, businessToday(timeZone), SITE.bookableDays)
      .filter((d) => dateKey(d) <= busy.to)
      .map((d) => ({
        day: d,
        key: dateKey(d),
        free: slotsForDay({ day: d, service, hours, blocked, busy: busy.slots, settings, now }).length,
      }))
  }, [timeZone, service, busy, hours, blocked, settings])

  const slots: Slot[] = useMemo(() => {
    if (!timeZone || !service || !day || busy.status !== 'ready') return []
    const d = days.find((x) => x.key === day)
    if (!d) return []
    return slotsForDay({ day: d.day, service, hours, blocked, busy: busy.slots, settings, now: businessNow(timeZone) })
  }, [timeZone, service, day, days, busy, hours, blocked, settings])

  const slot = slots.find((s) => minutesOf(s.start) === startMin) ?? null

  // Pick the first day with free times once the times are known (or when the visit changes).
  useEffect(() => {
    if (step !== 2 || !days.length) return
    const current = days.find((d) => d.key === day)
    if (!current || current.free === 0) {
      const first = days.find((d) => d.free > 0)
      setDay(first ? first.key : null)
    }
  }, [step, days, day])

  // A chosen time that is no longer free is dropped (for example after the busy times refresh).
  useEffect(() => {
    if (startMin !== null && busy.status === 'ready' && day && !slot && days.length) setStartMin(null)
  }, [startMin, busy.status, day, slot, days.length])

  // "Book" on a service, or "Request this time" in the hero.
  useEffect(() => {
    if (!intent) return
    setNotice(null)
    setReceipt(null)
    if (intent.serviceId && services.some((s) => s.id === intent.serviceId)) {
      const next = intent.startMinutes !== undefined ? 3 : 2
      setServiceId(intent.serviceId)
      setDay(intent.date ?? null)
      setStartMin(intent.startMinutes ?? null)
      if (next !== step) {
        moveFocus.current = true
        setStep(next)
      } else {
        requestAnimationFrame(() => revealStep(cardRef.current, headingRef.current))
      }
    } else {
      // "Book an appointment" (no visit chosen yet): go to the booking section and its heading.
      if (!serviceId || step === 'done') setStep(1)
      requestAnimationFrame(() => revealStep(sectionRef.current, titleRef.current))
    }
    // Only react to a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent?.nonce])

  // After a user action changes the step, bring the step card into view (below the sticky header)
  // and move focus to the new step's heading so keyboard and screen-reader users follow along.
  // Never on the first render: moveFocus is only set by user actions.
  useEffect(() => {
    if (moveFocus.current) {
      moveFocus.current = false
      revealStep(cardRef.current, headingRef.current)
    }
  }, [step])

  const go = (s: Step) => {
    moveFocus.current = true
    setStep(s)
  }

  const chooseService = (id: string) => {
    if (id !== serviceId) {
      setServiceId(id)
      setStartMin(null)
    }
    setNotice(null)
    go(2)
  }

  const update = (field: keyof ClientDetails) => (e: { target: { value: string } }) => {
    const value = e.target.value
    setDetails((d) => ({ ...d, [field]: value }))
    if (errors[field]) setErrors((x) => ({ ...x, [field]: undefined }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!service || !day || !slot || submitting) return
    const found = validateDetails(details)
    setErrors(found)
    const firstBad = (['full_name', 'email', 'phone', 'notes'] as const).find((k) => found[k])
    if (firstBad) {
      // Scroll first (scroll-margin keeps the field and its label below the sticky header), then
      // focus without a second scroll: a focus-driven smooth scroll would ignore scroll-margin.
      const field = document.getElementById(`bk-${firstBad}`)
      if (field) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        field.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
        field.focus({ preventScroll: true })
      }
      return
    }
    setSubmitting(true)
    setNotice(null)
    const start = minutesOf(slot.start)
    // Insert only — visitors may send a request but never read bookings back.
    const { error } = await supabase.from('appointments').insert({
      full_name: details.full_name.trim(),
      email: details.email.trim(),
      phone: details.phone.trim(),
      service_id: service.id,
      appointment_date: day,
      start_time: toDbTime(start),
      end_time: toDbTime(start + service.duration_minutes),
      status: 'pending',
      notes: details.notes.trim() || null,
    })
    setSubmitting(false)
    if (error) {
      if (isOverlap(error)) {
        setNotice('That time was just booked. Please choose another time.')
        setStartMin(null)
        reloadBusy()
        go(2)
      } else {
        setNotice(readableError(error))
      }
      return
    }
    setReceipt({
      service,
      date: day,
      start: slot.start,
      end: slot.end,
      name: details.full_name.trim(),
      email: details.email.trim(),
      phone: details.phone.trim(),
    })
    reloadBusy()
    go('done')
  }

  const startOver = () => {
    setReceipt(null)
    setDetails(EMPTY)
    setErrors({})
    setServiceId(null)
    setDay(null)
    setStartMin(null)
    setNotice(null)
    go(1)
  }

  const price = service ? formatPrice(service.price) : null

  return (
    <section ref={sectionRef} id="book" aria-labelledby="book-title" className="scroll-mt-28">
      <div className="wrap py-16 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
          <div className="lg:col-span-7">
            <p className="eyebrow">Request a visit</p>
            <h2 ref={titleRef} id="book-title" tabIndex={-1} className="mt-3 text-[34px] outline-none sm:text-[44px]">
              Book an appointment
            </h2>
            <p className="mt-4 max-w-[36rem] text-[17px] text-ink-muted">
              Three short steps. Your request stays pending until the clinic confirms it.
            </p>
          </div>
        </div>

        {setup === 'loading' ? (
          <div className="mt-10 border border-ink bg-paper p-6 sm:p-8" aria-busy="true">
            <span className="sr-only" role="status">
              Loading the booking form…
            </span>
            <div className="skeleton h-5 w-48" />
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="skeleton h-[84px]" />
              ))}
            </div>
          </div>
        ) : setup !== 'ready' ? (
          <SetupNotice state={setup} phone={clinicPhone} onRetry={reload} />
        ) : services.length === 0 ? (
          <div className="mt-10 border border-ink bg-paper p-6 sm:p-8">
            <p className="text-[17px]">No visits are open for online booking right now.</p>
            {clinicPhone && (
              <a href={telHref(clinicPhone)} className="btn-primary mt-5">
                <Phone size={17} aria-hidden="true" /> Call {clinicPhone}
              </a>
            )}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div ref={cardRef} className="min-w-0 scroll-mt-32 border border-ink bg-paper p-5 sm:p-8 lg:col-span-8">
              {step !== 'done' && (
                <ol className={`mb-8 grid gap-2 sm:grid-cols-3 ${STEP_COLS[step]}`} aria-label="Booking steps">
                  {STEPS.map(({ n, label }) => {
                    const current = step === n
                    const complete = typeof step === 'number' && n < step
                    const inner = (
                      <>
                        <span
                          className={`tnum flex h-7 w-7 shrink-0 items-center justify-center border text-[13px] font-bold ${
                            current ? 'border-ink bg-primary text-ink' : complete ? 'border-ink bg-ink text-page' : 'border-ink/30 text-ink-muted'
                          }`}
                          aria-hidden="true"
                        >
                          {complete ? <Check size={14} strokeWidth={3} /> : n}
                        </span>
                        <span className={`truncate text-[14px] ${current ? "font-bold text-ink" : "sr-only text-ink-muted sm:not-sr-only"}`}>
                          {label}
                          {complete && <span className="sr-only"> (done, go back to change)</span>}
                        </span>
                      </>
                    )
                    return (
                      <li
                        key={n}
                        aria-current={current ? 'step' : undefined}
                        className={`border-t-[3px] pt-3 ${current || complete ? 'border-ink' : 'border-ink/20'}`}
                      >
                        {complete ? (
                          <button type="button" onClick={() => go(n)} className="flex min-h-[44px] w-full items-center gap-2 rounded text-left">
                            {inner}
                          </button>
                        ) : (
                          <div className="flex min-h-[44px] items-center gap-2">{inner}</div>
                        )}
                      </li>
                    )
                  })}
                </ol>
              )}

              {notice && step !== 'done' && (
                <div role="alert" className="mb-6 flex gap-3 rounded-md border border-danger/40 bg-danger-soft px-4 py-3 text-[15px] text-danger">
                  <AlertCircle size={19} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <p className="font-bold">{notice}</p>
                </div>
              )}

              <div key={String(step)} className="animate-fade">
                {step === 1 && (
                  <fieldset>
                    <legend className="contents">
                      <h3 ref={headingRef} tabIndex={-1} className="text-[22px] outline-none">
                        Which visit would you like?
                      </h3>
                    </legend>
                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {services.map((s) => {
                        const on = s.id === serviceId
                        const p = formatPrice(s.price)
                        return (
                          <button
                            key={s.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => chooseService(s.id)}
                            className={`flex min-h-[84px] items-start justify-between gap-3 rounded-md border p-4 text-left transition-colors duration-150 ${
                              on ? 'border-ink bg-primary ring-1 ring-ink' : 'border-ink/55 bg-white hover:border-ink'
                            }`}
                          >
                            <span>
                              <span className="block font-display text-[18px] font-bold leading-tight text-ink">{s.name}</span>
                              <span className={`tnum mt-1 block text-[15px] ${on ? 'text-ink' : 'text-ink-muted'}`}>
                                {formatDuration(s.duration_minutes)}
                                {p ? ` · ${p}` : ''}
                              </span>
                            </span>
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border ${
                                on ? 'border-ink bg-ink text-primary' : 'border-ink/60 bg-white'
                              }`}
                            >
                              {on && <Check size={14} strokeWidth={3} />}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>
                )}

                {step === 2 && service && (
                  <div>
                    <h3 ref={headingRef} tabIndex={-1} className="text-[22px] outline-none">
                      Choose a date and time
                    </h3>
                    <p className="mt-1 text-[15px] text-ink-muted">
                      {service.name} · {formatDuration(service.duration_minutes)}. Times are shown in the clinic’s local time.
                    </p>
                    <div className="mt-6">
                      {busy.status === 'error' ? (
                        <div role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-4 text-danger">
                          <p className="font-bold">We couldn’t load the available times. Please try again.</p>
                          <button type="button" onClick={reloadBusy} className="btn-secondary mt-3">
                            <RotateCw size={16} aria-hidden="true" /> Try again
                          </button>
                        </div>
                      ) : busy.status !== 'ready' ? (
                        <div aria-busy="true">
                          <span className="sr-only" role="status">
                            Loading available times…
                          </span>
                          <div className="flex gap-2 overflow-hidden">
                            {Array.from({ length: 7 }, (_, i) => (
                              <div key={i} className="skeleton h-[84px] w-[68px] shrink-0" />
                            ))}
                          </div>
                          <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {Array.from({ length: 8 }, (_, i) => (
                              <div key={i} className="skeleton h-12" />
                            ))}
                          </div>
                        </div>
                      ) : days.every((d) => d.free === 0) ? (
                        <div className="rounded-md bg-band p-5">
                          <p className="font-bold">There are no free times for this visit in the next few weeks.</p>
                          <p className="mt-1 text-ink-muted">Please choose another visit, or call us and we’ll help.</p>
                        </div>
                      ) : (
                        <>
                          <DayStrip days={days} selected={day} onSelect={(k) => { setDay(k); setStartMin(null) }} />
                          <TimeGrid slots={slots} selected={startMin} onSelect={setStartMin} dayLabel={day ? formatDateKey(day) : ''} />
                        </>
                      )}
                    </div>
                    <div className="mt-8 flex flex-col-reverse gap-3 border-t border-ink/20 pt-6 sm:flex-row sm:items-center sm:justify-between">
                      <button type="button" onClick={() => go(1)} className="btn-quiet self-start">
                        <ArrowLeft size={17} aria-hidden="true" /> Change visit
                      </button>
                      <button type="button" disabled={!slot} onClick={() => { setNotice(null); go(3) }} className="btn-primary h-[52px] px-8">
                        {slot ? `Continue with ${slot.label}` : 'Choose a time to continue'}
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && service && (
                  <form onSubmit={submit} noValidate>
                    <h3 ref={headingRef} tabIndex={-1} className="text-[22px] outline-none">
                      Your details
                    </h3>
                    <p className="mt-1 text-[15px] text-ink-muted">We only use these to confirm your appointment.</p>
                    {!slot && busy.status === 'ready' && (
                      <div role="alert" className="mt-5 rounded-md border border-warn/30 bg-warn-soft p-4 text-warn">
                        <p className="font-bold">That time is no longer free. Please choose another time.</p>
                        <button type="button" className="btn-secondary mt-3" onClick={() => go(2)}>
                          Choose another time
                        </button>
                      </div>
                    )}
                    <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <Field id="bk-full_name" label="Full name" error={errors.full_name} className="sm:col-span-2">
                        <input
                          id="bk-full_name"
                          className="input"
                          value={details.full_name}
                          onChange={update('full_name')}
                          autoComplete="name"
                          maxLength={100}
                          aria-invalid={Boolean(errors.full_name)}
                          aria-describedby={errors.full_name ? 'bk-full_name-error' : undefined}
                        />
                      </Field>
                      <Field id="bk-email" label="Email" error={errors.email}>
                        <input
                          id="bk-email"
                          type="email"
                          inputMode="email"
                          className="input"
                          value={details.email}
                          onChange={update('email')}
                          autoComplete="email"
                          maxLength={254}
                          aria-invalid={Boolean(errors.email)}
                          aria-describedby={errors.email ? 'bk-email-error' : undefined}
                        />
                      </Field>
                      <Field id="bk-phone" label="Phone" error={errors.phone}>
                        <input
                          id="bk-phone"
                          type="tel"
                          inputMode="tel"
                          className="input tnum"
                          value={details.phone}
                          onChange={update('phone')}
                          autoComplete="tel"
                          maxLength={40}
                          aria-invalid={Boolean(errors.phone)}
                          aria-describedby={errors.phone ? 'bk-phone-error' : undefined}
                        />
                      </Field>
                      <Field
                        id="bk-notes"
                        label="Notes for the clinic (optional)"
                        error={errors.notes}
                        hint="Your pet’s name, species and age are welcome. Please don’t include medical history: we’ll go over it at the visit."
                        className="sm:col-span-2"
                      >
                        <textarea
                          id="bk-notes"
                          rows={3}
                          className="input resize-y"
                          value={details.notes}
                          onChange={update('notes')}
                          maxLength={NOTES_MAX}
                          aria-invalid={Boolean(errors.notes)}
                          aria-describedby={`bk-notes-hint${errors.notes ? ' bk-notes-error' : ''}`}
                        />
                      </Field>
                    </div>
                    <div className="mt-6 lg:hidden">
                      <Summary service={service} day={day} slot={slot} price={price} compact />
                    </div>
                    <EmergencyLine phone={clinicPhone} className="mt-6 lg:hidden" />
                    <div className="mt-8 flex flex-col-reverse gap-3 border-t border-ink/20 pt-6 sm:flex-row sm:items-center sm:justify-between">
                      <button type="button" onClick={() => go(2)} className="btn-quiet self-start">
                        <ArrowLeft size={17} aria-hidden="true" /> Change time
                      </button>
                      <button type="submit" disabled={submitting || !slot} className="btn-primary h-[52px] px-8">
                        {submitting ? (
                          <>
                            <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Sending…
                          </>
                        ) : (
                          'Request appointment'
                        )}
                      </button>
                    </div>
                  </form>
                )}

                {step === 'done' && receipt && (
                  <div role="status">
                    <div className="flex h-12 w-12 items-center justify-center border border-ink bg-primary text-ink">
                      <CheckCircle2 size={26} aria-hidden="true" />
                    </div>
                    <h3 ref={headingRef} tabIndex={-1} className="mt-5 text-[26px] outline-none">
                      Booking request received
                    </h3>
                    <p className="mt-2 max-w-xl text-[17px] text-ink-muted">
                      Thank you, {receipt.name.split(' ')[0]}. Your appointment is pending until {clinicName || 'the clinic'}{' '}
                      confirms it. We’ll confirm by email or phone.
                    </p>
                    <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-4 border border-ink/20 bg-band p-5 sm:grid-cols-2">
                      <SummaryRow label="Visit" value={receipt.service.name} />
                      <SummaryRow label="Date" value={formatDateKey(receipt.date)} />
                      <SummaryRow label="Time" value={`${formatClock(receipt.start)} – ${formatClock(receipt.end)}`} />
                      <SummaryRow label="Status" value="Pending confirmation" />
                      <SummaryRow label="We’ll contact you at" value={receipt.email} wide />
                    </dl>
                    <EmergencyLine phone={clinicPhone} className="mt-6" />
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                      <button type="button" onClick={startOver} className="btn-secondary">
                        Make another request
                      </button>
                      {clinicPhone && (
                        <a href={telHref(clinicPhone)} className="btn-quiet">
                          <Phone size={16} aria-hidden="true" /> Questions? Call {clinicPhone}
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <aside className="hidden lg:col-span-4 lg:block" aria-label="Your appointment">
              <div className="sticky top-36">
                {step !== 'done' && <EmergencyLine phone={clinicPhone} className="mb-6" />}
                {step === 'done' && receipt ? (
                  <Summary
                    service={receipt.service}
                    day={receipt.date}
                    slot={receipt}
                    price={formatPrice(receipt.service.price)}
                  />
                ) : (
                  <Summary service={step === 'done' ? null : service} day={day} slot={slot} price={price} />
                )}
                {clinicPhone && (
                  <p className="mt-5 px-1 text-[15px] text-ink-muted">
                    Prefer to talk to someone?{' '}
                    <a href={telHref(clinicPhone)} className="tnum link">
                      Call {clinicPhone}
                    </a>
                  </p>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  )
}

/** The one-line "Not for emergencies" note: shown before a request is sent and on the request-received screen. */
/**
 * Scroll `container` to the top of the view (below the sticky header) when `target` is not
 * comfortably visible, then focus `target` without a second scroll. Used only after user actions.
 */
function revealStep(container: HTMLElement | null, target: HTMLElement | null) {
  if (container && target) {
    const top = target.getBoundingClientRect().top
    const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0
    if (top < headerBottom + 8 || top > window.innerHeight * 0.6) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      container.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
    }
  }
  target?.focus({ preventScroll: true })
}

function EmergencyLine({ phone, className = '' }: { phone: string; className?: string }) {
  return (
    <p className={`border-l-4 border-primary py-1 pl-4 text-[15px] leading-relaxed text-ink ${className}`}>
      <span className="font-bold">Not for emergencies. </span>
      {COPY.emergency}
      {phone ? (
        <>
          {' '}or call the clinic at{' '}
          <a href={telHref(phone)} className="tnum link whitespace-nowrap">
            {phone}
          </a>
          .
        </>
      ) : (
        ' or call the clinic.'
      )}
    </p>
  )
}

function Field({
  id,
  label,
  error,
  hint,
  className = '',
  children,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}

function TimeGrid({
  slots,
  selected,
  onSelect,
  dayLabel,
}: {
  slots: Slot[]
  selected: number | null
  onSelect: (m: number) => void
  dayLabel: string
}) {
  const groups = [
    { label: 'Morning', items: slots.filter((s) => s.start.getHours() < 12) },
    { label: 'Afternoon', items: slots.filter((s) => s.start.getHours() >= 12 && s.start.getHours() < 17) },
    { label: 'Evening', items: slots.filter((s) => s.start.getHours() >= 17) },
  ].filter((g) => g.items.length)

  return (
    <div className="mt-6">
      <p className="text-[15px] font-bold text-ink">
        Time <span className="font-normal text-ink-muted">· {dayLabel}</span>
      </p>
      {slots.length === 0 ? (
        <p className="mt-3 rounded-md bg-band px-4 py-3 text-ink-muted">No free times on this day. Please choose another date.</p>
      ) : (
        groups.map((g) => (
          <div key={g.label} className="mt-4" role="group" aria-label={`${g.label} times`}>
            <p className="mb-2 text-[13px] font-bold uppercase tracking-[0.12em] text-ink-muted">{g.label}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
              {g.items.map((s) => {
                const m = minutesOf(s.start)
                const on = m === selected
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onSelect(m)}
                    className={`tnum min-h-[48px] whitespace-nowrap rounded-md border px-1 text-[14px] transition-colors duration-150 min-[360px]:text-[16px] ${
                      on ? 'border-ink bg-primary font-bold text-ink ring-1 ring-ink' : 'border-ink/55 bg-white text-ink hover:border-ink'
                    }`}
                  >
                    {s.label}
                  </button>
                )
              })}
            </div>
          </div>
        ))
      )}
    </div>
  )
}

function SummaryRow({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-[13px] uppercase tracking-[0.1em] text-ink-muted">{label}</dt>
      <dd className="tnum mt-0.5 break-words font-bold text-ink">{value}</dd>
    </div>
  )
}

function Summary({
  service,
  day,
  slot,
  price,
  compact = false,
}: {
  service: Service | null
  day: string | null
  slot: Pick<Slot, 'start' | 'end'> | null
  price: string | null
  compact?: boolean
}) {
  const rows = [
    { label: 'Visit', value: service?.name },
    { label: 'Date', value: day && service ? formatDateKey(day) : null },
    { label: 'Time', value: slot ? `${formatClock(slot.start)} – ${formatClock(slot.end)}` : null },
    { label: 'Length', value: service ? formatDuration(service.duration_minutes) : null },
    { label: 'Price', value: service ? price : null },
  ]
  return (
    <div className={compact ? 'border border-ink/20 bg-band p-4' : 'border border-ink bg-band p-6'}>
      <p className="font-display text-[18px] font-bold text-ink">Your appointment</p>
      <dl className={`mt-3 ${compact ? 'grid grid-cols-2 gap-3' : 'space-y-3'}`}>
        {rows
          .filter((r) => !compact || r.value)
          .map((r) => (
            <div key={r.label} className={compact ? '' : 'flex justify-between gap-4 border-b border-ink/15 pb-3 last:border-0 last:pb-0'}>
              <dt className="text-[14px] text-ink-muted">{r.label}</dt>
              <dd className={`tnum text-[15px] ${r.value ? 'font-bold text-ink' : 'text-ink-muted'} ${compact ? '' : 'text-right'}`}>
                {r.value || '—'}
              </dd>
            </div>
          ))}
      </dl>
      {!compact && <p className="mt-4 text-[14px] text-ink-muted">Pending until the clinic confirms it.</p>}
    </div>
  )
}
