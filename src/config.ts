/**
 * Site-wide display settings that are not stored in the database.
 * Everything about the clinic itself (name, contact details, services, prices,
 * hours) comes from Supabase and is edited in the dashboard.
 */
export const SITE = {
  /** Used to format prices and dates. */
  locale: 'en-US',
  /** ISO currency code for service prices. */
  currency: 'USD',
  /** Shown while the clinic settings load, and if none exist yet. */
  fallbackName: 'Veterinary Clinic',
  /** How many open days the booking calendar offers. */
  bookableDays: 21,
}

/**
 * Lines that have no database field. Short, generic and kept here so the owner can
 * edit them in one place. Nothing in them is a fact about a particular clinic.
 */
export const COPY = {
  heroEyebrow: 'Veterinary clinic · Dogs and cats',
  heroTitle: 'Routine visits for dogs and cats, booked online.',
  // \u00a0 keeps "Pick a free time" together so the line never breaks after "Pick a".
  heroLine: 'Wellness exams, vaccinations and first visits. Pick\u00a0a\u00a0free\u00a0time; the clinic confirms every request.',
  /** The "First visit with us" board: three plain notes. */
  firstVisit: [
    {
      title: 'Bring previous records',
      body: 'If your pet has seen another vet, bring any records you have, or ask that clinic to send them.',
    },
    {
      title: 'On a leash or in a carrier',
      body: 'Dogs on a short leash, cats and small pets in a closed carrier. It keeps the waiting room calm for everyone.',
    },
    {
      title: 'Arrive 10 minutes early',
      body: 'A few minutes to check in and settle your pet before the visit starts.',
    },
  ],
  /** Shown next to the hours, in the booking section and on the request-received screen. */
  emergency: 'Online booking is for routine visits only. If your pet needs urgent care, go to an emergency vet',
}
