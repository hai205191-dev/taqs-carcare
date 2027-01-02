// TAQS CAR CARE — Server-side guest booking submission
// Deploy as Edge Function named: taqs-bookings
// Uses SUPABASE_SERVICE_ROLE_KEY on the server only (never exposed to the browser).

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

const ALLOWED_CAR = new Set(['small', 'large', 'صغيرة', 'سيارة صغيرة', 'كبيرة', 'سيارة كبيرة / SUV', 'Small car', 'Large car / SUV'])

function bookingCode(date: string): string {
  const d = date.replace(/-/g, '')
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const suffix = Array.from(bytes).map(b => chars[b % chars.length]).join('')
  return `TQ-${d}-${suffix}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return err('Method not allowed', 405)

  let body: any
  try { body = await req.json() } catch { return err('طلب غير صالح') }

  const name = String(body?.name || '').trim().slice(0, 80)
  const phone = String(body?.phone || '').trim()
  const car = String(body?.car || '').trim()
  const serviceId = String(body?.serviceId || '').trim().slice(0, 60)
  const serviceLabel = String(body?.serviceLabel || '').trim().slice(0, 120)
  const price = Number(body?.price) || 0
  const date = String(body?.date || '').trim()
  const time = String(body?.time || '').trim()
  const notes = String(body?.notes || '').trim().slice(0, 500)

  if (name.length < 2) return err('أدخل اسمك')
  if (!/^(05|5|\+?9665)\d{7,8}$/.test(phone.replace(/\s/g, ''))) return err('أدخل رقم جوال سعودي صحيح')
  if (!ALLOWED_CAR.has(car)) return err('اختر نوع السيارة (صغيرة أو كبيرة)')
  if (!serviceLabel) return err('اختر الخدمة المطلوبة')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return err('اختر تاريخ الحجز')
  if (!/^\d{1,2}:\d{2}$/.test(time)) return err('اختر وقت الحجز')

  // Do not allow dates in the past (Riyadh timezone UTC+3)
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  if (date < today) return err('لا يمكن حجز تاريخ سابق')

  const data = {
    name, phone, car, serviceId, serviceLabel, price, date, time, notes,
    status: 'pending',
    source: 'web',
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = bookingCode(date)
    const { data: saved, error } = await supabase
      .from('taqs_bookings')
      .insert({ code, status: 'pending', data: { ...data, code } })
      .select('id,code,status,created_at')
      .single()

    if (!error) {
      return json({ ok: true, code: saved.code, status: 'pending', createdAt: saved.created_at })
    }
    if (!/duplicate key|unique/i.test(error.message)) {
      console.error('TAQS booking insert error', error)
      return err('تعذر حفظ الحجز حاليًا، حاول مرة أخرى', 500)
    }
  }

  return err('تعذر إنشاء رقم حجز فريد، حاول مرة أخرى', 500)
})
