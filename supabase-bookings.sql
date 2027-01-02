-- TAQS CAR CARE — Direct guest booking hardening (additive only)
-- Run in Supabase Dashboard > SQL Editor AFTER supabase-setup.sql.
-- Preserves all existing bookings and site data.

-- 1) Unique booking reference column for new bookings (old rows stay NULL)
alter table public.taqs_bookings add column if not exists code text unique;
create unique index if not exists taqs_bookings_code_idx on public.taqs_bookings (code) where code is not null;

-- 2) Customers can never read, edit or delete bookings; no direct client inserts.
-- Booking creation goes only through the server-side Edge Function "taqs-bookings" (service_role).
revoke all on table public.taqs_bookings from anon;
drop policy if exists "public insert bookings" on public.taqs_bookings;

-- 3) Admin policies from supabase-setup.sql stay intact:
--    "admin read bookings", "admin update bookings", "admin delete bookings"
--    all require public.is_taqs_admin().
