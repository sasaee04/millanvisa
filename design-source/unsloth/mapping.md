# Unsloth pages → Milan Visa app routes

Source: Unsloth Studio chat `__LOCALID_7EtMwox` (167 messages). The list of 40 comes from message 137, where Unsloth named the files. App source: `sasaee04/millanvisa` `main` at commit `81c8be1`.

Every HTML file was cut byte-for-byte from its code block in the chat. `manifest.json` records the source message and the SHA-256 of each file.

## How to read the mapping

- **EXISTING `/route`**: the design replaces the look of that route. Keep the route's real data, auth, roles, payments and CRM logic.
- **NEW `/route`**: the app has no matching route. The route shown is only a proposal.
- **SKIP**: the page duplicates another design, is only a layout, or does not fit the app. The reason is given.

The app is an internal staff CRM/BPMS. `/` is the staff dashboard. Public pages are `/apply`, `/book`, `/track`, `/p/[token]` (applicant portal) and `/pay/[token]`. Staff sign-in comes from the hosting platform's identity, so the app has no login page.

## The 40 pages from Unsloth's list

| # | Unsloth file | Purpose | Match | Note |
|---|---|---|---|---|
| 1 | `index.html` | Public landing page with a Spain background video and an AI hero | SKIP | Pure marketing landing. The app's `/` is the staff dashboard. If a public landing is wanted, the proposed route is `/welcome`. **The latest HTML (msg 135) is a shortened copy**: it lost the visa card, the digital-twin card and the 3 stats. The fuller earlier version is `pages/alternates/index.v5-msg129.html`, and `later-tsx/page.tsx` (msg 145) is a TSX port that still has the stats. |
| 2 | `auth.html` | Login page (email/mobile + password) | SKIP | The app has no login page. Sign-in is handled by the host platform identity (`cursor/identity.js`). Do not add password auth. |
| 3 | `dashboard.html` | Applicant dashboard: case status, counters, 4-step progress | EXISTING `/p/[token]` | Applicant portal. `/` is the staff dashboard, so use this design for the portal, not for `/`. |
| 4 | `documents.html` | Document upload (drag and drop) and status of required documents | EXISTING `/documents` | Staff documents page. The portal `/p/[token]` also has a checklist. |
| 5 | `application-form.html` | Multi-step visa application form | EXISTING `/apply` | Only step 1 has fields. Steps 2–4 (destination, education/work history, review) were never designed. |
| 6 | `admin.html` | Admin panel listing user visa applications | EXISTING `/cases` | The table is a list of cases. `/admin` is the admin overview, which has its own sub-pages. |
| 7 | `crm.html` | CRM pipeline / client kanban | EXISTING `/pipeline` | Keep the dnd-kit kanban and its data. Unsloth's own later TSX draft is `later-tsx/pipeline-page.tsx` (msg 155). |
| 8 | `ai-chat.html` | Chat page with the AI assistant (MillanAI) | NEW `/assistant` | The app has an `AiPanel` component and `/api/assistant`, but no chat page. |
| 9 | `wallet.html` | E-wallet and invoice/payment history | EXISTING `/finance` | Keep invoices, receipts and payment logic. |
| 10 | `tracking.html` | Case tracking timeline with progress | EXISTING `/track` | Public tracking shows only first name and stage. Keep that limit. `/cases/[id]` is the staff case detail. |
| 11 | `services.html` | Services and visa types (latest version, with AI assistant) | EXISTING `/catalog` | The earlier version is in `pages/alternates/services.v1-msg37.html`. |
| 12 | `blog.html` | Blog / migration articles | NEW `/blog` | Marketing content. |
| 13 | `faq.html` | FAQ and help center | EXISTING `/kb` | Closest match: visa knowledge base. Or NEW `/faq`. |
| 14 | `testimonials.html` | Success stories and client reviews | NEW `/testimonials` | Marketing content. |
| 15 | `contact.html` | Contact us, offices, contact form | NEW `/contact` | The message textarea is broken in the source (`<rows="4">…</rows>` instead of `<textarea>`). |
| 16 | `pricing.html` | Pricing and service plans | NEW `/pricing` | Marketing content. The app has no public prices. |
| 17 | `terms.html` | Terms and privacy | EXISTING `/privacy` |  |
| 18 | `referral.html` | Refer-a-friend / affiliate | NEW `/referral` |  |
| 19 | `booking.html` | Consultation booking: session type, calendar, time slots | EXISTING `/booking` | Staff booking. The public booking page `/book` can use the same design. Keep the booking logic. |
| 20 | `countries.html` | Country and visa-condition guides | NEW `/countries` | Could also live inside `/kb`. |
| 21 | `ai-results.html` | AI visa-chance assessment report (latest version) | NEW `/assessment/results` | The earlier version is in `pages/alternates/ai-results.v1-msg59.html`, and that earlier version has unbalanced `<main>`/`<div>` tags. |
| 22 | `resume.html` | Immigration resume builder (education, work, languages) | NEW `/resume` | Shows sample records only. No input fields were designed. |
| 23 | `checklist.html` | Pre-embassy task checklist | EXISTING `/cases/[id]` | The checklist lives inside the case detail and the portal `/p/[token]` (API `/api/checklist`). Only 4 of the 9 tasks are shown. |
| 24 | `currency.html` | Embassy fee and currency calculator | NEW `/currency` |  |
| 25 | `partner.html` | Partner lawyers portal | NEW `/partner` |  |
| 26 | `feedback.html` | Customer satisfaction survey (stars, NPS, comment) | NEW `/feedback` |  |
| 27 | `security.html` | Account security and activity history | EXISTING `/audit` | Closest match: change log. |
| 28 | `interview-sim.html` | AI embassy interview simulator | NEW `/interview-sim` |  |
| 29 | `forum.html` | Community Q&A forum | NEW `/forum` |  |
| 30 | `ticketing.html` | Support ticket list | NEW `/tickets` | `/inbox` is the omnichannel inbox, which is a different thing. The "new ticket" form was not designed. |
| 31 | `archive.html` | Document version archive | EXISTING `/documents` | Same route as `documents.html`. Use it as the archive/version view inside `/documents`. |
| 32 | `translation.html` | AI document translation | NEW `/translation` |  |
| 33 | `remittance.html` | Currency remittance tracking | NEW `/remittance` |  |
| 34 | `embassy-tracker.html` | Live embassy appointment-slot tracker | NEW `/embassy-tracker` |  |
| 35 | `travel-planner.html` | Travel and temporary accommodation planner | NEW `/travel-planner` |  |
| 36 | `super-admin.html` | Executive analytics dashboard | EXISTING `/reports` | Management report. |
| 37 | `widgets.html` | Advanced visual widgets and charts dashboard | EXISTING `/admin/reports` | Report builder. It overlaps `super-admin.html`. |
| 38 | `sidebar-layout.html` | Base layout with a collapsible sidebar (w-72 ↔ w-20) | SKIP | This is a layout template, not a page. Use it as the reference for `AppShell`'s collapsible sidebar. Its collapse script is inline. |
| 39 | `instagram-seo.html` | Instagram AI admin (reels studio) and automatic SEO | EXISTING `/seo` | The Instagram/social part belongs to `/marketing`. |
| 40 | `users-management.html` | User and role management (RBAC) | EXISTING `/admin/users` | Roles are managed at `/admin/roles`. Keep server-side permission checks. |

## Other full pages in the thread (not on the list of 40)

| Unsloth file | Purpose | Match | Note |
|---|---|---|---|
| `support-chat.html` | Support chat with the case lawyer | EXISTING `/inbox` | Omnichannel inbox (WhatsApp, Telegram). |
| `settings.html` | Account settings: profile and password change | EXISTING `/settings` | There is no password auth in the app, so drop the password section or repurpose it. `/admin/settings` is system settings. |
| `assessment.html` | Online visa assessment quiz | NEW `/assessment` | Only question 1 of 4 was designed. |
| `notifications.html` | Notification center | NEW `/notifications` | The app only has a notifications dropdown in the top bar. |
| `digital-twin.html` | AI digital-twin command center and what-if scenarios | NEW `/digital-twin` |  |
| `ai-neural-hub.html` | Promo hero plus floating AI assistant widget | SKIP | Half promo page, half widget. The widget can become a floating component, e.g. next to `AiPanel`. |
| `marketing.html` | AI growth / digital marketing engine and ad copywriter | EXISTING `/marketing` |  |
| `biometric-buddy.html` | Interview biometric lab (webcam stress analysis) and buddy matcher | NEW `/biometric-buddy` | Overlaps `interview-sim.html`. |

## Summary

| Group | EXISTING | NEW | SKIP | Total |
|---|---|---|---|---|
| List of 40 | 18 | 19 | 3 (`index.html`, `auth.html`, `sidebar-layout.html`) | 40 |
| Other pages | 3 | 4 | 1 (`ai-neural-hub.html`) | 8 |
| **All** | **21** | **23** | **4** | **48** |

Two routes get more than one design: `/documents` (`documents.html` and `archive.html`) and, loosely, the reports area (`super-admin.html` → `/reports`, `widgets.html` → `/admin/reports`).

## Shared design system

- **Styling:** every page is standalone HTML that loads **Tailwind CSS from the CDN** (`<script src="https://cdn.tailwindcss.com">`). There is no shared stylesheet and no `tailwind.config`. The app already uses Tailwind CSS 4 through PostCSS (`@import "tailwindcss"` in `src/app/globals.css`), so the port should use the app's Tailwind and drop the CDN.
- **Font:** Vazirmatn, loaded from Google Fonts (`family=Vazirmatn:wght@300;400;500;600;700`, and 900 on the landing pages), with `body { font-family: 'Vazirmatn', sans-serif; }` in an inline `<style>`. The app already bundles Vazirmatn through `@fontsource/vazirmatn`.
- **Inline CSS:** 51 of the 55 HTML blocks only set the body font. Four pages add keyframe animations:
  - `ai-neural-hub.html`: `neural-pulse`
  - landing v2/v3 (alternates): `ambient-glow`, `flight-dash`
  - landing v4: `float-slow`
  - landing v5: `float-ai`
- **Direction:** `<html lang="fa" dir="rtl">` on every page.
- **Colors:** Tailwind palette. `slate` is the neutral, `indigo` (mainly indigo-600) is the primary/brand color, and `emerald`, `amber` and `red/rose` are status colors. Dark pages also use `violet`. This differs from the app's current navy/gold system (`--brand #1b365d`, `--gold #b0893e`, dark sidebar `#12243f`). The port has to decide which palette wins.
- **Light vs dark:**
  - Light pages: `bg-slate-50 text-slate-800`, white cards with `border-slate-100`, `rounded-2xl`/`rounded-3xl`, soft shadows.
  - Dark pages: `bg-slate-950 text-slate-100`, `bg-slate-900` cards, `border-slate-800`. These are the landing pages, CRM, admin analytics, marketing, Instagram/SEO, digital twin and similar pages.
  - The pages contain no `dark:` variants. Dark is a separate fixed design, not a theme toggle.
- **Layout:** 37 of the 55 HTML blocks use a right-hand sidebar `<aside>` that is `w-72`, `hidden lg:flex`.
  - Most sidebars are white (`bg-white border-l border-slate-100`).
  - Admin, dark and marketing pages use a dark sidebar (`bg-slate-900`).
  - The logo is a "M" tile plus "millan**visa**".
  - The main area has a header of height `h-20` with the page title and a profile avatar (Unsplash placeholder images).
  - `sidebar-layout.html` adds a collapse toggle (w-72 ↔ w-20) with an inline script.
  - The app's `AppShell` already has a collapsible sidebar (272px / 84px), a top bar, and a mobile bottom nav. Keep its role-based navigation filtering.
- **Shared JS:** `shared/app.js` (message 85) is a "MillanVisa Global Interactive Engine". It handles a dark-mode toggle (localStorage `millan_theme`), toasts, a mobile sidebar toggle, and mock form submits. **No page includes it** (no `app.js` reference anywhere). Its dark-mode toggle also has no effect, because the pages have no `dark:` classes. Treat it as optional behavior notes only.
- **External assets:** Unsplash placeholder photos, and background videos from Pexels (landing v4) and Mixkit (landing v5 and later). These are third-party URLs and may not load from Iran. Consider hosting them locally.
- **Content:** all names, numbers and statistics in the designs are placeholders (e.g. "علی رضایی", "۱,۲۰۰+ پرونده موفق"). Replace them with the app's real data.

## Other files in this folder

- `pages/alternates/`: older versions of pages that were redesigned later: `index` v1–v5 (messages 11, 123, 125, 127, 129), `services.v1-msg37.html`, `ai-results.v1-msg59.html`.
- `later-tsx/`: Unsloth's own later Next.js/TSX drafts. These are not HTML:
  - message 145: `layout.tsx`, `Sidebar.tsx`, `page.tsx` (landing)
  - message 155: `pipeline-page.tsx`
  
  They link to routes that do not exist in the app (`/auth/login`, `/dashboard`, `/dashboard/digital-twin`).
- `018_unsloth_forms.sql`: the form-builder seed prepared earlier from the forms inside these pages.
- `manifest.json`: source message and SHA-256 for every extracted file.

## Oddities

- `index.html` (latest HTML, msg 135): shortened compared with msg 129. See row 1.
- `contact.html`: broken `<rows>` tag instead of `<textarea>`.
- `pages/alternates/ai-results.v1-msg59.html`: unbalanced tags. The latest `ai-results.html` is fine.
- `application-form.html`, `assessment.html`, `checklist.html`, `resume.html`, `ticketing.html`: partial content, as noted above.
- No code block was left unclosed, and every HTML page ends with `</html>`.
