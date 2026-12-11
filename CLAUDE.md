# Project: private couple's memories site

A private website for two people: shared photo "moments", countdowns, a bucket list and a
map. Hosted on GitHub Pages at https://gabrielhb08.github.io (user site, served from `/`).
The repo is PUBLIC. Personal context lives in `CLAUDE.local.md` (gitignored).

## Hard rules
- **No personal content in the repo.** No names, messages, letters, photos, dates or captions
  in code, JSON or assets. All content lives in Supabase and is fetched after login.
  The repo holds only layout, styling, animations and logic.
  Exception: the anniversary window dates (Dec 10–17) may be hardcoded; user OK'd it.
- **Never ask for or handle the real users' passwords.** The user creates both real accounts
  himself in the Supabase dashboard. Testing uses only the throwaway test account (username
  `test`); its login lives in the gitignored `test-account.local.md`. Claude does not type
  passwords into the site (they go to Supabase, a non-local host): the user signs in to the
  test account in the browser pane, then Claude tests from that session.
- **Everything sits behind login.** A logged-out visitor sees only a neutral, pretty login
  screen: no names, no photos, nothing personal.
- Ask the user before making decisions not covered here. He prefers being asked over guessing.

## Stack
- **Frontend:** React + Vite + **TypeScript**, npm (user knows React well). React Router with
  **BrowserRouter** (clean URLs, no `#`); refreshing a deep link on GitHub Pages 404s, so
  copy `index.html` to `404.html` at build time.
- **Language:** English only.
- **Public metadata:** tab title "Our time together"; add `noindex` (keeps it off search
  engines, doesn't affect access).
- **Animation:** Motion (formerly Framer Motion) for scroll-driven effects.
- **Styling:** plain CSS with variables. Soft, pastel look; pink gradient background
  (gently animated) on the hero. Not bold.
- **Backend:** Supabase (Auth + Postgres + Storage), free plan.
  - Two real accounts plus one throwaway **test account** (user can access it too), all
    created in the dashboard with "auto-confirm" (no emails sent); public sign-ups disabled.
  - **Password** login with a short **username** that maps to the user's real email
    (no magic links; an email could spoil the surprise). The mapping lives in Supabase: a
    database function callable before login that returns the email for an exact username.
    Emails never appear in the repo.
  - Row Level Security on every table: only authenticated users can read or write.
    Both users can create, edit and delete everything, **except anniversary content**
    (`anniversary_items`, `anniversary_slides`): read-only for everyone but the builder.
  - Project created with Data API on, "automatically expose new tables" **off** and
    "automatic RLS" **on**: every migration must explicitly `grant` table/function
    privileges to `authenticated` (and `anon` only for the username lookup), and enable RLS.
  - Schema managed as SQL migrations in the repo (Supabase CLI). User is new to Supabase:
    explain steps and walk through dashboard actions.
  - Photos in a **private** bucket, shown via signed URLs.
  - The anon key in frontend code is fine (public by design); RLS is the real protection.
  - Free projects pause after 7 days of inactivity: add a scheduled GitHub Action that
    pings the project every few days. (Done: `keep-supabase-awake.yml`, every 3 days,
    confirmed running.) **Risk after launch:** GitHub disables scheduled workflows after
    60 days without repo activity, which would let Supabase pause. Handle before Dec 10
    (e.g. the workflow itself keeps the repo active), or at least remind the user.
- **Deploy:** GitHub Actions builds with Vite and deploys to Pages on every push to `main`
  (replaces the old Jekyll workflow). Supabase URL and anon key come from repo
  secrets/vars at build time.
- **Workflow:** work on branches, merge to `main` to go live. Preview locally with
  `npm run dev` (also on the iPhone over home Wi-Fi). No hosted per-branch previews.
- **Map:** Leaflet with CARTO Positron/Voyager tiles (free, no key). Geocoding via
  OpenStreetMap Nominatim.
- **Time zones:** countdowns use the viewer's device time zone (users live in different ones).

## Devices
Exactly two layouts: **iPhone** (primary for viewing and uploading) and **laptop**.
- iPhone: single column, swipe gestures, nav reachable by thumb (bottom).
- Laptop: multi-column montage, small floating pill nav at the top.
- Suggest "Add to Home Screen" so Safari keeps the session.

## Photo uploads
- iPhone photos are often HEIC: convert to JPEG in the browser before upload.
- Resize in the browser (~2000px long edge, ~300–500 KB) and generate a thumbnail;
  Supabase image transforms are not on the free plan. 1 GB storage limit.
- Read the date taken from EXIF. Don't rely on GPS (iOS often strips it on browser upload):
  each moment has a location search box (geocode to lat/lng).
- No videos.

## Pages
1. **Home**: date-gated (see Anniversary mode).
   - Regular mode: full-screen pastel hero (photo collage + messages shown in **random**
     order), then on scroll it
     transitions into a montage of moments (masonry, grouped by month/year, newest first).
   - Montage: **one card per moment** (cover photo + title + date); tap opens the album.
2. **Moment (album)**: a trip/event with multiple photos, title, date, location and a short
   description. Swipeable gallery on iPhone. Photos ordered **by date taken** (no manual
   reordering); the cover photo is selectable.
   - Adding a moment is **photos first**: pick photos, the date is prefilled from the
     earliest date taken but stays **editable** (photo dates can be wrong), then title,
     location and description.
3. **Countdown**: events (birthdays, holidays, trips, anything); live countdowns, soonest
   first; `repeats_yearly` events compute their next occurrence (Feb 29 → Feb 28).
   Next event is a big hero card, the rest compact cards (2 columns on laptop). Big days
   with small h/m/s ticking (under a day h/m/s go big). Category = pastel tint only,
   emoji optional. Past one-time events go to a collapsed "Past events" section.
   Add/edit at `/countdown/new`, `/countdown/:id/edit`.
4. **Bucket list**: things to do together; check off, optionally link to the moment it became.
   Checklist rows, quick-add box at the top (newest first), tap an item to edit inline.
   Check-off plays a heart burst, then the item moves to "Done" with `done_on` (editable).
   Linked moment (picked from existing ones) shows its cover; tapping it opens the moment.
5. **Map**: pins for moments with a location; tapping a pin opens the moment.
6. **Manage**: add/edit/delete moments, photos, events, bucket items, messages (logged-in UI,
   e.g. "+ Add" buttons, not necessarily a separate page).

## Anniversary mode (fixed dates)
- **Dec 10 00:00 → Dec 17 23:59, America/Chicago.** Shown to **both** users.
- During the window the site shows ONLY the anniversary experience; the regular pages
  (montage, countdown, bucket list, map) are hidden.
- From **Dec 18** the regular site appears automatically, with no redeploy. Everything must
  be built, tested and deployed **before Dec 10**; nobody works on it during the week.
- Contents (all from Supabase, never in code):
  - a long letter
  - a photo slideshow
  - reasons I love you
  - favorite moments and trips (one combined section)
  - things I'm looking forward to
- Anniversary slides and items play in a **fixed order** (`sort_order`).
- **2026 only.** After Dec 17 the anniversary experience stays reachable (e.g. a small link
  or page), but it is no longer the star of the show.
- A one-time welcome animation on each user's first login during the window: an
  **envelope** that opens on tap; the card shows the builder's **greeting** (section
  `greeting` in `anniversary_items`), "Come in" fades into the site.
- Layout: **chapters** (cover, then one chapter per screen: letter, photos, reasons,
  **favorite moments and trips** (one combined chapter, section `favorite_moment`; the
  `trip` enum value is unused since Dec 1), looking forward; empty ones skipped), ←/dots/→ pill at the bottom.
  Slideshow is **swipe only** (no auto-play). "Looking forward" notes are **scattered**
  (seeded random tilt/width/offset per item, stable between visits), not a list.
- Builder-only editor at `/anniversary/edit` (links at the bottom of the home page; before
  Dec 10 only the builder sees them, after Dec 17 "Our anniversary" shows for both).
  `?preview=anniversary&welcome=1` replays the envelope.
- Build a way to preview both modes before launch (e.g. a `?preview=anniversary` /
  `?preview=regular` override that only works when logged in).

## Data model (agreed; source of truth is `supabase/migrations/`)
Most tables also have id (uuid), created_by (→ profiles) and created_at.
- `profiles`: id (= auth user), username (unique, lowercase), display_name, is_builder,
  first_seen_anniversary_at. Rows are inserted by hand in the SQL editor (usernames never
  go in the repo); users can only update their own display_name / first_seen flag.
- `moments`: title, description, date (start date only), location_name, lat, lng, cover_photo_id
- `moment_photos`: moment_id (cascade delete), photo_path, thumb_path, width, height
  (for masonry layout without jumps), taken_at, sort_order
- `events`: title, date, optional start_time, category (fixed enum: birthday | anniversary |
  holiday | trip | other, each with its own color/icon), repeats_yearly, emoji, notes
- `bucket_items`: title, notes, done, done_on, moment_id (nullable)
- `messages`: text (hero messages, random order)
- `anniversary_items`: section (`letter` | `reason` | `favorite_moment` | `looking_forward` |
  `trip`), title, body, one photo_path, optional moment_id (reuse an existing moment),
  sort_order
- `anniversary_slides`: photo_path, caption, sort_order
- Functions: `is_builder()`, `email_for_username(text)` (the only thing anon can call).
- Storage: private bucket `photos` (JPEG/PNG/WebP, 5 MB max). `moments/…` writable by any
  logged-in user; `anniversary/…` only by the builder. Deleting a row does NOT delete its
  files: the frontend must remove storage objects too.

## Plan (launch Dec 10)
| Week | Goal |
|---|---|
| Nov 5–11 | Vite + React scaffold, deploy workflow, Supabase project, tables + RLS, login screen |
| Nov 12–18 | Montage + moment album pages from Supabase; upload flow working on iPhone |
| Nov 19–25 | Anniversary mode + welcome moment + preview override; user starts adding real content |
| Nov 26–Dec 2 | Countdown, bucket list, pastel styling pass on both layouts |
| Dec 3–9 | Map; full test on a real iPhone with a test account; fixes; final deploy |

## Open questions
- Exact visual references (user is collecting Pinterest inspiration). Until then, use a
  placeholder pastel palette and font.- How she gets her password on Dec 10 (e.g. a card with a QR code to the site).

## Current state
- Scaffold done on branch `setup/foundation`: Vite + React + TS, BrowserRouter with
  placeholder pages, username login, mode switch with `?preview=` (`src/lib/mode.ts`),
  placeholder pastel CSS, `deploy.yml` + `keep-supabase-awake.yml` workflows (need repo
  variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`), Supabase CLI as a dev
  dependency (`npm run db:push`). Layout: `src/{lib,components,pages,styles}`.
- Moments + uploads built on branch `feature/moments-uploads` (Nov 22): photo processing
  in `src/lib/photos.ts` (heic-to lazy-loaded, exifr, canvas resize), data in
  `src/lib/moments.ts`, signed URLs in `src/lib/storage.ts`, pages `HomePage`, `MomentPage`
  (scroll-snap viewer), `MomentFormPage` (/moments/new, /moments/:id/edit). Photos order:
  taken_at, then sort_order (pick order). Tested end to end on localhost with generated
  JPEGs, and by the user on his iPhone over Wi-Fi (worked well).
- Installable web app: `public/manifest.webmanifest`, icons in `public/` (generated: white
  heart on the pastel gradient), `black-translucent` status bar, safe-area padding on
  `.page`, `.hero`, `.login`; `html` background matches the page.
- Anniversary mode built on branch `feature/anniversary-mode` (Nov 30): `src/lib/anniversary.ts`,
  `src/lib/profile.ts`, `AnniversaryPage`, `AnniversaryEditPage`, `EnvelopeWelcome` (Motion),
  styles in `src/styles/anniversary.css`. Migration `20261130120000` adds the `greeting`
  section. Tested end to end with the builder account and `__TEST` content (cleaned up).
- DB types: `src/lib/database.types.ts`, regenerate with `npm run db:types` after migrations.
- On Windows the agent's shells may not see Node on PATH; reload PATH from the registry
  and call `npm.cmd` / `npx.cmd` in PowerShell.
- Node.js LTS installed on the user's Windows laptop (via winget).
- Supabase project created: URL `https://lprdmfeandijaohzoytr.supabase.co` (the publishable
  key goes in `.env.local` and repo vars, not here). CLI is linked; initial schema migration
  applied (Nov 5). CLI v3 targets the local stack by default: always pass `--remote`
  (the `db:push` / `db:status` npm scripts do). Three accounts created with profiles
  (builder, partner, `test`). Live at https://gabrielhb08.github.io since Nov 22 (login page
  only; other pages are placeholders).
