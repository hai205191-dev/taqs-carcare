-- TAQS CAR CARE — Supabase setup
-- Run this in Supabase Dashboard > SQL Editor (as postgres)
-- Re-running is safe (idempotent).

create table if not exists public.taqs_state (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.taqs_bookings (
  id uuid primary key default gen_random_uuid(),
  data jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.taqs_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  email text not null default '',
  created_at timestamptz not null default now()
);

-- Admin allowlist: add your admin email here (see bottom of this file)
create table if not exists public.taqs_admins (
  email text primary key,
  created_at timestamptz not null default now()
);

-- Admin check based on the logged-in user's email claim
create or replace function public.is_taqs_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.taqs_admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke execute on function public.is_taqs_admin() from anon;
grant execute on function public.is_taqs_admin() to anon, authenticated;

alter table public.taqs_state enable row level security;
alter table public.taqs_bookings enable row level security;
alter table public.taqs_profiles enable row level security;
alter table public.taqs_admins enable row level security;

-- Public can read site content (prices, gallery, settings, offers)
drop policy if exists "public read state" on public.taqs_state;
create policy "public read state" on public.taqs_state for select to anon, authenticated using (true);

-- Only allowlisted admin can modify site content
drop policy if exists "admin write state" on public.taqs_state;
create policy "admin write state" on public.taqs_state for all to authenticated
  using (public.is_taqs_admin()) with check (public.is_taqs_admin());

-- Anyone can submit a booking request (always pending until admin approves)
drop policy if exists "public insert bookings" on public.taqs_bookings;
create policy "public insert bookings" on public.taqs_bookings for insert to anon, authenticated
  with check (status = 'pending');

-- Only allowlisted admin can view / update / delete bookings
drop policy if exists "admin read bookings" on public.taqs_bookings;
create policy "admin read bookings" on public.taqs_bookings for select to authenticated
  using (public.is_taqs_admin());
drop policy if exists "admin update bookings" on public.taqs_bookings;
create policy "admin update bookings" on public.taqs_bookings for update to authenticated
  using (public.is_taqs_admin()) with check (public.is_taqs_admin());
drop policy if exists "admin delete bookings" on public.taqs_bookings;
create policy "admin delete bookings" on public.taqs_bookings for delete to authenticated
  using (public.is_taqs_admin());

-- Customer profiles: own row only; admin can read all
drop policy if exists "own profile read" on public.taqs_profiles;
create policy "own profile read" on public.taqs_profiles for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists "own profile write" on public.taqs_profiles;
create policy "own profile write" on public.taqs_profiles for insert to authenticated
  with check (auth.uid() = user_id);
drop policy if exists "own profile update" on public.taqs_profiles;
create policy "own profile update" on public.taqs_profiles for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "admin read profiles" on public.taqs_profiles;
create policy "admin read profiles" on public.taqs_profiles for select to authenticated
  using (public.is_taqs_admin());

-- Storage bucket for uploaded images
insert into storage.buckets (id, name, public) values ('taqs-images', 'taqs-images', true) on conflict (id) do nothing;

drop policy if exists "public read taqs-images" on storage.objects;
create policy "public read taqs-images" on storage.objects for select to anon, authenticated
  using (bucket_id = 'taqs-images');
drop policy if exists "admin upload taqs-images" on storage.objects;
create policy "admin upload taqs-images" on storage.objects for insert to authenticated
  with check (bucket_id = 'taqs-images' and public.is_taqs_admin());
drop policy if exists "admin delete taqs-images" on storage.objects;
create policy "admin delete taqs-images" on storage.objects for delete to authenticated
  using (bucket_id = 'taqs-images' and public.is_taqs_admin());

-- IMPORTANT: after creating your admin Auth user, run this once with your email:
-- insert into public.taqs_admins (email) values ('your-admin-email@example.com') on conflict do nothing;
