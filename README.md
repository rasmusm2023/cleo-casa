# Cleo Casa

A reusable holiday-rental site. Public pages are pre-rendered HTML in English, Swedish, and Spanish. Availability, price, and the admin load in the browser. A booking is a request: nothing is paid on the site, and a pending request does not block the calendar.

Copying this for another property means changing the config, the content files, the photos, the environment, and the seed prices. Components do not contain the property name, colours, or copy.

## Local development

Node 20 or newer. The Netlify build uses Node 22.

```bash
npm install
npm run images
npx netlify dev
```

Copy `.env.example` to `.env` first and fill in the values you have. Empty Supabase variables are fine for looking at the static pages.

`netlify dev` serves the site and the Functions together (port 8888, Vite on 5173). `npm run dev` runs the site only. Booking email, the admin decision endpoint, and iCal sync need the Functions.

The page still builds when the Supabase variables are empty. The booking section then shows a clear unavailable state and the contact email.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Hosting files, static prerender, `404.html` |
| `npm run images` | AVIF and WebP sizes from `images-src/` |
| `npm test` | Pricing, availability, and iCal tests |
| `npm run typecheck` | Route types and `tsc` |
| `npm run lint` | ESLint |

Publish directory on Netlify: `build/client`. Leave the React Router runtime adapter off. This site is static HTML plus separate Functions. Turning on the adapter would try to server-render it.

## Environment

See `.env.example`.

| Name | Where |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Browser. Public by design. |
| `SUPABASE_SERVICE_ROLE_KEY` | Functions only. Never prefix with `VITE_`. |
| `RESEND_API_KEY`, `RESEND_FROM` | Functions only. `RESEND_FROM` must be an address on a domain you have verified in Resend. |
| `AIRBNB_ICAL_URL` | Secret Airbnb export link. If this is empty, the hourly job records an error and does not delete existing Airbnb blocks. |
| `ICAL_EXPORT_TOKEN` | Long random string. The export URL is `/api/calendar.ics?token=…`. |

The owner inbox is `contactEmail` in `src/site.config.ts`, not a separate env var.

Set the same variables in the Netlify UI for production. `SUPABASE_URL` is accepted as a fallback for the Functions if `VITE_SUPABASE_URL` is unset there.

## Supabase

1. Create a project.
2. Apply `supabase/migrations/20261212120000_init.sql` in the SQL editor (or `supabase db push` if you use the CLI).
3. Run `supabase/seed.sql`. The numbers are placeholders: base €120 a night, summer €175 from 15 June to 15 September (2026–2028, minimum 7 nights), cleaning €80, €20 per extra guest above 2, 10% weekly discount from 7 nights, max 4 guests, minimum 3 nights, check-in 16:00, check-out 11:00, reply within 24 hours.
4. In Authentication, invite the admin by email. There is no public sign-up.
5. Copy that user's id and insert it:

```sql
insert into public.admins (user_id) values ('00000000-0000-0000-0000-000000000000');
```

Admins cannot insert into `admins` from the browser. Add the next admin with SQL too.

Anonymous visitors can read `settings`, `seasons`, and the view `unavailable_ranges` (start, end, and booked or blocked). Airbnb rows appear as booked. They cannot read blocks, notes, requests, or sync runs. Requests are inserted only with the service role. Accept and decline run as `accept_booking` / `decline_booking`, which are granted to `service_role` only. A date clash returns HTTP 409.

## Resend

Verify the sending domain, then set `RESEND_FROM` to an address on it, for example `Cleo Casa <bookings@your-domain.com>`. Guest mail uses the language of the request. The owner mail uses `adminLanguage` (Swedish). If a decision email fails, the accept or decline still stands and the admin can resend it.

## Netlify

- Build command: `npm run build`
- Publish directory: `build/client`
- Functions directory: `netlify/functions` (esbuild)
- `ical-import` is scheduled `@hourly`. It also deletes request rows whose departure is more than 24 months ago, and that scheduled query keeps a free Supabase project from pausing. The calendar block stays, without the guest's details.
- `booking-request` is `POST /.netlify/functions/booking-request`
- `booking-decision` is `POST /.netlify/functions/booking-decision` with the admin's Supabase access token
- `/` redirects to the default language (HTTP 302). `/admin` is a client-side app, `noindex`, and is disallowed in `robots.txt`. Unknown URLs are the prerendered `404.html` (HTTP 404).

## Airbnb calendar, both ways

**Into this site.** In Airbnb, copy the listing's secret iCal URL into `AIRBNB_ICAL_URL`. The hourly job replaces rows with `source = 'airbnb'`. A range that would overlap a stay already on the calendar is skipped and counted on the admin calendar. Those days show a lock and cannot be edited in the browser.

**Out to Airbnb.** In Airbnb's calendar import, add:

```text
https://your-domain/api/calendar.ics?token=YOUR_ICAL_EXPORT_TOKEN
```

The file lists booked and blocked ranges only. Summaries are `Booked` or `Blocked`. Guest names are not included.

## How dates and prices work

Dates are `YYYY-MM-DD`. "Today" is the property timezone (`Europe/Madrid`). A stay occupies `[arrival, departure)`, so the checkout morning can be the next arrival.

- Each night uses the season that contains it. Seasons cannot overlap. Other nights use the base rate.
- Minimum stay comes from the arrival night's season, otherwise the base minimum.
- Optional check-in weekdays are ISO 1–7 (Monday–Sunday). Empty means any day.
- The weekly discount applies only to the nightly accommodation total, and only when the stay is long enough. It does not apply to the extra-guest fee or the cleaning fee.
- The extra-guest fee is per extra guest per night above the included guests.
- Money is integer cents. `quoteStay()` runs in the browser and again in the Function. The client's total is never stored.
- Pending requests do not create blocks. Accepting one does.

## Add a language

1. Add an entry to `languages` in `src/site.config.ts` (`code`, `label`, `short`, `intl`, `ogLocale`).
2. Add `src/content/<code>.ts` with `defineContent({ ... })`. A missing key is a type error.
3. Register it in `src/content/index.ts`. `contentCatalog` must cover every language or the build fails.
4. Add that code to `dayPickerLocales` in `src/lib/locales.ts` (import the locale from `react-day-picker/locale`).
5. Write the admin strings in that file too, if `adminLanguage` should change.
6. Rebuild. Prerender paths, hreflang, the language pill, and the sitemap all read the config.

## Photos

Masters live in `images-src/` as JPEG or PNG. `npm run images` writes `public/images/<name>-640|960|1280|1920.avif` and `.webp`, plus `og.jpg` from `hero`.

Keep these role names and change the alt text in the content files:

`hero`, `about`, `gallery-1` … `gallery-6`, `space-living`, `space-kitchen`, `space-bedroom`, `space-terrace`, `space-pool`

The files in the repo are Mediterranean stand-ins from Unsplash, not photographs of the flat. Replace them before launch. Photo ids, in the same order: `photo-1499793983690-e29da59ef1c2`, `photo-1600210492486-724fe5c67fb0`, `photo-1600585154340-be6161a56a0c`, `photo-1571896349842-33c89424de2d`, `photo-1616594039964-ae9021a400a0`, `photo-1507525428034-b723cf961d3e`, `photo-1613395877344-13d4a8e0d49e`, `photo-1618221195710-dd6b41faaea6`, `photo-1560448204-e02f11c3d0e2`, `photo-1556912173-46c336c7fd55`, `photo-1590490360182-c33d57733427`, `photo-1600607687939-ce8a6c25118c`, `photo-1540541338287-41700207dee6`.

## Placeholders to replace before launch

These are called out so a clone does not ship them as facts.

- Domain `https://cleocasa.example`, email `booking@example.com`, and the Instagram and Airbnb URLs in `src/site.config.ts`.
- Map pin `37.9775, -0.6822` (Torrevieja centre). Move it to the building.
- About stats and JSON-LD listing: 2 bedrooms, 1 bathroom, 4 guests, about 70 m². Keep `listing` in config aligned with the stats array in each content file. The communal pool is only a content item; delete that space and amenity if the property has no pool.
- Travel times in the area copy say about 45 minutes to Alicante (ALC) and about 45 minutes to Región de Murcia (RMU), and they are marked to verify.
- Reviews are sample quotes.
- Seed prices in `supabase/seed.sql`.
- The privacy page says what a request stores, why, and that rows are deleted 24 months after departure. It is draft copy for the owner to confirm, not legal advice.
- `public/favicon.svg` is generated from the sea colour by `npm run hosting`.

## Create a new site

Change only:

1. `src/site.config.ts` — name, domain, languages, default language, admin language, currency, timezone, contacts, coordinates, listing facts, theme tokens.
2. `src/content/en.ts`, `sv.ts`, `es.ts` — or whichever languages the config lists.
3. Photos under `images-src/` and `public/images/` (keep the role filenames, update alt text).
4. `.env` and the Netlify environment.
5. `supabase/seed.sql`, then re-run it on the new project and invite that site's admin.

Fonts are self-hosted (Plus Jakarta Sans and Fraunces, latin and latin-ext). Colours, radii, and shadows are CSS variables written from `theme` in the config. There are no tracking cookies.
