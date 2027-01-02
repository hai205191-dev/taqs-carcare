# TAQS CAR CARE

Premium car-care website (Arabic/English) built with Vite + React + Supabase.

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Supabase setup (shared content + admin)
1. Run `supabase-setup.sql` in Supabase Dashboard > SQL Editor.
2. Create an admin user in **Authentication > Users > Add user** (enable Auto Confirm User).
3. Allowlist that email:
```sql
insert into public.taqs_admins (email) values ('your-admin-email@example.com') on conflict do nothing;
```
4. Admin panel: `#/admin` — email + password, with «نسيت كلمة المرور؟» recovery via Supabase Auth email.
5. Only emails in `public.taqs_admins` can access admin data (server-side `public.is_taqs_admin()` RLS + RPC). No `service_role` key exists in the frontend.

## Direct guest booking (no customer account)
1. Run `supabase-bookings.sql` in SQL Editor (additive only; preserves existing bookings).
2. Deploy `supabase/functions/taqs-bookings/index.ts` as an Edge Function named `taqs-bookings`.
3. Customers book without signing in: name, Saudi mobile, car size (small/large), service, date, time, optional notes.
4. The Edge Function validates input on the server, generates a unique reference (`TQ-YYYYMMDD-XXXX`), and inserts the booking with status `pending`. Customers cannot read or modify any bookings.
5. Admin can search by reference/phone/name, accept/reject/complete, reschedule (date & time), update status, delete, and manage services/prices/content.

## Removing the legacy customer OTP system
1. Run `supabase-cleanup-customer-auth.sql` in SQL Editor (revokes client access; does not drop tables or delete data).
2. Delete the old Edge Function `whatsapp-otp` and its Secrets from Supabase Dashboard.
