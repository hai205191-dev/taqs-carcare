-- TAQS CAR CARE — Disable legacy customer OTP / registration
-- Run in Supabase Dashboard > SQL Editor AFTER confirming no code depends on these tables.
-- SAFE: does NOT drop tables and does NOT delete any existing rows.

-- Remove all client-facing permissions on the old OTP / customer tables
revoke all on table public.taqs_otps from anon, authenticated;
revoke all on table public.taqs_customers from anon, authenticated;

drop policy if exists "admin read customers" on public.taqs_customers;

-- Only the server role can still access them (kept for audit/history, never used by the app)
grant all on table public.taqs_otps to service_role;
grant all on table public.taqs_customers to service_role;

-- Note: after running this, delete the old Edge Function "whatsapp-otp"
-- from Supabase Dashboard > Edge Functions, and remove its Secrets
-- (WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE_NAME).
