-- TAQS CAR CARE — WhatsApp OTP bot tables
-- Run after supabase-setup.sql in Supabase Dashboard > SQL Editor

create table if not exists public.taqs_otps (
  phone text primary key,
  code_hash text not null,
  name text not null default '',
  expires_at timestamptz not null,
  attempts int not null default 0,
  used boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.taqs_customers (
  phone text primary key,
  name text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.taqs_otps enable row level security;
alter table public.taqs_customers enable row level security;

-- No anon/authenticated policies: only the Edge Function (service_role) can read/write OTPs.
-- Admin can view verified customers.
drop policy if exists "admin read customers" on public.taqs_customers;
create policy "admin read customers" on public.taqs_customers for select to authenticated
  using (public.is_taqs_admin());
