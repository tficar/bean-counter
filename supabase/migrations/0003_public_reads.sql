-- Let anyone browse; require an account only to write.
--
-- Supersedes the `revoke ... from anon` in 0002. A friend opening the link should see
-- the ranking immediately and only hit a sign-in when they want to rate something.
--
-- Writes are untouched: every insert/update policy in 0001 targets `authenticated`,
-- and anon is granted select only, so there is no path for a signed-out visitor to
-- change anything.

grant usage on schema public to anon;

grant select on table shops, ratings to anon;

-- Column-level grant: anon can read who left a rating, but not their saved weights or
-- admin flag. Row policies can't hide columns, so the grant does it.
grant select (id, display_name) on table profiles to anon;

drop policy if exists shops_read_anon on shops;
create policy shops_read_anon on shops
  for select to anon using (status = 'published');

drop policy if exists ratings_read_anon on ratings;
create policy ratings_read_anon on ratings
  for select to anon using (true);

drop policy if exists profiles_read_anon on profiles;
create policy profiles_read_anon on profiles
  for select to anon using (true);
