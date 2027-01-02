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
4. Admin panel: `#/admin` — email + password, with «نسيت كلمة المرور؟» recovery via Supabase Auth email.
5. Only emails in `public.taqs_admins` can access admin data (verified server-side by `public.is_taqs_admin()` RLS + RPC). No `service_role` key or WhatsApp secrets exist in the frontend.

## Customer auth (Saudi phone + WhatsApp OTP + password)
1. Run `supabase-whatsapp-otp.sql` in SQL Editor (additive only; never deletes existing data).
2. In Meta Business Suite, configure **WhatsApp Business Cloud API** and create/approve an Arabic template named `taqs_otp`:
   `رمز تحقق {{1}} من TAQS CAR CARE صالح لـ {{2}} دقائق. لا تشاركه مع أي شخص.`
3. Deploy `supabase/functions/whatsapp-otp/index.ts` as an Edge Function named `whatsapp-otp`.
4. Set Edge Function secrets (**Dashboard > Edge Functions > Secrets**):
   - `WHATSAPP_TOKEN` — Meta permanent access token
   - `WHATSAPP_PHONE_NUMBER_ID` — Meta WhatsApp phone number ID
   - `WHATSAPP_TEMPLATE_NAME` — optional, defaults to `taqs_otp`
5. Flow: new customer enters Saudi mobile → receives 6-digit WhatsApp code → verifies on server → creates & confirms password → Supabase Auth creates the account with a bcrypt-hashed password and signs them in. Returning customers sign in with mobile + password without OTP. Forgot password uses WhatsApp OTP to set a new password. Customer accounts are isolated from `taqs_admins` by RLS.
