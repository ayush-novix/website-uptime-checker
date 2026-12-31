# Project memory

## Product intent & audience

- Single-purpose tool: user enters a domain, app reports whether the site is UP or DOWN with HTTP status code and response time (ms).
- Hindi/Hinglish user; UI copy is user-facing and may mirror that tone.
- Intended as a production-quality, fully featured utility (per `.bolt/prompt`).
- Now includes an SSL certificate & security check alongside uptime: HTTPS usage, SSL validity, issuer, expiry date, days remaining.

## Brand personality & voice

- Clean, trustworthy developer-tool feel; status communication is direct and unambiguous (green = UP/secure, red = DOWN/invalid).
- Assistant/user conversation is in Hinglish; product copy should stay simple and clear.

## Visual design & UX direction

- Dark theme, clean layout; green/red as semantic status colors, yellow added for SSL "expiring soon" warnings.
- Responsive for mobile and desktop.
- Core UI patterns established: domain input form → result card (status badge, HTTP code, response time, "Visit site" link on UP) → SSL & Security section directly below the status card (HTTPS status, issuer, expiry, days left, color-coded badge) → recent history list (last 15 checks with per-check status/response time and a small SSL lock icon: green = valid, open red = invalid/missing), up/down counts, refresh button.
- Icons via lucide-react; JSX + Tailwind per `.bolt/prompt` (not restated further).

## Decisions, constraints & rationale

- Stack: Vite + React (vite-react framework), path alias `@/` → `src/`, Supabase used for backend (database + edge functions).
- Ping runs server-side via an edge function (not from browser) to avoid CORS/network/firewall false results; edge function includes CORS headers.
- SSL certificate details fetched server-side via an external TLS-checking API (format: issuer, expiry, days left, validity) from the edge function; results persisted with each check in the database.
- SSL badge thresholds: green if valid with >30 days left; yellow if <30 days; red if invalid/missing.
- 10-second timeout on checks → "Timed out" state.
- History and up/down counts derived from stored checks.
- Checks made before the SSL feature have no SSL data — UI shows "Unknown" for those.
- No extra UI/icon/theme packages unless requested (per `.bolt/prompt`).

## Open questions & assumptions

- Suggested but not yet built: automatic re-checking (e.g., every 5 minutes) and downdetector-style alerts — awaiting user confirmation.
- No domain ownership or per-user accounts yet; history appears shared/global (assumed acceptable).
- Whether users want URL paths (not just domains) or HTTPS-specific handling is unconfirmed.
- Which TLS-check API is used is an implementation detail; reliability/rate limits of that third-party service are unverified long-term.