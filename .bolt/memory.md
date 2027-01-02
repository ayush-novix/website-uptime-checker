# Project memory

## Product intent & audience

- Single-purpose tool: user enters a domain, app reports whether the site is UP or DOWN with HTTP status code and response time (ms).
- Hindi/Hinglish user; UI copy is user-facing and may mirror that tone.
- Intended as a production-quality, fully featured utility (per `.bolt/prompt`).
- Includes an SSL certificate & security check alongside uptime: HTTPS usage, SSL validity, issuer, expiry date, days remaining.
- Background site monitoring: `monitored_sites` table with per-site email alerting on downtime via Resend, now triggered automatically every 5 minutes via cron.

## Brand personality & voice

- Clean, trustworthy developer-tool feel; status communication is direct and unambiguous (green = UP/secure, red = DOWN/invalid).
- Conversation is in Hinglish; product copy should stay simple and clear.

## Visual design & UX direction

- Dark theme, clean layout; green/red as semantic status colors, yellow for SSL "expiring soon" warnings.
- Responsive for mobile and desktop.
- Core UI patterns: domain input form → result card (status badge, HTTP code, response time, "Visit site" link on UP) → SSL & Security section below (HTTPS status, issuer, expiry, days left, color-coded badge) → recent history list (last 15 checks with per-check status/response time and SSL lock icon), up/down counts, refresh button.
- Icons via lucide-react; JSX + Tailwind (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Stack: Vite + React, path alias `@/` → `src/`, Supabase backend (database + edge functions).
- Ping runs server-side via edge function (not browser) to avoid CORS/network false results; edge functions include CORS headers.
- SSL details fetched server-side via external TLS-checking API; results persisted with each check.
- SSL badge thresholds: green if valid >30 days left; yellow if <30; red if invalid/missing.
- 10-second timeout on checks → "Timed out" state (same timeout used by the monitor function).
- History and up/down counts derived from stored checks.
- Pre-SSL-feature checks show "Unknown" for SSL fields.
- Table `monitored_sites`: `id` (uuid PK), `url` (text, not null), `email` (text, not null), `status` (text, default 'UP'), `last_checked_at` (timestamptz), `created_at` (timestamptz default now()); RLS enabled with public INSERT and SELECT only; service_role grants added for the monitor function.
- Edge function `check-monitored-sites`: iterates all `monitored_sites` rows, pings each URL (10s timeout), updates `status` and `last_checked_at`, sends email via Resend (`RESEND_API_KEY` secret) to the row's `email` only on UP→DOWN transition. Frontend intentionally untouched for monitoring feature.
- Cron-based monitoring chosen (over UI button): pg_cron + pg_net extensions enabled; job `check-monitored-sites-every-5-min` on schedule `*/5 * * * *` calls the edge function via HTTP POST from the database.
- Secrets stored in Supabase Vault (`uptime_project_url`, `uptime_service_role_key`); cron reads them at runtime rather than embedding plaintext in the cron command. No actual keys/URLs stored in memory.
- Resend currently uses the test sender (`onboarding@resend.dev`), limited to the account owner's verified email; custom domain verification needed for production sends.
- No extra UI/icon/theme packages unless requested (per `.bolt/prompt`).

## Open questions & assumptions

- **Blocking**: Vault secrets `uptime_project_url` and `uptime_service_role_key` currently contain placeholders — user must set real values via Supabase dashboard (Settings → API) or ask for a generated update command; until then cron calls will fail.
- Resend production sending requires domain verification — offered, not yet confirmed.
- No domain ownership verification or per-user accounts yet; existing history appears shared/global (assumed acceptable).
- Whether users want URL paths (not just domains) or HTTPS-specific handling is unconfirmed.
- Which TLS-check API is used is an implementation detail; third-party reliability/rate limits unverified long-term.
- Cron execution health (pg_cron job success/failure monitoring) not yet set up.