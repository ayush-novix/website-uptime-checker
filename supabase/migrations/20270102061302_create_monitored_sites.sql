/*
# Create monitored_sites table (single-tenant, no auth)

1. New Tables
- `monitored_sites`
  - `id` (uuid, primary key)
  - `url` (text, not null) — the site URL to monitor
  - `email` (text, not null) — email for alerts/notifications
  - `status` (text, default 'UP') — current UP/DOWN status
  - `last_checked_at` (timestamptz, nullable)
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `monitored_sites`.
- Grant SELECT + INSERT to `anon` + `authenticated` (public insert and select, per request).
- Policies: allow anon + authenticated SELECT and INSERT only (no UPDATE/DELETE).

3. Notes
- Single-tenant, no user_id columns: the app has no sign-in screen.
- Idempotent via IF NOT EXISTS / DROP POLICY IF EXISTS guards.
*/

CREATE TABLE IF NOT EXISTS monitored_sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text NOT NULL,
  email text NOT NULL,
  status text NOT NULL DEFAULT 'UP',
  last_checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE monitored_sites ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON monitored_sites TO anon, authenticated;

DROP POLICY IF EXISTS "public_select_monitored_sites" ON monitored_sites;
CREATE POLICY "public_select_monitored_sites" ON monitored_sites
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_monitored_sites" ON monitored_sites;
CREATE POLICY "public_insert_monitored_sites" ON monitored_sites
FOR INSERT TO anon, authenticated WITH CHECK (true);
