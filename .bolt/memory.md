# Project memory

## Product intent & audience

- Single-purpose tool: user enters a domain, app reports whether the site is UP or DOWN with HTTP status code and response time (ms).
- Hindi/Hinglish user; UI copy is user-facing and may mirror that tone.
- Intended as a production-quality, fully featured utility (per `.bolt/prompt`).

## Brand personality & voice

- Clean, trustworthy developer-tool feel; status communication is direct and unambiguous (green = UP, red = DOWN).
- Assistant/user conversation is in Hinglish; product copy should stay simple and clear.

## Visual design & UX direction

- Dark theme, clean layout; green/red as semantic status colors.
- Responsive for mobile and desktop.
- Core UI patterns established: domain input form → result card (status badge, HTTP code, response time, "Visit site" link on UP) → recent history list (last 15 checks with per-check status/response time), up/down counts, refresh button.
- Icons via lucide-react; JSX + Tailwind per `.bolt/prompt` (not restated further).

## Decisions, constraints & rationale

- Stack: Vite + React (vite-react framework), path alias `@/` → `src/`, Supabase used for backend (database + edge functions).
- Ping runs server-side via an edge function (not from browser) to avoid CORS/network/firewall false results; edge function includes CORS headers.
- 10-second timeout on checks → "Timed out" state.
- Each check is persisted in a database table; history and up/down counts derived from stored checks.
- No extra UI/icon/theme packages unless requested (per `.bolt/prompt`).

## Open questions & assumptions

- Suggested but not yet built: automatic re-checking (e.g., every 5 minutes) and downdetector-style alerts — awaiting user confirmation.
- No domain ownership or per-user accounts yet; history appears shared/global (assumed acceptable).
- Whether users want URL paths (not just domains) or HTTPS-specific handling is unconfirmed.