-- TAQS CAR CARE — Supabase setup
-- Run this in Supabase Dashboard > SQL Editor (as postgres)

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

alter table public.taqs_state enable row level security;
alter table public.taqs_bookings enable row level security;

-- Public can read site content (prices, gallery, settings, offers)
drop policy if exists "public read state" on public.taqs_state;
create policy "public read state" on public.taqs_state for select to anon, authenticated using (true);

-- Only logged-in admin can modify site content
drop policy if exists "admin write state" on public.taqs_state;
create policy "admin write state" on public.taqs_state for all to authenticated using (true) with check (true);

-- Anyone can submit a booking request (always pending until admin approves)
drop policy if exists "public insert bookings" on public.taqs_bookings;
create policy "public insert bookings" on public.taqs_bookings for insert to anon, authenticated with check (status = 'pending');

-- Only logged-in admin can view / update / delete bookings
drop policy if exists "admin read bookings" on public.taqs_bookings;
create policy "admin read bookings" on public.taqs_bookings for select to authenticated using (true);
drop policy if exists "admin update bookings" on public.taqs_bookings;
create policy "admin update bookings" on public.taqs_bookings for update to authenticated using (true) with check (true);
drop policy if exists "admin delete bookings" on public.taqs_bookings;
create policy "admin delete bookings" on public.taqs_bookings for delete to authenticated using (true);

-- Storage bucket for uploaded images
insert into storage.buckets (id, name, public) values ('taqs-images', 'taqs-images', true) on conflict (id) do nothing;

drop policy if exists "public read taqs-images" on storage.objects;
create policy "public read taqs-images" on storage.objects for select to anon, authenticated using (bucket_id = 'taqs-images');
drop policy if exists "admin upload taqs-images" on storage.objects;
create policy "admin upload taqs-images" on storage.objects for insert to authenticated with check (bucket_id = 'taqs-images');
drop policy if exists "admin delete taqs-images" on storage.objects;
create policy "admin delete taqs-images" on storage.objects for delete to authenticated using (bucket_id = 'taqs-images');
