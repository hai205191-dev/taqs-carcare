import { useState } from 'react'

function Icon({ name, size = 22 }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.7', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  const paths = {
    shield: <path d="M12 3 20 6v5c0 5.5-3.8 8.7-8 10-4.2-1.3-8-4.5-8-10V6l8-3Z" />,
    check: <path d="M20 6 9 17l-5-5" />,
    arrow: <path d="M5 12h14m-6-5 5 5-5 5" />,
    arrowLeft: <path d="M19 12H5m6-5-5 5 5 5" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M20 21a8 8 0 0 0-16 0" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    back: <path d="M19 12H5m6-5-5 5 5 5" />,
  }
  return <svg {...p}>{paths[name] || null}</svg>
}

export default function CustomerAuthGate({ isAr, lang, onLang, onAdmin, onSendOtp, onVerifyOtp }) {
  const [mode, setMode] = useState('choose') // choose | login | register | verify
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState('')
  const [isRegister, setIsRegister] = useState(false)

  const choose = (next) => { setMode(next); setErr(''); setCode('') }

  const send = async (e) => {
    e.preventDefault(); setErr('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErr(isAr ? 'أدخل إيميل صحيح' : 'Enter a valid email'); return }
    if (mode === 'register' && !/^(05|5|\+?9665)\d{7,8}$/.test(phone.replace(/\s/g, ''))) {
      setErr(isAr ? 'أدخل رقم جوال صحيح' : 'Enter a valid phone number'); return
    }
    setBusy(true)
    try {
      await onSendOtp(email.trim())
      setSentTo(email.trim()); setIsRegister(mode === 'register'); setMode('verify')
    } catch (ex) { setErr(ex?.message || (isAr ? 'تعذر إرسال الرمز' : 'Could not send code')) }
    setBusy(false)
  }

  const verify = async (e) => {
    e.preventDefault(); setErr('')
    if (!/^\d{6}$/.test(code.trim())) { setErr(isAr ? 'أدخل الرمز المكوّن من 6 أرقام' : 'Enter the 6-digit code'); return }
    setBusy(true)
    try {
      await onVerifyOtp(sentTo, code.trim(), isRegister ? { name: name.trim(), phone: phone.trim() } : null)
    } catch (ex) { setErr(ex?.message || (isAr ? 'الرمز غير صحيح' : 'Invalid code')) }
    setBusy(false)
  }

  const title = mode === 'choose'
    ? (isAr ? 'أهلًا بك في TAQS' : 'Welcome to TAQS')
    : mode === 'login'
      ? (isAr ? 'تسجيل الدخول' : 'Sign in')
      : mode === 'register'
        ? (isAr ? 'إنشاء حساب' : 'Create account')
        : (isAr ? 'تأكيد رمز الدخول' : 'Verify your code')

  const desc = mode === 'choose'
    ? (isAr ? 'العناية الفاخرة بسيارتك تبدأ من هنا. سجّل دخولك أو أنشئ حسابًا جديدًا.' : 'Premium car care starts here. Sign in or create a new account.')
    : mode === 'login'
      ? (isAr ? 'أدخل إيميلك وبنرسل لك رمز دخول من 6 أرقام.' : 'Enter your email and we will send a 6-digit sign-in code.')
      : mode === 'register'
        ? (isAr ? 'سجّل بياناتك عشان تحجز بسرعة وتتابع طلباتك.' : 'Add your details to book faster and track your requests.')
        : (isAr ? 'أرسلنا رمز من 6 أرقام إلى ' + sentTo : 'We sent a 6-digit code to ' + sentTo)

  return (
    <div className="auth-gate">
      <div className="auth-gate-bg" aria-hidden="true">
        <img src="./images/work/taqs-work-3.png" alt="" />
        <div className="auth-gate-shade"></div>
      </div>
      <div className="auth-gate-top">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none"><path d="M3 14c0-.55.45-1 1-1h1.5l1.6-3.7A2 2 0 0 1 8.95 8h6.1a2 2 0 0 1 1.85 1.3L18.5 13H20a1 1 0 0 1 1 1v2.5a1 1 0 0 1-1 1h-1.05a2.25 2.25 0 0 1-4.4 0H9.45a2.25 2.25 0 0 1-4.4 0H4a1 1 0 0 1-1-1V14Z" fill="currentColor" opacity=".9"/><circle cx="7.25" cy="17.5" r="1.25" fill="#121417"/><circle cx="16.75" cy="17.5" r="1.25" fill="#121417"/></svg>
          </span>
          <span className="brand-name">TAQS</span>
          <span className="brand-sub">CAR CARE</span>
        </div>
        <button className="lang-switch" onClick={onLang} aria-label="Switch language">
          <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
        </button>
      </div>

      <div className="auth-gate-center">
        <div className="auth-gate-card">
          <div className="auth-gate-badge"><Icon name="shield" size={22} /></div>
          <p className="auth-gate-kicker">TAQS CAR CARE</p>
          <h1 className="auth-gate-title">{title}</h1>
          <p className="auth-gate-desc">{desc}</p>

          {mode === 'choose' && (
            <div className="auth-gate-actions">
              <button type="button" className="btn btn-primary btn-block btn-lg" onClick={() => choose('login')}>
                <Icon name="user" size={19} />
                <span>{isAr ? 'تسجيل الدخول' : 'Sign in'}</span>
                <Icon name={isAr ? 'arrowLeft' : 'arrow'} size={18} />
              </button>
              <button type="button" className="btn btn-outline btn-block btn-lg" onClick={() => choose('register')}>
                <Icon name="plus" size={19} />
                <span>{isAr ? 'إنشاء حساب' : 'Create account'}</span>
                <Icon name={isAr ? 'arrowLeft' : 'arrow'} size={18} />
              </button>
            </div>
          )}

          {(mode === 'login' || mode === 'register') && (
            <form className="auth-gate-form" onSubmit={send}>
              {mode === 'register' && (
                <div className="field">
                  <label>{isAr ? 'الاسم' : 'Name'}</label>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder={isAr ? 'اسمك' : 'Your name'} autoComplete="name" />
                </div>
              )}
              <div className="field">
                <label>{isAr ? 'الإيميل' : 'Email'}</label>
                <input type="email" value={email} onChange={e => { setEmail(e.target.value); setErr('') }} placeholder="name@example.com" autoComplete="email" />
              </div>
              {mode === 'register' && (
                <div className="field">
                  <label>{isAr ? 'رقم الجوال' : 'Phone number'}</label>
                  <input value={phone} onChange={e => { setPhone(e.target.value); setErr('') }} placeholder="05XXXXXXXX" inputMode="tel" autoComplete="tel" />
                </div>
              )}
              {err && <p className="form-error">{err}</p>}
              <button type="submit" disabled={busy} className="btn btn-primary btn-block btn-lg">
                <span>{isAr ? 'إرسال رمز التحقق' : 'Send verification code'}</span><Icon name={isAr ? 'arrowLeft' : 'arrow'} size={18} />
              </button>
              <div className="auth-gate-links">
                <button type="button" onClick={() => choose(mode === 'login' ? 'register' : 'login')}>
                  {mode === 'login'
                    ? (isAr ? 'ما عندك حساب؟ أنشئ حساب' : 'Need an account? Create one')
                    : (isAr ? 'عندك حساب؟ سجّل دخول' : 'Have an account? Sign in')}
                </button>
                <button type="button" onClick={() => choose('choose')}>{isAr ? 'رجوع' : 'Back'}</button>
              </div>
            </form>
          )}

          {mode === 'verify' && (
            <form className="auth-gate-form" onSubmit={verify}>
              <div className="field">
                <label>{isAr ? 'رمز التحقق' : 'Verification code'}</label>
                <input value={code} onChange={e => { setCode(e.target.value); setErr('') }} placeholder="000000" inputMode="numeric" maxLength={6} className="otp-input" autoFocus />
              </div>
              {err && <p className="form-error">{err}</p>}
              <button type="submit" disabled={busy} className="btn btn-primary btn-block btn-lg">
                <span>{isAr ? 'تأكيد ودخول' : 'Verify & enter'}</span><Icon name="check" size={18} />
              </button>
              <div className="auth-gate-links">
                <button type="button" onClick={async () => { setErr(''); setBusy(true); try { await onSendOtp(sentTo) } catch (ex) { setErr(ex?.message || '') } setBusy(false) }}>{isAr ? 'إعادة إرسال الرمز' : 'Resend code'}</button>
                <button type="button" onClick={() => { setMode(isRegister ? 'register' : 'login'); setCode(''); setErr('') }}>{isAr ? 'تعديل البيانات' : 'Edit details'}</button>
              </div>
            </form>
          )}
          <p className="auth-gate-note">{isAr ? 'الرمز يصل على إيميلك خلال دقائق — تحقق من مجلد الرسائل غير المرغوبة أيضًا.' : 'The code arrives by email within minutes — check your spam folder too.'}</p>
        </div>
      </div>

      <div className="auth-gate-bottom">
        <span>© 2026 TAQS CAR CARE</span>
        <button onClick={onAdmin}>{isAr ? 'دخول الإدارة' : 'Admin login'}</button>
      </div>
    </div>
  )
}
