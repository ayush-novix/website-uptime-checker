/*
# Add SSL certificate fields to uptime_checks

1. Modified Tables
- `uptime_checks` — new nullable columns:
  - `uses_https` (boolean, nullable) — true when the site answered over HTTPS
  - `ssl_valid` (boolean, nullable) — true when the TLS certificate is valid and trusted
  - `ssl_issuer` (text, nullable) — certificate issuer organisation (e.g. Let's Encrypt)
  - `ssl_expires_at` (timestamptz, nullable) — certificate expiry timestamp
  - `ssl_days_left` (integer, nullable) — days remaining until expiry

2. Security
- No policy changes: existing table-level SELECT/INSERT grants for anon + authenticated
  already cover the new columns, and the anon insert policy stays WITH CHECK (true).

3. Notes
- Columns are nullable so older history rows simply show "no SSL data".
- Idempotent via IF NOT EXISTS guards.
*/

ALTER TABLE uptime_checks ADD COLUMN IF NOT EXISTS uses_https boolean;
ALTER TABLE uptime_checks ADD COLUMN IF NOT EXISTS ssl_valid boolean;
ALTER TABLE uptime_checks ADD COLUMN IF NOT EXISTS ssl_issuer text;
ALTER TABLE uptime_checks ADD COLUMN IF NOT EXISTS ssl_expires_at timestamptz;
ALTER TABLE uptime_checks ADD COLUMN IF NOT EXISTS ssl_days_left integer;
