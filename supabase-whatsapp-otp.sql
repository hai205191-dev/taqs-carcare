-- TAQS CAR CARE — Customer WhatsApp OTP + Password Auth
-- Run this in Supabase Dashboard > SQL Editor AFTER supabase-setup.sql
-- Safe to re-run: additive only, never drops or modifies existing customer/booking data.

-- 1) One-time verification codes (hashed, server-only)
create table if not exists public.taqs_otps (
  phone text primary key,
  code_hash text not null,
  purpose text not null default 'register',
  expires_at timestamptz not null,
  attempts int not null default 0,
  used boolean not null default false,
  verified_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.taqs_otps add column if not exists purpose text not null default 'register';
alter table public.taqs_otps add column if not exists verified_at timestamptz;

-- 2) Customer records linked to Supabase Auth accounts
create table if not exists public.taqs_customers (
  phone text primary key,
  auth_email text unique,
  name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.taqs_customers add column if not exists auth_email text unique;
alter table public.taqs_customers add column if not exists created_at timestamptz not null default now();

-- 3) Lock down: no anon/authenticated reads or writes.
-- Only the Edge Function (service_role) accesses these tables; admins can read customers.
alter table public.taqs_otps enable row level security;
alter table public.taqs_customers enable row level security;

drop policy if exists "admin read customers" on public.taqs_customers;
create policy "admin read customers" on public.taqs_customers for select to authenticated
  using (public.is_taqs_admin());
