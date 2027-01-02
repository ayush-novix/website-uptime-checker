/*
# Enable pg_cron and pg_net extensions for scheduled monitoring

1. Extensions
- `pg_cron` (in `extensions` schema) — Postgres job scheduler, to run the monitoring job every 5 minutes.
- `pg_net` (in `extensions` schema) — async HTTP client, so the cron job can POST to the
  `check-monitored-sites` edge function.

2. Security
- No table or policy changes.

3. Notes
- Idempotent: CREATE EXTENSION IF NOT EXISTS.
*/

CREATE EXTENSION IF NOT EXISTS pg_cron SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net SCHEMA extensions;
