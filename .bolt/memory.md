# Project memory

## Product intent & audience

- Single-purpose tool: user enters a domain, app reports whether the site is UP or DOWN with HTTP status code and response time (ms).
- Hindi/Hinglish user; UI copy is user-facing and may mirror that tone.
- Intended as a production-quality, fully featured utility (per `.bolt/prompt`).
- Includes an SSL certificate & security check alongside uptime: HTTPS usage, SSL validity, issuer, expiry date, days remaining.

## Brand personality & voice

- Clean, trustworthy developer-tool feel; status communication is direct and unambiguous (green = UP/secure, red = DOWN/invalid).
- Conversation is in Hinglish; product copy should stay simple and clear.

## Visual design & UX direction

- Dark theme, clean layout; green/red as semantic status colors, yellow for SSL "expiring soon" warnings.
- Responsive for mobile and desktop.
- Core UI patterns: domain input form → result card (status badge, HTTP code, response time, "Visit site" link on UP) → SSL & Security section below (HTTPS status, issuer, expiry, days left, color-coded badge) → recent history list (last 15 checks with per-check status/response time and SSL lock icon: green = valid, open red = invalid/missing), up/down counts, refresh button.
- Icons via lucide-react; JSX + Tailwind (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Stack: Vite + React, path alias `@/` → `src/`, Supabase backend (database + edge functions).
- Ping runs server-side via edge function (not browser) to avoid CORS/network false results; edge function includes CORS headers.
- SSL details fetched server-side via external TLS-checking API from the edge function; results persisted with each check.
- SSL badge thresholds: green if valid >30 days left; yellow if <30; red if invalid/missing.
- 10-second timeout on checks → "Timed out" state.
- History and up/down counts derived from stored checks.
- Pre-SSL-feature checks show "Unknown" for SSL fields.
- New table `monitored_sites` created via migration: `id` (uuid PK), `url` (text, not null), `email` (text, not null), `status` (text, default 'UP'), `last_checked_at` (timestamptz), `created_at` (timestamptz default now()); RLS enabled with public INSERT and SELECT only (no update/delete).
- Per user instruction, frontend files were not modified for the `monitored_sites` change — table exists but is not yet wired to UI.
- No extra UI/icon/theme packages unless requested (per `.bolt/prompt`).

## Open questions & assumptions

- `monitored_sites` includes an `email` column — suggests upcoming per-user monitoring/notifications (e.g., downtime alerts), but purpose not yet confirmed.
- Suggested but not built: automatic re-checking (e.g., every 5 minutes) and downdetector-style alerts — awaiting user confirmation.
- How `monitored_sites` will surface in the UI (list, subscriptions, alerts) is undecided; frontend intentionally untouched so far.
- No domain ownership or per-user accounts yet; existing history appears shared/global (assumed acceptable).
- Whether users want URL paths (not just domains) or HTTPS-specific handling is unconfirmed.
- Which TLS-check API is used is an implementation detail; third-party reliability/rate limits unverified long-term.