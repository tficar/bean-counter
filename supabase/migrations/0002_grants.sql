-- Table privileges.
--
-- 0001 enabled RLS and wrote policies, but policies only narrow what a role can
-- already reach — they do not grant the underlying table privilege. Supabase's
-- default privileges usually cover this automatically; DDL run through the SQL
-- editor doesn't always pick them up, which surfaces as "permission denied for
-- table profiles" even for service_role.
--
-- Safe to re-run.

grant usage on schema public to anon, authenticated, service_role;

-- authenticated gets broad table access; the RLS policies in 0001 are what actually
-- decide which rows it may touch.
grant select, insert, update, delete on table profiles, shops, ratings
  to authenticated, service_role;

-- anon reaches nothing: every policy in 0001 targets `authenticated`, and signed-out
-- visitors are sent to the login page.
revoke all on table profiles, shops, ratings from anon;

-- service_role bypasses RLS entirely and is used only by scripts/seed.ts.
grant all on table profiles, shops, ratings to service_role;
