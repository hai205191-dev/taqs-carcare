import { createClient } from '@supabase/supabase-js'

// Public publishable key — safe for browser. Access control is enforced by RLS in Supabase.
const SUPABASE_URL = 'https://blpspsiodcnoknkjpzjg.supabase.co'
const SUPABASE_KEY = 'sb_publishable_bPq5IBZ7Zck564T291QmiA_54bVfoB-'

export const supabase = (SUPABASE_URL && SUPABASE_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } })
  : null

export const BUCKET = 'taqs-images'

export async function loadSharedState() {
  if (!supabase) return null
  try {
    const { data, error } = await supabase.from('taqs_state').select('data').eq('id', 'main').maybeSingle()
    if (error) { console.warn('TAQS: loadSharedState', error.message); return null }
    return data?.data || null
  } catch (e) { console.warn('TAQS: loadSharedState', e); return null }
}

export async function saveSharedState(state) {
  if (!supabase) return false
  try {
    const { error } = await supabase.from('taqs_state').upsert({ id: 'main', data: state, updated_at: new Date().toISOString() })
    if (error) { console.warn('TAQS: saveSharedState', error.message); return false }
    return true
  } catch (e) { console.warn('TAQS: saveSharedState', e); return false }
}

export async function loadSharedBookings() {
  if (!supabase) return null
  try {
    const { data, error } = await supabase.from('taqs_bookings').select('id,data,status,created_at').order('created_at', { ascending: false })
    if (error) { console.warn('TAQS: loadSharedBookings', error.message); return null }
    return (data || []).map(r => ({ ...(r.data || {}), id: r.id, status: r.status, createdAt: r.created_at }))
  } catch (e) { console.warn('TAQS: loadSharedBookings', e); return null }
}

export async function insertSharedBooking(b) {
  if (!supabase) return null
  try {
    const { id, status, createdAt, ...rest } = b
    const { data, error } = await supabase.from('taqs_bookings').insert({ data: rest, status: 'pending' }).select('id,created_at').single()
    if (error) { console.warn('TAQS: insertSharedBooking', error.message); return null }
    return { ...rest, id: data.id, status: 'pending', createdAt: data.created_at }
  } catch (e) { console.warn('TAQS: insertSharedBooking', e); return null }
}

export async function patchSharedBooking(id, patch) {
  if (!supabase) return false
  try {
    let update = { ...patch }
    if (patch.status) {
      const { data: cur } = await supabase.from('taqs_bookings').select('data').eq('id', id).maybeSingle()
      update = { status: patch.status, data: { ...(cur?.data || {}), status: patch.status } }
    }
    const { error } = await supabase.from('taqs_bookings').update(update).eq('id', id)
    if (error) { console.warn('TAQS: patchSharedBooking', error.message); return false }
    return true
  } catch (e) { console.warn('TAQS: patchSharedBooking', e); return false }
}

export async function removeSharedBooking(id) {
  if (!supabase) return false
  try {
    const { error } = await supabase.from('taqs_bookings').delete().eq('id', id)
    if (error) { console.warn('TAQS: removeSharedBooking', error.message); return false }
    return true
  } catch (e) { console.warn('TAQS: removeSharedBooking', e); return false }
}

export async function uploadImage(file) {
  if (!supabase) return null
  try {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
    const path = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type || 'image/jpeg' })
    if (error) { console.warn('TAQS: uploadImage', error.message); return null }
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
    return data?.publicUrl || null
  } catch (e) { console.warn('TAQS: uploadImage', e); return null }
}

/* ---------- Customer auth: Saudi phone + WhatsApp OTP + password ---------- */
export function normalizeSaPhone(raw) {
  const d = String(raw || '').replace(/\D/g, '')
  if (/^9665\d{8}$/.test(d)) return d
  if (/^05\d{8}$/.test(d)) return '966' + d.slice(1)
  if (/^5\d{8}$/.test(d)) return '966' + d
  return null
}

// Deterministic technical email bound to a Saudi phone; never shown to the customer.
export function phoneToAuthEmail(raw) {
  const p = normalizeSaPhone(raw)
  return p ? `${p}@phone.taqs.local` : null
}

async function callOtpFunction(body) {
  if (!supabase) throw new Error('Supabase غير مفعّل')
  const { data, error } = await supabase.functions.invoke('whatsapp-otp', { body })
  if (error) {
    const raw = error.message || ''
    if (/Failed to send a request to the Edge Function|FunctionsFetchError|fetch failed/i.test(raw)) {
      throw new Error('بوت واتساب TAQS غير مفعّل بعد — لازم تنشر دالة whatsapp-otp وتضبط Secrets في Supabase.')
    }
    throw new Error(raw || 'تعذر الاتصال ببوت واتساب')
  }
  if (data?.error) throw new Error(data.error)
  return data
}

export function sendWhatsappOtp({ phone, purpose = 'register' }) {
  return callOtpFunction({ action: 'send_code', phone, purpose })
}

export function verifyWhatsappOtp({ phone, code, purpose = 'register' }) {
  return callOtpFunction({ action: 'verify_code', phone, code, purpose })
}

export function registerCustomer({ phone, name, password }) {
  return callOtpFunction({ action: 'register', phone, name, password })
}

export function resetCustomerPassword({ phone, password }) {
  return callOtpFunction({ action: 'reset_password', phone, password })
}

// Sign in with phone + password (no OTP needed for returning customers).
export async function signInCustomerByPhone(phone, password) {
  if (!supabase) throw new Error('Supabase غير مفعّل')
  const email = phoneToAuthEmail(phone)
  if (!email) throw new Error('أدخل رقم جوال سعودي صحيح')
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    if (/Invalid login credentials/i.test(error.message)) {
      throw new Error('رقم الجوال أو كلمة المرور غير صحيح')
    }
    throw error
  }
  return { name: data.user?.user_metadata?.name || '', phone: data.user?.user_metadata?.phone || phone, email }
}

export async function loadCustomerProfile() {
  if (!supabase) return null
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null
    if (user.user_metadata?.phone) {
      return { name: user.user_metadata?.name || '', phone: user.user_metadata.phone, email: user.email || '' }
    }
    return null
  } catch (e) { console.warn('TAQS: loadCustomerProfile', e); return null }
}

export async function signOutAuth() {
  if (!supabase) return
  try { await supabase.auth.signOut() } catch (e) { console.warn('TAQS: signOut', e) }
}

/* ---------- Admin allowlist (server-side check via security definer RPC) ---------- */
export async function isAdminAllowed() {
  if (!supabase) return false
  try {
    const { data, error } = await supabase.rpc('is_taqs_admin')
    if (error) { console.warn('TAQS: is_taqs_admin', error.message); return false }
    return data === true
  } catch (e) { console.warn('TAQS: is_taqs_admin', e); return false }
}

/* ---------- Admin password recovery ---------- */
export async function sendPasswordReset(email) {
  if (!supabase) throw new Error('Supabase غير مفعّل')
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname,
  })
  if (error) throw error
  return true
}

export async function updatePassword(newPassword) {
  if (!supabase) throw new Error('Supabase غير مفعّل')
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw error
  return true
}
