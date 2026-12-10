-- Foto Fibber · community photos
-- Paste this whole file into Supabase → SQL Editor → Run. Safe to run once on a new project.
-- See docs/COMMUNITY-PHOTOS.md for the full setup.

-- ---------------------------------------------------------------- tables
create table if not exists public.submissions (
  id          uuid primary key,
  path        text not null unique,
  caption     text not null default '' check (char_length(caption) <= 60),
  nickname    text not null default 'Anonymous' check (char_length(nickname) between 1 and 20),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reports     int  not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists submissions_status_idx on public.submissions (status, created_at desc);

-- Reports about ANY photo: bundled pack photos (photo_id = the pack id) and player
-- photos (photo_id = 'c-' || submission id, and submission_id is set).
create table if not exists public.reports (
  id             bigint generated always as identity primary key,
  photo_id       text not null check (char_length(photo_id) <= 80),
  submission_id  uuid references public.submissions (id) on delete cascade,
  reason         text not null check (reason in ('nsfw', 'offensive', 'privacy', 'stolen', 'fake', 'boring', 'broken', 'other')),
  details        text not null default '' check (char_length(details) <= 300),
  status         text not null default 'open' check (status in ('open', 'kept', 'removed')),
  created_at     timestamptz not null default now()
);
create index if not exists reports_open_idx on public.reports (status, created_at desc);

-- Photos a moderator removed for everyone. The game downloads this list at launch,
-- so a bundled photo can be pulled without shipping an app update.
create table if not exists public.blocked_photos (
  photo_id    text primary key,
  created_at  timestamptz not null default now()
);

-- Who may moderate. Add yourself after creating your login:
--   insert into public.admins (email) values ('you@example.com');
create table if not exists public.admins (email text primary key);

-- ---------------------------------------------------------------- security
alter table public.submissions enable row level security;
alter table public.reports     enable row level security;
alter table public.blocked_photos enable row level security;
alter table public.admins      enable row level security;   -- no policies: invisible to the app

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where email = auth.jwt() ->> 'email');
$$;

-- Players (anonymous) can submit, but only as a fresh pending photo with a matching file name.
create policy "players submit pending photos" on public.submissions
  for insert to anon, authenticated
  with check (status = 'pending' and reports = 0 and path = id::text || '.jpg');

-- Players only ever see approved photos. Admins see everything.
create policy "approved photos are public" on public.submissions
  for select to anon, authenticated
  using (status = 'approved' or public.is_admin());

create policy "admins moderate" on public.submissions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete" on public.submissions
  for delete to authenticated using (public.is_admin());

create policy "players report photos" on public.reports
  for insert to anon, authenticated with check (status = 'open');
create policy "admins read reports" on public.reports
  for select to authenticated using (public.is_admin());
create policy "admins settle reports" on public.reports
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "everyone sees the blocklist" on public.blocked_photos
  for select to anon, authenticated using (true);
create policy "admins block photos" on public.blocked_photos
  for insert to authenticated with check (public.is_admin());
create policy "admins unblock photos" on public.blocked_photos
  for delete to authenticated using (public.is_admin());

-- 3 reports on an approved PLAYER photo pull it out of the game and back into the review queue.
-- (Bundled photos stay until a moderator decides: they were all reviewed by hand already.)
create or replace function public.on_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.submission_id is null then return new; end if;
  update public.submissions
     set reports = reports + 1,
         status  = case when reports + 1 >= 3 and status = 'approved' then 'pending' else status end
   where id = new.submission_id;
  return new;
end $$;
drop trigger if exists on_report on public.reports;
create trigger on_report after insert on public.reports for each row execute function public.on_report();

-- ---------------------------------------------------------------- file storage
-- Public bucket: approved photos load straight from a CDN URL. File names are random
-- UUIDs, so pending photos can't be found by browsing. JPEG only, 3 MB max
-- (the app shrinks photos to ~200 KB before upload).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community', 'community', true, 3145728, array['image/jpeg'])
on conflict (id) do nothing;

create policy "players upload photos" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'community' and name ~ '^[0-9a-f-]{36}\.jpg$');

create policy "admins delete photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'community' and public.is_admin());

-- ---------------------------------------------------------------- upgrading
-- Ran an earlier version of this file? Run this block once to add report reasons,
-- details, statuses and the blocklist (then run the policies above that are new).
--   alter table public.reports alter column submission_id drop not null;
--   alter table public.reports add column if not exists photo_id text;
--   update public.reports set photo_id = 'c-' || submission_id where photo_id is null;
--   alter table public.reports alter column photo_id set not null;
--   alter table public.reports add column if not exists details text not null default '';
--   alter table public.reports add column if not exists status text not null default 'open';
--   update public.reports set reason = 'other' where reason not in ('nsfw','offensive','privacy','stolen','fake','boring','broken','other');
