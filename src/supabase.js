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

/* ---------- WhatsApp OTP via Edge Function ---------- */
async function callOtpFunction(body) {
  if (!supabase) throw new Error('Supabase not configured')
  const { data, error } = await supabase.functions.invoke('whatsapp-otp', { body })
  if (error) {
    const raw = error.message || ''
    if (/Failed to send a request to the Edge Function|FunctionsFetchError|fetch failed/i.test(raw)) {
      throw new Error('بوت واتساب TAQS غير مفعّل بعد — لازم تنشر دالة whatsapp-otp في Supabase. يمكنك الدخول الآن بالبريد وكلمة المرور.')
    }
    throw new Error(raw || 'تعذر الاتصال ببوت واتساب')
  }
  if (data?.error) throw new Error(data.error)
  return data
}

export async function sendWhatsappOtp({ name, phone }) {
  return callOtpFunction({ action: 'send', name, phone })
}

export async function verifyWhatsappOtp({ phone, code, name }) {
  return callOtpFunction({ action: 'verify', phone, code, name })
}

export async function signOutAuth() {
  if (!supabase) return
  try { await supabase.auth.signOut() } catch (e) { console.warn('TAQS: signOut', e) }
}

/* ---------- Customer email + password auth ---------- */
export async function signInCustomer(email, password) {
  if (!supabase) throw new Error('Supabase غير مفعّل')
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data.user
}

export async function signUpCustomer({ email, password, name, phone }) {
  if (!supabase) throw new Error('Supabase غير مفعّل')
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { name: name || '', phone: phone || '' } },
  })
  if (error) throw error
  if (data.user) {
    try { await supabase.from('taqs_profiles').upsert({ user_id: data.user.id, name: name || '', phone: phone || '', email }) } catch (e) { console.warn('TAQS: profile', e) }
  }
  return data
}

export async function loadCustomerProfile() {
  if (!supabase) return null
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null
    const { data } = await supabase.from('taqs_profiles').select('name,phone,email').eq('user_id', user.id).maybeSingle()
    if (data) return { name: data.name || user.email?.split('@')[0] || '', phone: data.phone || '', email: data.email || user.email || '' }
    return { name: user.user_metadata?.name || user.email?.split('@')[0] || '', phone: user.user_metadata?.phone || '', email: user.email || '' }
  } catch (e) { console.warn('TAQS: loadCustomerProfile', e); return null }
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
