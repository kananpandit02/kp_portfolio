# Kanan Pandit — Professional Portfolio

Personal website showcasing AI/ML engineering experience, education, projects and technical skills.

**Live website:** [kananpanditportfolio.netlify.app](https://kananpanditportfolio.netlify.app/)

## Overview

- Professional experience, skills, education and project case studies
- Downloadable resume and professional contact information
- KAI portfolio assistant
- Static HTML/CSS frontend with JavaScript and Netlify configuration

## Repository map

| Path | Purpose |
|---|---|
| `index.html` | Homepage |
| `projects.html`, `case-studies.html` | Project showcase |
| `experience.html`, `skills.html`, `education.html` | Professional profile |
| `chatbot/` | Assistant assets and implementation |
| `scripts/` | Assistant tooling and tests |
| `netlify.toml` | Deployment configuration |

## Local development and tests

Open the static site using a local HTTP server, for example `python -m http.server 8000`. Some assistant and contact features may require additional backend configuration.

For the Node-based assistant tooling:

```sh
npm install
npm run test:kai
```

Browser test command: `npm run test:kai:browser`. See package.json and the existing project configuration for prerequisites. These commands are documented, not independently executed in this documentation update.

## Business enquiry setup (Phase 2)

The Business page uses a dedicated Netlify function at `/api/business-enquiry`. The existing Contact page is unchanged. The new form has no enquiry database or public message-list endpoint. It sends the submitted details as a plain-text email through Resend, with a fixed configured recipient and the visitor's validated email as reply-to. It does not send automated emails to visitors.

Before enabling live delivery, configure these server-side environment variables in Netlify, including the appropriate branch/deploy context:
- `BUSINESS_RESEND_API_KEY` — a Resend sending API key.
- `BUSINESS_EMAIL_FROM` — authorized sender address (use a verified sending domain for production; Resend's test sender is limited to your account email).
- `BUSINESS_EMAIL_TO` — the portfolio owner's receiving address, e.g. `kananpandit02@gmail.com`.

Never put the API key in HTML, client JS, or a committed .env file. The function returns an error, not a success reference, when credentials are missing or email provider acceptance cannot be confirmed. A confirmed provider acceptance is not a guarantee of inbox delivery. Unchanged retries reuse an idempotency key for the provider's 24-hour window; submissions are not persisted by the site's application. The email provider and recipient mailbox retain messages according to their settings.

The function enforces same-origin JSON POSTs, payload size bounds, field allowlists, consent, a bot honeypot, and Netlify's per-IP/domain rate-limit configuration (5 requests per 60 seconds). Deployment must verify the actual Netlify rate-limit behavior. No personal details are logged by this function.

Run `npm run test:business` for isolated server tests with a fake email provider; no real messages are sent. For an end-to-end check, deploy a branch preview with the variables above and send a clearly labeled test enquiry to the owner's mailbox. Confirm both receipt and the matching reference before releasing to main. Direct email is provided as a fallback.

## Live presence and private analytics (Phase 3)

The clock and dynamic year work locally without a backend. Public counters show only real, opt-in aggregated data or “Unavailable”. Browser IDs estimate unique browsers, not people; clearing storage or changing device starts a new browser identity. Counts begin when the schema is installed. Days use Asia/Kolkata. Active means a recorded browser seen in the last five minutes, not proof of current online presence. Resume clicks, KAI opens and successful enquiry events are client-side engagement estimates, not verified downloads or sales.

Deployment checklist (use a separate test project/branch context before production):
1. Create or choose a **dedicated Supabase analytics project** with Data API enabled. Review and run `scripts/analytics-schema.sql` in that project’s SQL Editor. It grants public RPC access only to `service_role`, enables RLS on all analytics tables and revokes public/anon/authenticated access. No live database changes are made by the repository commit.
2. Configure Netlify server-side variables for the appropriate deploy context:
   - `ANALYTICS_SUPABASE_URL` — project HTTPS URL.
   - `ANALYTICS_SUPABASE_KEY` — project server-only secret key or legacy service-role JWT.
   - `ANALYTICS_HASH_SECRET` — stable random secret, at least 32 characters. Rotating it changes browser identity counts.
   - `ANALYTICS_ADMIN_TOKEN` — independent high-entropy random token (at least 32 characters). Enter only on the site's HTTPS `/analytics.html` page; never put it in URLs, frontend code or commits.
3. Verify anonymous/authenticated direct table reads and RPC calls fail; use test data to verify count and retry semantics, then run the Supabase security/performance advisors. `scripts/analytics-schema-test.sql` is a rollback-only integration check for the dedicated **empty test database** after schema setup. It is not run against production by CI.
4. Run `npm run test:analytics` and `npm run test:business`. On an actual branch preview, opt in, navigate, reload, opt out, test public counts and private dashboard auth/export; verify real database persistence and Netlify rate limiting before merge. Keep preview and production storage separate.

Privacy: analytics is off by default and respects DNT/GPC. No IP addresses, raw user agents, URLs/referrers, names/emails, enquiry content or chatbot messages are stored by the analytics application. A random browser ID is stored locally only after opt-in, hashed server-side, and removed on opt-out; recorded pseudonymous events remain in the database. Coarse country comes from platform context if available. Infrastructure providers may retain their own operational logs under their policies. Historical pseudonymous event records are retained to calculate lifetime counts; configure an appropriate retention policy and disclose it before public release. If data is removed, lifetime counts necessarily change. Bot detection and duplicate filtering are best-effort; the public site does not promise exact human visitor counts. New/returning is based on the first seen date and visits across different days in the selected range. Country and device breakdowns count page views. No analytics data is embedded in the static dashboard; private aggregate reports require the owner token per request and a rate-limited same-origin endpoint.

## Announcements (Phase 4)

Edit `announcements.json` to manage announcements across the nine public pages. Each item has a stable `id`, integer `version`, category, priority, title, message, CTA, same-site page link, optional `start` and `end` (ISO 8601 timestamps with explicit time zone, or null), target `pages`, optional `popupPages`, and channels (`ticker`, `banner`, `popup`, `center`). Use `"*"` for all public pages, or page names without .html. Increment the version for a materially new announcement to reset read/dismissal memory. Priority order: important, warning, success, info. Disable the entire system with `enabled:false`. Invalid entries and unsafe link targets are ignored; a failed config fetch leaves the regular site usable.

The moving ticker pauses on hover/focus and offers a manual stop/resume; reduced-motion visitors get a static, scrollable list. The default launch configuration promotes existing Business, project discussion and research pages, not unverified service delivery or visitor figures. Automatic popups are limited to once per browser-tab session, only on their targeted page, and are skipped if a visitor has interacted, scrolled, opened a deep link, is using a form, KAI, welcome/knowledge popup or navigation menu, or if session storage is unavailable. The center is still available via the bell. Persistent read/dismiss preferences use localStorage; no visitor identity or personal content is stored by this system. Expired items disappear at the next 30-second refresh. No external notification permission or new backend is needed. The private analytics page is excluded.

Run `npm run test:announcements` for config, scheduling, selection, dismissal and integration checks. Before production, verify the ticker, mobile widths, reduced motion, focus/Escape/close, KAI and portrait popup interactions on a branch preview in both themes.

## Professional experience (Phase 5)

Shared browser-only command palette (Ctrl/Cmd+K), quick actions, breadcrumb, scroll progress, availability and visitor pathways, digital identity card and genuine fixed portfolio QR/vCard are integrated into the public pages. `professional-core.mjs` holds the curated public search entries and configurable availability copy; update them as pages change. The QR encodes the canonical homepage, not a branch preview or third-party tracking URL. Share and print controls use browser APIs with copy fallback. The service worker is network-first for public navigations and returns an offline message when a request fails; it does not cache or proxy APIs, analytics reports, or submitted data. The first visit must be online to install it.

The canonical site is `https://kananpanditportfolio.netlify.app/`. Sitemap includes public pages and Privacy; private analytics and 404 use noindex. Existing user portrait is the social preview asset. Netlify response headers limit framing, MIME sniffing and selected permissions; microphone is intentionally not disabled because KAI uses voice input. Verify header/deployment behavior and KAI/contacts on branch preview.

Legacy Render contact backend: the old unauthenticated GET /messages route is now guarded by an independent `CONTACT_ADMIN_TOKEN` of at least 32 random characters; without it, the route returns 401. Input validation, size limits, restricted browser origins, non-PII logging and serialized atomic file writes were added. Configure `CONTACT_DATA_FILE` to a private persistent path outside the static publish/repository directory, migrate existing data securely if needed, and set any explicit extra trusted origins via `CONTACT_ALLOWED_ORIGINS` (comma separated). The tracked empty messages.json placeholder was not deleted; never commit real submissions. Netlify is configured to deny the public file and backend source URLs. The backend source is fixed on this branch only; **the independently hosted Render service must be deployed and its access controls verified before claiming the live incident is resolved**. Existing storage may be ephemeral, and the file writer is single-process; a multi-instance backend needs a transactional persistent store. The source does not implement distributed spam protection for the legacy route.

Run `npm run test:professional` for static routing, search, canonical metadata, privacy and contact security tests; perform full responsive/browser and live backend deployment tests before production. Privacy disclosures need owner review (including provider retention settings). No production configuration was changed by this phase.

## KAI business intelligence (Phase 6)

KAI supports automatic topic detection and four selectable conversation modes: Ask KAI, Recruitment, Business and Research. Business recommendations are based on the public collaboration catalogue in `netlify/lib/kai-business.mjs`; keep those six service labels aligned with the checkboxes in `business.html`. Service links preselect only a listed service, never submit the form, and never copy chat text or personal data to it. Pricing, availability and timelines require confirmation directly with Kanan. No chatbot database or new model API is required.

The last eight successful conversation messages are retained in the current browser tab session, with best-effort filtering for likely phone numbers, email addresses and credentials. New conversation clears that stored history. Do not share confidential information. The existing optional external model configuration and public knowledge indexing remain unchanged.

Run `node --test scripts/kai.business.test.mjs` for isolated Phase 6 routing and safety checks. For the complete suite, install dependencies and run `npm run kai:index` before `npm run test:kai` (the Netlify build does this automatically). The index must contain the generated public profile and semantic index; the older checked-in fallback snapshot does not. Verify mobile keyboard open/close, mode switching, streaming, stop/retry, session reload, dark/light contrast, source links and the manual service handoff on a branch preview before release.

## Production readiness (Phase 7)

The release validation command is `npm run test:release`, which checks all twelve public/private/error HTML pages for local assets, navigation and anchor targets, unique IDs, headings, metadata, image alternative text, script syntax and KAI loader recovery, and exercises 50 additional realistic assistant questions. Netlify runs it after the knowledge sync and existing regression suites. The lockfile makes dependency versions reproducible; KaTeX is updated to a patched version and Cheerio is a build-only development dependency (used by indexing and QA, not by deployed request handlers).

For visual QA run `npx playwright install chromium` then `npm run test:kai:browser`. The release matrix covers twelve widths from 320px through 2560px, light/dark layouts and first-open loader recovery; the existing KAI browser tests cover streaming, controls and real local handler responses. Deploy the branch preview and verify the mobile keyboard, portrait popups, touch, announcements, service enquiry handoff and page navigation on actual devices before approving production. The test server is a local fixture, not production infrastructure.

Release gates: verify genuine Resend delivery and real Supabase opt-in counts/dashboard authorization using the correct deploy context; do not merge until these checks, browser QA, and dependency review are accepted. A successful local API mock is not proof of live delivery or database persistence. Run `npm audit` as well as `npm audit --omit=dev` to distinguish build-only advisories from production dependencies. The indexer deliberately omits inaccessible/unverified external sources instead of retaining stale material; rerun the sync when a source is temporarily unavailable.

## Contact

[LinkedIn](https://www.linkedin.com/in/kananpandit02/) · [GitHub](https://github.com/kananpandit02)

This is a personal portfolio; no rights to third-party assets or employer intellectual property are granted by this README.
