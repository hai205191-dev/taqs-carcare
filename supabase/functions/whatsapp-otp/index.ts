// TAQS CAR CARE — Customer Auth API (WhatsApp Business Cloud API + Supabase Auth)
// Deploy as Edge Function named: whatsapp-otp
// Server secrets (Dashboard > Edge Functions > Secrets):
//   WHATSAPP_TOKEN              — Meta permanent access token
//   WHATSAPP_PHONE_NUMBER_ID    — Meta WhatsApp phone number ID
//   WHATSAPP_TEMPLATE_NAME      — optional, defaults to "taqs_otp"
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically by Supabase.
// Never expose any of these secrets in the frontend.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: CORS })
const err = (message: string, status = 400) => json({ error: message }, status)

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false, autoRefreshToken: false } }
)

const CODE_TTL_MS = 5 * 60_000
const VERIFY_WINDOW_MS = 10 * 60_000
const RESEND_DELAY_MS = 60_000
const MAX_ATTEMPTS = 5

/** Normalize Saudi mobile to 9665XXXXXXXX, or return null. */
function normalizePhone(raw: unknown): string | null {
  const d = String(raw || '').replace(/\D/g, '')
  if (/^9665\d{8}$/.test(d)) return d
  if (/^05\d{8}$/.test(d)) return '966' + d.slice(1)
  if (/^5\d{8}$/.test(d)) return '966' + d
  return null
}

/** Deterministic technical email for phone-based Supabase Auth accounts. */
function authEmail(phone: string): string {
  return `${phone}@phone.taqs.local`
}

async function sha256(value: string): Promise<string> {
  const salt = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || 'taqs-salt'
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + value))
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

function generateCode(): string {
  return String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0')
}

/** Official WhatsApp Business Cloud API template message branded with TAQS CAR CARE. */
async function sendWhatsAppOtp(phone: string, code: string): Promise<void> {
  const token = Deno.env.get('WHATSAPP_TOKEN')
  const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')
  if (!token || !phoneNumberId) {
    throw new Error('بوت واتساب TAQS غير مفعّل بعد — تواصل مع الإدارة.')
  }

  const template = Deno.env.get('WHATSAPP_TEMPLATE_NAME') || 'taqs_otp'
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone,
      type: 'template',
      template: {
        name: template,
        language: { code: 'ar' },
        components: [{
          type: 'body',
          parameters: [{ type: 'text', text: code }, { type: 'text', text: '5' }],
        }],
      },
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    console.error('TAQS Meta WhatsApp API error', data)
    throw new Error('تعذر إرسال رسالة واتساب حاليًا، حاول بعد قليل.')
  }
}

/** Ensure an OTP was verified for this phone within the short verification window. */
async function requireFreshVerification(phone: string, purpose: string): Promise<boolean> {
  const { data: row } = await supabase.from('taqs_otps').select('used,purpose,verified_at').eq('phone', phone).maybeSingle()
  if (!row || !row.used || row.purpose !== purpose || !row.verified_at) return false
  return Date.now() - new Date(row.verified_at).getTime() <= VERIFY_WINDOW_MS
}

async function consumeVerification(phone: string): Promise<void> {
  await supabase.from('taqs_otps').update({ verified_at: null }).eq('phone', phone)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return err('Method not allowed', 405)

  let body: any
  try { body = await req.json() } catch { return err('طلب غير صالح') }

  const action = String(body?.action || '')
  const phone = normalizePhone(body?.phone)
  const purpose = body?.purpose === 'reset' ? 'reset' : 'register'
  if (!phone) return err('أدخل رقم جوال سعودي صحيح (05XXXXXXXX)')

  try {
    /* ---------- 1. Send 6-digit code to WhatsApp ---------- */
    if (action === 'send_code') {
      const { data: existing } = await supabase.from('taqs_otps').select('updated_at').eq('phone', phone).maybeSingle()
      if (existing && Date.now() - new Date(existing.updated_at).getTime() < RESEND_DELAY_MS) {
        return err('انتظر دقيقة قبل إعادة إرسال الرمز', 429)
      }

      const code = generateCode()
      await sendWhatsAppOtp(phone, code) // send first; only store hash if delivery succeeded
      const codeHash = await sha256(`${purpose}:${phone}:${code}`)

      const { error } = await supabase.from('taqs_otps').upsert({
        phone, code_hash: codeHash, purpose,
        expires_at: new Date(Date.now() + CODE_TTL_MS).toISOString(),
        attempts: 0, used: false, verified_at: null,
        updated_at: new Date().toISOString(),
      })
      if (error) throw error
      return json({ ok: true })
    }

    /* ---------- 2. Verify code on server ---------- */
    if (action === 'verify_code') {
      const code = String(body?.code || '').trim()
      if (!/^\d{6}$/.test(code)) return err('أدخل رمزًا من 6 أرقام')

      const { data: row, error } = await supabase.from('taqs_otps').select('*').eq('phone', phone).maybeSingle()
      if (error) throw error
      if (!row || row.purpose !== purpose) return err('اطلب رمزًا جديدًا أولًا')
      if (row.used) return err('تم استخدام هذا الرمز، اطلب رمزًا جديدًا')
      if (new Date(row.expires_at).getTime() < Date.now()) return err('انتهت صلاحية الرمز، اطلب رمزًا جديدًا')
      if (row.attempts >= MAX_ATTEMPTS) return err('محاولات كثيرة، اطلب رمزًا جديدًا')

      const hash = await sha256(`${purpose}:${phone}:${code}`)
      if (hash !== row.code_hash) {
        await supabase.from('taqs_otps').update({ attempts: row.attempts + 1 }).eq('phone', phone)
        return err('الرمز غير صحيح')
      }

      await supabase.from('taqs_otps').update({ used: true, verified_at: new Date().toISOString() }).eq('phone', phone)
      const { data: customer } = await supabase.from('taqs_customers').select('name').eq('phone', phone).maybeSingle()
      return json({ ok: true, exists: !!customer, name: customer?.name || '' })
    }

    /* ---------- 3. New customer: create password + Supabase Auth user ---------- */
    if (action === 'register') {
      const name = String(body?.name || '').trim().slice(0, 80)
      const password = String(body?.password || '')
      if (!name) return err('أدخل اسمك')
      if (password.length < 6) return err('كلمة المرور يجب أن تكون 6 أحرف على الأقل')
      if (!(await requireFreshVerification(phone, 'register'))) {
        return err('انتهت جلسة التحقق، أعد إرسال الرمز', 403)
      }

      const { data: existing } = await supabase.from('taqs_customers').select('phone').eq('phone', phone).maybeSingle()
      if (existing) return err('هذا الرقم مسجّل مسبقًا، سجّل الدخول بكلمة المرور')

      const email = authEmail(phone)
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name, phone },
      })
      if (createErr) {
        if (/already registered|already exists/i.test(createErr.message)) {
          return err('هذا الرقم مسجّل مسبقًا، سجّل الدخول بكلمة المرور')
        }
        throw createErr
      }

      const { error: upsertErr } = await supabase.from('taqs_customers').upsert({
        phone, auth_email: email, name, updated_at: new Date().toISOString(),
      })
      if (upsertErr) throw upsertErr
      await consumeVerification(phone)

      return json({ ok: true, user: { name, phone, email } })
    }

    /* ---------- 4. Forgot password: WhatsApp OTP -> new password ---------- */
    if (action === 'reset_password') {
      const password = String(body?.password || '')
      if (password.length < 6) return err('كلمة المرور يجب أن تكون 6 أحرف على الأقل')
      if (!(await requireFreshVerification(phone, 'reset'))) {
        return err('انتهت جلسة التحقق، أعد إرسال الرمز', 403)
      }

      const { data: customer } = await supabase.from('taqs_customers').select('auth_email,name').eq('phone', phone).maybeSingle()
      if (!customer?.auth_email) return err('لا يوجد حساب لهذا الرقم')

      const { data: found, error: userErr } = await supabase.auth.admin.getUserByEmail(customer.auth_email)
      if (userErr || !found.user) return err('لم يتم العثور على الحساب')

      const { error: updateErr } = await supabase.auth.admin.updateUserById(found.user.id, { password })
      if (updateErr) throw updateErr
      await consumeVerification(phone)

      return json({ ok: true, user: { name: customer.name, phone, email: customer.auth_email } })
    }

    return err('إجراء غير معروف')
  } catch (e) {
    console.error('TAQS whatsapp-otp error', e)
    return err(String((e as Error)?.message || 'حدث خطأ، حاول مرة أخرى'), 500)
  }
})
