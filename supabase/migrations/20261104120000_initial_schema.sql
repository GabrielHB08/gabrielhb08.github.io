-- Initial schema: tables, row level security, username login lookup and photo storage.
--
-- Access model:
--   * Nothing is readable or writable without logging in, except email_for_username().
--   * Logged-in users can read and write everything, except anniversary content,
--     which only the builder (profiles.is_builder = true) can change.
--   * "Automatically expose new tables" is off for this project, so every table and
--     function below is granted explicitly.

-------------------------------------------------------------------------------
-- Profiles (one row per login)
-------------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique
    check (username ~ '^[a-z0-9_.-]{2,32}$'),
  display_name text not null,
  is_builder boolean not null default false,
  first_seen_anniversary_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Profiles are created by hand in the SQL editor, never from the site.
-- Users may only change their own display name and welcome-animation flag.
grant select on public.profiles to authenticated;
grant update (display_name, first_seen_anniversary_at) on public.profiles to authenticated;

create policy "profiles: logged-in users can read"
  on public.profiles for select to authenticated
  using (true);

create policy "profiles: users can update their own row"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- True when the current user is the builder. Used by anniversary policies.
create function public.is_builder()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_builder from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

revoke execute on function public.is_builder() from public, anon;
grant execute on function public.is_builder() to authenticated;

-- Username login: returns the email for an exact username, or null.
-- Callable before login (anon). Reveals nothing unless you already know a username.
create function public.email_for_username(p_username text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.email::text
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.username = lower(trim(p_username));
$$;

revoke execute on function public.email_for_username(text) from public;
grant execute on function public.email_for_username(text) to anon, authenticated;

-------------------------------------------------------------------------------
-- Moments and their photos
-------------------------------------------------------------------------------

create table public.moments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  date date not null,
  location_name text,
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  cover_photo_id uuid, -- foreign key added below, after moment_photos exists
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((lat is null) = (lng is null))
);

create index moments_date_idx on public.moments (date desc);

create table public.moment_photos (
  id uuid primary key default gen_random_uuid(),
  moment_id uuid not null references public.moments (id) on delete cascade,
  photo_path text not null,
  thumb_path text not null,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  taken_at timestamptz,
  sort_order integer not null default 0,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index moment_photos_moment_idx on public.moment_photos (moment_id, sort_order);

alter table public.moments
  add constraint moments_cover_photo_id_fkey
  foreign key (cover_photo_id) references public.moment_photos (id) on delete set null;

-------------------------------------------------------------------------------
-- Countdown events
-------------------------------------------------------------------------------

create type public.event_category as enum ('birthday', 'anniversary', 'holiday', 'trip', 'other');

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date not null,
  start_time time, -- optional; null means "counts down to the start of the day"
  category public.event_category not null default 'other',
  repeats_yearly boolean not null default false,
  emoji text,
  notes text,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-------------------------------------------------------------------------------
-- Bucket list
-------------------------------------------------------------------------------

create table public.bucket_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  notes text,
  done boolean not null default false,
  done_on date,
  moment_id uuid references public.moments (id) on delete set null,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-------------------------------------------------------------------------------
-- Hero messages (regular mode, shown in random order)
-------------------------------------------------------------------------------

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-------------------------------------------------------------------------------
-- Shared access for the regular tables: any logged-in user can do anything.
-------------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['moments', 'moment_photos', 'events', 'bucket_items', 'messages']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy "%s: logged-in users have full access" on public.%I
         for all to authenticated using (true) with check (true)',
      t, t
    );
  end loop;
end
$$;

-------------------------------------------------------------------------------
-- Anniversary content (fixed order; only the builder can change it)
-------------------------------------------------------------------------------

create type public.anniversary_section as enum (
  'letter', 'reason', 'favorite_moment', 'looking_forward', 'trip'
);

create table public.anniversary_items (
  id uuid primary key default gen_random_uuid(),
  section public.anniversary_section not null,
  title text,
  body text,
  photo_path text,
  -- Optional link to an existing moment (reuses its photos, title and date).
  moment_id uuid references public.moments (id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index anniversary_items_order_idx on public.anniversary_items (section, sort_order);

create table public.anniversary_slides (
  id uuid primary key default gen_random_uuid(),
  photo_path text not null,
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index anniversary_slides_order_idx on public.anniversary_slides (sort_order);

do $$
declare
  t text;
begin
  foreach t in array array['anniversary_items', 'anniversary_slides']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy "%s: logged-in users can read" on public.%I
         for select to authenticated using (true)',
      t, t
    );
    execute format(
      'create policy "%s: builder can insert" on public.%I
         for insert to authenticated with check ((select public.is_builder()))',
      t, t
    );
    execute format(
      'create policy "%s: builder can update" on public.%I
         for update to authenticated
         using ((select public.is_builder())) with check ((select public.is_builder()))',
      t, t
    );
    execute format(
      'create policy "%s: builder can delete" on public.%I
         for delete to authenticated using ((select public.is_builder()))',
      t, t
    );
  end loop;
end
$$;

-------------------------------------------------------------------------------
-- Photo storage: one private bucket.
--   photos/moments/...      any logged-in user can add, replace and delete
--   photos/anniversary/...  only the builder can add, replace and delete
-- Files are shown on the site through signed URLs.
-------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "photos: logged-in users can view"
  on storage.objects for select to authenticated
  using (bucket_id = 'photos');

create policy "photos: logged-in users can add moment photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = 'moments');

create policy "photos: logged-in users can replace moment photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = 'moments')
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = 'moments');

create policy "photos: logged-in users can delete moment photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = 'moments');

create policy "photos: builder can add anniversary photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = 'anniversary'
    and (select public.is_builder())
  );

create policy "photos: builder can replace anniversary photos"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = 'anniversary'
    and (select public.is_builder())
  )
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = 'anniversary'
    and (select public.is_builder())
  );

create policy "photos: builder can delete anniversary photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = 'anniversary'
    and (select public.is_builder())
  );
