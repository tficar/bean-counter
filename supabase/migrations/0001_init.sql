-- Coffee shop ratings: initial schema.
--
-- Core principle: ratings are stored raw. The six category columns are the only
-- source of truth; overall scores are computed at render time from the viewer's
-- weights and are never written back.

create type water_access as enum ('station', 'behind_counter', 'fountain', 'none');
create type shop_status as enum ('published', 'pending');

-- ---------------------------------------------------------------- profiles

create table profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 40),
  -- Personal lens over the six categories. Read on every render, so it lives here
  -- rather than in a join table.
  weights      jsonb not null default
                 '{"ambiance":1,"location":1,"price":1,"coffee":1,"food":1,"service":1}'::jsonb,
  is_admin     boolean not null default false,
  created_at   timestamptz not null default now()
);

-- Reject a weights blob missing keys or holding junk, so the app never has to
-- defend against a malformed lens at render time.
create or replace function weights_are_valid(w jsonb) returns boolean
language sql immutable as $$
  select w ?& array['ambiance','location','price','coffee','food','service']
     and (select count(*) from jsonb_object_keys(w)) = 6
     and not exists (
       select 1 from jsonb_each(w) as e(key, value)
       where jsonb_typeof(value) <> 'number'
          or (value::numeric) < 0
          or (value::numeric) > 5
     );
$$;

alter table profiles add constraint weights_well_formed check (weights_are_valid(weights));

-- ------------------------------------------------------------------- shops

create table shops (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (length(trim(name)) between 1 and 80),
  slug            text not null unique,
  -- No headline column on purpose: headlines are curated in src/lib/headlines.ts and
  -- deliberately not editable in the app. Storing a copy here would only let the two
  -- drift apart. The app joins them by slug at render time.
  address         text,
  lat             double precision check (lat between -90 and 90),
  lng             double precision check (lng between -180 and 180),
  status          shop_status not null default 'pending',
  submitted_by    uuid references profiles (id) on delete set null,

  -- Amenities lifted from the notes. Every column is nullable on purpose:
  -- null means "the notes never said", which is not the same as "no".
  has_wifi        boolean,
  wifi_down       numeric check (wifi_down >= 0),
  wifi_up         numeric check (wifi_up >= 0),
  outdoor_seating boolean,
  water_access    water_access,
  food_selection  text,
  notes           text[] not null default '{}',

  created_at      timestamptz not null default now(),

  -- A pin needs both halves or neither.
  constraint coords_complete check ((lat is null) = (lng is null)),
  -- Speeds only make sense when there is wifi to measure.
  constraint wifi_speeds_need_wifi check (has_wifi is not false or (wifi_down is null and wifi_up is null))
);

create index shops_status_idx on shops (status);

-- ----------------------------------------------------------------- ratings

create table ratings (
  id         uuid primary key default gen_random_uuid(),
  shop_id    uuid not null references shops (id) on delete cascade,
  user_id    uuid not null references profiles (id) on delete cascade,

  -- numeric(3,2), not float: quarter points like 3.75 must survive exactly.
  ambiance   numeric(3,2) not null check (ambiance between 0 and 5),
  location   numeric(3,2) not null check (location between 0 and 5),
  price      numeric(3,2) not null check (price between 0 and 5),
  coffee     numeric(3,2) not null check (coffee between 0 and 5),
  food       numeric(3,2) not null check (food between 0 and 5),
  service    numeric(3,2) not null check (service between 0 and 5),

  note       text check (note is null or length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- One rating per person per shop. Re-rating updates instead of stacking.
  unique (shop_id, user_id)
);

create index ratings_shop_idx on ratings (shop_id);

create or replace function touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger ratings_touch_updated_at
  before update on ratings
  for each row execute function touch_updated_at();

-- A new signup gets a profile automatically; the app never has to create one.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- --------------------------------------------------------------------- RLS

alter table profiles enable row level security;
alter table shops    enable row level security;
alter table ratings  enable row level security;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;

-- Profiles: everyone signed in sees display names (ratings are attributed);
-- you may only edit your own, and you may not make yourself an admin.
create policy profiles_read on profiles
  for select to authenticated using (true);

create policy profiles_update_own on profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and is_admin = (select is_admin from profiles p where p.id = auth.uid()));

-- Shops: published shops are visible to all; pending ones only to their submitter
-- and admins, so the map never fills with unreviewed junk.
create policy shops_read on shops
  for select to authenticated
  using (status = 'published' or submitted_by = auth.uid() or is_admin());

create policy shops_insert on shops
  for insert to authenticated
  with check (submitted_by = auth.uid() and (status = 'pending' or is_admin()));

create policy shops_update_admin on shops
  for update to authenticated using (is_admin()) with check (true);

-- Ratings: everyone reads everyone's (the whole point), nobody writes another's.
create policy ratings_read on ratings
  for select to authenticated using (true);

create policy ratings_insert_own on ratings
  for insert to authenticated with check (user_id = auth.uid());

create policy ratings_update_own on ratings
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy ratings_delete_own on ratings
  for delete to authenticated using (user_id = auth.uid());
