/*
# Grant service_role access to monitored_sites for edge function

1. Modified Tables
- `monitored_sites` — no schema changes.

2. Security
- Grant SELECT and UPDATE on `monitored_sites` to `service_role`.
- The new `check-monitored-sites` edge function runs with `SUPABASE_SERVICE_ROLE_KEY`
  and needs to read every row and update `status` / `last_checked_at`.
- service_role bypasses RLS but NOT grants, so these grants are required.
- No changes to anon/authenticated policies: public INSERT + SELECT only, unchanged.

3. Notes
- UPDATE is granted only to service_role; anon/authenticated still cannot update rows.
- Idempotent via plain GRANT statements (re-runnable).
*/

GRANT SELECT, UPDATE ON monitored_sites TO service_role;
