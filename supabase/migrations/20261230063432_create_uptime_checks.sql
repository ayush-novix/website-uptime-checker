/*
# Create uptime_checks table (single-tenant, no auth)

1. New Tables
- `uptime_checks`
  - `id` (uuid, primary key)
  - `domain` (text, not null) — the domain/URL the user checked
  - `is_up` (boolean, not null) — true if the site responded with a successful status
  - `status_code` (integer, nullable) — HTTP status code returned, if any
  - `response_time_ms` (integer, nullable) — measured response time in milliseconds
  - `error_message` (text, nullable) — network/DNS/timeout error, if the site is down
  - `checked_at` (timestamptz, default now())

2. Security
- Enable RLS on `uptime_checks`.
- Grant SELECT + INSERT to `anon` + `authenticated` (no sign-in; history is intentionally shared/public).
- Policies: allow anon + authenticated SELECT and INSERT (no UPDATE/DELETE needed).

3. Notes
- Single-tenant, no user_id columns: the app has no sign-in screen.
*/

CREATE TABLE IF NOT EXISTS uptime_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain text NOT NULL,
  is_up boolean NOT NULL,
  status_code integer,
  response_time_ms integer,
  error_message text,
  checked_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_uptime_checks_checked_at ON uptime_checks (checked_at DESC);

ALTER TABLE uptime_checks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON uptime_checks TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_uptime_checks" ON uptime_checks;
CREATE POLICY "anon_select_uptime_checks" ON uptime_checks
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_uptime_checks" ON uptime_checks;
CREATE POLICY "anon_insert_uptime_checks" ON uptime_checks
FOR INSERT TO anon, authenticated WITH CHECK (true);
