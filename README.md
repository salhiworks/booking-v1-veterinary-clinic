# Veterinary Clinic Booking Website

A warm, practical veterinary clinic website with real online booking for routine visits and a
secure clinic dashboard. React + TypeScript + Vite, with Supabase for the database and sign-in.

- **For pet owners:** services with length and price, today's hours and whether the clinic is
  open now, what to bring to a first visit, and a three-step booking form (visit → date and time →
  details). Requests are saved as **pending** until the clinic confirms them.
- **For the clinic:** an overview, appointments (confirm, complete, cancel, reschedule), services,
  business hours, blocked dates and clinic settings, including the time zone.

The step-by-step guide for this template is
[Build a Veterinary Clinic Booking Website with Claude Code](https://profitstudio.app/video/veterinary-clinic-booking-website-claude-code).

## Not for emergencies

Online booking is for routine visits only (wellness exams, vaccinations, first visits and other
planned care). The site says so next to the booking form and in the hours panel, and points
people to an emergency vet or the clinic's phone number. Keep that message if you change the copy:
it lives in `COPY.emergency` in `src/config.ts`.

## 1. Set up Supabase

1. Create a Supabase project.
2. Create your admin user in **Authentication → Users** (email and password), and copy its **User ID**.
3. Open the **SQL Editor** and run the guide's **Full Setup SQL** for the Veterinary Clinic, with
   your User ID in place of `PASTE_YOUR_AUTH_USER_ID_HERE`. It creates the tables, the starter
   services and hours, the security rules and the booking rules.
4. In **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**.

Run the Full Setup SQL on a **new, empty** project only.

## 2. Run it on your computer

```bash
cp .env.example .env.local   # then paste your two values
npm install
npm run dev
```

`.env.local` needs exactly two values from **Supabase → Connect**:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_publishable_key
```

Use the **publishable** (or legacy anon) key. Never put a secret or `service_role` key in this
project: everything in a Vite build is public.

The website is at `/`. The dashboard sign-in is at `/admin`.

## 3. Deploy on Hostinger

1. Push this project to a GitHub repository.
2. In hPanel: **Websites → Create site → Web App → Import Git repository**, and choose the repository.
3. Make sure the **Framework preset** is **Vite** (build `npm run build`, output `dist`).
4. Add the two environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) and deploy.
   If you change them later, redeploy: Vite reads them at build time.
5. Open your live site, send a test request, and check that it appears in `/admin`.

`public/.htaccess` is included, so `/admin` and other pages still load after a refresh on
Apache/LiteSpeed hosting.

## How booking works

The database is the source of truth; the website follows the same rules.

- Visitors can **send** a request but never **read** bookings. Busy times come from the
  `get_booked_slots` function, which returns dates and times only.
- The database checks every request: opening hours, blocked dates, the minimum notice (on the
  clinic's clock, `clinic_settings.time_zone`), simple abuse limits, and **no overlapping
  bookings**. A request is always stored as `pending`; only the clinic confirms it.
- If two people choose the same time at once, the second sees "That time was just booked" and
  picks another time, without losing what they typed.
- Dates and times are shown exactly as stored, in the clinic's time zone.

## Customize

| What | Where |
| --- | --- |
| Clinic name, phone, email, address, time zone, slot interval, notice | Dashboard → **Clinic settings** (stored in `clinic_settings`: `clinic_name`, `clinic_phone`, `clinic_email`, `clinic_address`, `time_zone`, `slot_interval_minutes`, `booking_notice_hours`) |
| Services, prices, lengths | Dashboard → **Services** |
| Opening hours and closed days | Dashboard → **Business hours** and **Blocked dates** |
| Photos | `public/images` and `src/data/images.ts` |
| Colors and fonts | `tailwind.config.js` and `index.html` |
| Hero text, first-visit notes, emergency message | `COPY` in `src/config.ts` |
| Currency, locale, how many days can be booked | `src/config.ts` |
| Other page copy | `src/components/public/*` |

The dashboard calls the business name field **Clinic name**, and the people who book **clients**.

Keep the copy honest: don't add reviews, ratings, awards, credentials, accreditations or
statistics you can't back up, and don't promise treatments or outcomes.

## Privacy

The booking form collects a name, an email address, a phone number and an optional message. It
invites the pet's name, species and age, and asks clients not to include medical history: the
clinic goes over that at the visit. Nothing in this project makes a website compliant with
privacy laws (such as GDPR or state privacy laws) on its own. If you store client or patient
records, check what your clinic needs, including Supabase's own terms.

## Troubleshooting

**"Online booking isn't set up yet."** The Full Setup SQL hasn't been run in this Supabase project
yet, the two environment variables point to another project, or the clinic time zone isn't valid.
Check the values first, then the SQL, then **Clinic settings → Time zone**.

**"Online booking needs a database update."** This project was created with an earlier version of
the setup SQL. The Full Setup SQL is for a new, empty project; on an existing project it stops at
the first table that already exists.
- A site that isn't live yet: create a new Supabase project, run the latest Full Setup SQL, and
  update the two environment variables.
- A live site with real bookings: don't delete anything; contact Profit Studio support at
  https://profitstudio.app/support for help updating the existing database.

**"You are signed in, but you are not authorized as an admin."** Your user's id isn't in the
`admin_users` table. Add it in the SQL Editor:
`insert into admin_users (user_id) values ('your-user-id');`

**"This website isn't connected to its database yet."** The production build has no Supabase
values. Add both environment variables in your hosting settings and redeploy.

## Photography

All photos are used under the [Unsplash License](https://unsplash.com/license) (free for commercial
use). Thank you to the photographers:

- Hero: [Alexander Mass](https://unsplash.com/photos/veterinarian-examines-a-black-dachshunds-teeth-yme-xntjSKY)
- First visit, dog: [Ben Moreland](https://unsplash.com/photos/a-white-dog-standing-next-to-a-person-3mqJ8kymVJU)
- First visit, cat: [Werzk Luuuuuuu](https://unsplash.com/photos/person-holding-silver-tabby-cat-tDlo2ZPlQlU)

The people in the photos are not staff of any clinic using this template.
