// TAQS CAR CARE — WhatsApp OTP Edge Function
// Deploy: Supabase Dashboard > Edge Functions > Create function "whatsapp-otp" (paste this file)
// Required secrets: WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID (Meta Cloud API)
//   OR CALLMEBOT_APIKEY (quick no-verification bot fallback)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: CORS })
const err = (message: string, status = 400) => json({ error: message }, status)

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } }
)

function normalizePhone(raw: string): string | null {
  const d = String(raw || '').replace(/\D/g, '')
  if (/^9665\d{8}$/.test(d)) return d
  if (/^05\d{8}$/.test(d)) return '966' + d.slice(1)
  if (/^5\d{8}$/.test(d)) return '966' + d
  return null
}

async function sha256(value: string): Promise<string> {
  const salt = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || 'taqs'
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + value))
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

async function generateCode(): Promise<string> {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000
  return String(n).padStart(6, '0')
}

async function sendWhatsApp(to: string, code: string): Promise<void> {
  const token = Deno.env.get('WHATSAPP_TOKEN')
  const phoneId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')
  const template = Deno.env.get('WHATSAPP_TEMPLATE_NAME') || 'taqs_otp'

  if (token && phoneId) {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: template,
          language: { code: 'ar' },
          components: [{ type: 'body', parameters: [{ type: 'text', text: code }, { type: 'text', text: '5' }] }],
        },
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error('WhatsApp API: ' + (data?.error?.message || res.status))
    return
  }

  const apikey = Deno.env.get('CALLMEBOT_APIKEY')
  if (apikey) {
    const msg = `🔐 TAQS CAR CARE\nرمز التحقق الخاص بك: ${code}\nصالح لـ 5 دقائق — لا تشاركه مع أي شخص.`
    const url = `https://api.callmebot.com/whatsapp.php?phone=${to}&text=${encodeURIComponent(msg)}&apikey=${encodeURIComponent(apikey)}`
    const res = await fetch(url)
    const txt = await res.text()
    if (!res.ok || /error/i.test(txt)) throw new Error('WhatsApp bot: ' + txt.slice(0, 160))
    return
  }

  throw new Error('بوت واتساب TAQS غير مفعّل بعد — تواصل مع الإدارة لتفعيله.')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return err('Method not allowed', 405)

  let body: any
  try { body = await req.json() } catch { return err('Invalid request') }
  const phone = normalizePhone(body?.phone)
  if (!phone) return err('رقم الجوال غير صحيح')

  try {
    if (body?.action === 'send') {
      const name = String(body?.name || '').trim().slice(0, 80)

      const { data: existing } = await supabase.from('taqs_otps').select('updated_at').eq('phone', phone).maybeSingle()
      if (existing && Date.now() - new Date(existing.updated_at).getTime() < 60000) {
        return err('انتظر دقيقة قبل إعادة إرسال الرمز', 429)
      }

      const code = await generateCode()
      await sendWhatsApp(phone, code)
      const codeHash = await sha256(`${phone}:${code}`)

      const { error } = await supabase.from('taqs_otps').upsert({
        phone, code_hash: codeHash, name, expires_at: new Date(Date.now() + 5 * 60000).toISOString(),
        attempts: 0, used: false, updated_at: new Date().toISOString(),
      })
      if (error) throw error
      return json({ ok: true })
    }

    if (body?.action === 'verify') {
      const code = String(body?.code || '').trim()
      if (!/^\d{6}$/.test(code)) return err('الرمز غير صحيح')

      const { data: row, error } = await supabase.from('taqs_otps').select('*').eq('phone', phone).maybeSingle()
      if (error) throw error
      if (!row || row.used) return err('انتهت صلاحية الرمز — اطلب رمزًا جديدًا')
      if (new Date(row.expires_at).getTime() < Date.now()) return err('انتهت صلاحية الرمز — اطلب رمزًا جديدًا')
      if (row.attempts >= 5) return err('محاولات كثيرة — اطلب رمزًا جديدًا')

      const hash = await sha256(`${phone}:${code}`)
      if (hash !== row.code_hash) {
        await supabase.from('taqs_otps').update({ attempts: row.attempts + 1 }).eq('phone', phone)
        return err('الرمز غير صحيح')
      }

      await supabase.from('taqs_otps').update({ used: true }).eq('phone', phone)
      const name = String(body?.name || row.name || '').trim().slice(0, 80)
      await supabase.from('taqs_customers').upsert({ phone, name, updated_at: new Date().toISOString() })
      return json({ ok: true, user: { name, phone } })
    }

    return err('Unknown action')
  } catch (e) {
    return err(String((e as Error)?.message || 'حدث خطأ'), 500)
  }
})
