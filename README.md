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

## Supabase setup (shared data + secure admin)
1. Run `supabase-setup.sql` in Supabase Dashboard > SQL Editor.
2. Create an admin user in **Authentication > Users > Add user** (enable Auto Confirm User).
3. Allowlist that email:
```sql
insert into public.taqs_admins (email) values ('your-admin-email@example.com') on conflict do nothing;
```
4. Admin panel: `#/admin` — email + password, with «نسيت كلمة المرور؟» password recovery via Supabase Auth.
5. Only emails in `public.taqs_admins` can access admin data (verified server-side by `public.is_taqs_admin()` RLS + RPC). The `service_role` key is never used in the frontend.

## WhatsApp OTP bot (optional customer sign-in)
Customer sign-in is optional — browsing and booking are open to everyone.
1. Run `supabase-whatsapp-otp.sql` in SQL Editor.
2. Deploy `supabase/functions/whatsapp-otp/index.ts` as an Edge Function named `whatsapp-otp`.
3. Set function secrets (Dashboard > Edge Functions > Secrets):
   - Official branded sender: `WHATSAPP_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID` + approved Arabic template `taqs_otp` (body: `رمز تحقق {{1}} من TAQS CAR CARE صالح لـ {{2}} دقائق. لا تشاركه مع أي شخص.`)
   - Or quick testing bot: `CALLMEBOT_APIKEY`
4. The bot sends a 6-digit code branded «TAQS CAR CARE» to the customer's WhatsApp; codes are hashed, expire in 5 minutes, and are limited to 5 attempts.
