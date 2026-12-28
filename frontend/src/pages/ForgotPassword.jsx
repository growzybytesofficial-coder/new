import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, KeyRound, Mail, MessageCircle, Smartphone, Link2 } from 'lucide-react'
import { apiFetch } from '../utils/api.js'
import { AUTH_STATE_EVENT_NAME } from '../data/liveProducts.js'

const options = [
  { id: 'whatsapp', label: 'WhatsApp OTP', icon: MessageCircle, mobile: true },
  { id: 'sms', label: 'SMS OTP', icon: Smartphone, mobile: true },
  { id: 'email', label: 'Email OTP', icon: Mail },
  { id: 'link', label: 'Email reset link', icon: Link2 },
]
const field = 'w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-red-300'
const submit = 'w-full rounded-full bg-slate-950 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50'

export default function ForgotPassword() {
  const { id, key: linkGrant } = useParams()
  return <RecoveryForm key={id || 'new'} id={id} linkGrant={linkGrant} />
}

function RecoveryForm({ id, linkGrant }) {
  const [method, setMethod] = useState(options[0])
  const [stage, setStage] = useState(linkGrant ? 'password' : 'contact')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sharedEmail, setSharedEmail] = useState('')
  const [emailCode, setEmailCode] = useState('')
  const accountEmail = method.mobile ? sharedEmail.trim().toLowerCase() : ''
  const [requestId, setRequestId] = useState(id)
  const [grant, setGrant] = useState(linkGrant)
  const [requests, setRequests] = useState({})
  const [now, setNow] = useState(Date.now)
  const contact = method.mobile ? phone.trim() : email.trim().toLowerCase()
  const previous = requests[method.id]
  const sameRequest = previous?.contact === contact && previous.accountEmail === accountEmail
  const wait = sameRequest ? Math.max(0, Math.ceil((previous.until - now) / 1000)) : 0
  const tracking = Object.values(requests).some(request => request.until + 540000 > now)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!tracking) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [tracking])

  async function post(path, body, onSuccess) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const res = await apiFetch('/api/auth/' + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.message || 'Unable to complete the request. Please try again.')
        return
      }
      onSuccess(data)
    } catch {
      setError('Could not connect. Please check your connection and retry.')
    } finally {
      setBusy(false)
    }
  }

  function request() {
    if (wait) return
    post('forgot-password', { method: method.id, ...(method.mobile ? { phone: contact, email: accountEmail || undefined } : { email: contact }) }, result => {
      setRequestId(result.requestId)
      const start = Date.now()
      setNow(start)
      setRequests(old => ({ ...old, [method.id]: { contact, accountEmail, until: start + 60000, id: result.requestId } }))
      setEmailCode('')
      setCode('')
      setStage(method.id === 'link' ? 'sent' : 'otp')
    })
  }

  function verify(event) {
    event.preventDefault()
    post('verify-password-otp', { requestId, otp: code, emailCode: accountEmail ? emailCode : undefined }, result => {
      setEmailCode('')
      setCode('')
      setGrant(result.grant)
      setStage('password')
    })
  }

  function changePassword(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const password = fields.get('password')
    if (password !== fields.get('confirm')) return setError('Passwords do not match.')
    post('reset-password', { requestId, grant, password }, () => {
      localStorage.removeItem('user_token')
      localStorage.removeItem('user')
      window.dispatchEvent(new Event(AUTH_STATE_EVENT_NAME))
      setGrant(null)
      setStage('done')
    })
  }

  const titles = { contact: 'Forgot password?', otp: 'Enter your code', sent: 'Check your email', password: 'Create a new password', done: 'Password updated' }
  return (
    <section className="container-main py-8 sm:py-14">
      <div className="mx-auto max-w-md space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-lg sm:p-8">
        <div className="text-center">
          {stage === 'done' ? <CheckCircle2 className="mx-auto text-emerald-600" size={34} /> : <KeyRound className="mx-auto text-red-700" size={30} />}
          <h1 className="mt-3 text-2xl font-black tracking-tight">{titles[stage]}</h1>
        </div>
        {stage === 'contact' && (
          <form className="space-y-5" onSubmit={e => { e.preventDefault(); request() }}>
            <fieldset className="grid grid-cols-2 gap-2" disabled={busy}>
              <legend className="mb-3 text-sm font-semibold text-slate-600">Choose how to verify your account</legend>
              {options.map(option => (
                <button type="button" key={option.id} aria-pressed={method.id === option.id}
                  onClick={() => { setMethod(option); setError('') }}
                  className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 p-3 text-center text-xs font-bold text-slate-700 aria-pressed:border-red-600 aria-pressed:bg-red-50 aria-pressed:text-red-700">
                  <option.icon size={21} />{option.label}
                </button>
              ))}
            </fieldset>
            <label className="block text-sm font-bold">
              {method.mobile ? 'Registered mobile number' : 'Registered email address'}
              <input className={field + ' mt-2 font-normal'} disabled={busy} required type={method.mobile ? 'tel' : 'email'}
                autoComplete={method.mobile ? 'tel' : 'email'} maxLength={method.mobile ? 22 : 254}
                value={method.mobile ? phone : email} onChange={e => method.mobile ? setPhone(e.target.value) : setEmail(e.target.value)} />
            </label>
            {method.mobile && <label className="block text-sm font-bold">
              Registered email (for shared numbers)
              <input className={field + ' mt-2 font-normal'} type="email" autoComplete="off" disabled={busy}
                placeholder="Optional for unique numbers" value={sharedEmail} onChange={e => setSharedEmail(e.target.value)} />
              <span className="mt-2 block text-xs font-normal text-slate-600">If multiple accounts use this number, enter your email too. You’ll need both codes.</span>
            </label>}
            {method.id !== 'link' && sameRequest && previous.until + 540000 > now && (
              <button type="button" disabled={busy} className="text-sm font-bold text-red-700"
                onClick={() => { setRequestId(previous.id); setCode(''); setEmailCode(''); setError(''); setStage('otp') }}>
                Enter existing OTP
              </button>
            )}
            <button className={submit} disabled={busy || wait > 0}>{busy ? 'Requesting...' : wait ? 'Try again in ' + wait + 's' : method.id === 'link' ? 'Send reset link' : 'Send OTP'}</button>
          </form>
        )}
        {(stage === 'otp' || stage === 'sent') && <>
          {method.mobile && <p className="text-sm font-semibold">
            {method.label} requested for •••• {phone.replace(/\D/g, '').slice(-4)}
            <button type="button" disabled={busy} className="ml-2 text-red-700 underline"
              onClick={() => { setStage('contact'); setError('') }}>Edit number</button>
          </p>}
          <p className="text-sm leading-relaxed text-slate-600">
            {accountEmail ? 'If both details match, enter the mobile code and the separate email code within 10 minutes.' :
              method.mobile ? 'If this number is shared, select Edit number and add your registered email. Codes expire in 10 minutes.' :
              stage === 'sent' ? 'If this email matches an account, look for a reset link in your inbox or spam folder. It expires in 15 minutes.' :
              'If your details match an account, check ' + (method.mobile ? (method.id === 'sms' ? 'SMS' : 'WhatsApp') : 'your email') + ' for a six-digit code. It expires in 10 minutes.'}
          </p>
          {stage === 'otp' && <form className="space-y-4" onSubmit={verify}>
            {accountEmail && <p className="text-sm font-bold">{method.label}</p>}
            <input className={field + ' text-center tracking-[0.4em]'} aria-label="Verification code" inputMode="numeric"
              autoComplete="one-time-code" required maxLength={6} pattern="[0-9]{6}" value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
            {accountEmail && <label className="block text-sm font-bold">Email OTP
              <input className={field + ' mt-2 text-center tracking-[0.4em]'} inputMode="numeric" autoComplete="off"
                required maxLength={6} pattern="[0-9]{6}" value={emailCode} onChange={e => setEmailCode(e.target.value.replace(/\D/g, ''))} />
            </label>}
            <button className={submit} disabled={busy || code.length !== 6 || (accountEmail && emailCode.length !== 6)}>Verify OTP</button>
          </form>}
          <div className="flex flex-wrap justify-between gap-3 text-sm font-bold">
            <button className="text-red-700 disabled:text-slate-500" disabled={busy || wait > 0} onClick={request}>
              {wait ? 'Resend in ' + wait + 's' : stage === 'sent' ? 'Resend link' : 'Resend OTP'}
            </button>
            <button disabled={busy} onClick={() => { setStage('contact'); setError('') }}>Change method</button>
          </div>
        </>}
        {stage === 'password' && <form className="space-y-4" onSubmit={changePassword}>
          <p className="text-sm text-slate-600">Use at least 8 characters. You will need to sign in again on all devices.</p>
          <label className="block text-sm font-bold">New password
            <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={field + ' mt-2'} />
          </label>
          <label className="block text-sm font-bold">Confirm new password
            <input name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={field + ' mt-2'} />
          </label>
          <button className={submit} disabled={busy}>{busy ? 'Saving...' : 'Change password'}</button>
        </form>}
        {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error}
          {stage === 'password' && <Link to="/forgot-password" replace onClick={() => { setStage('contact'); setError(''); setGrant(null) }} className="mt-2 block font-bold underline">Start again</Link>}
        </div>}
        {stage === 'done' && <p className="text-center text-sm">Sign in with your new password.</p>}
        <Link to="/account" replace className="flex items-center justify-center gap-2 py-2 text-sm font-bold text-red-700"><ArrowLeft size={16} /> Back to sign in</Link>
      </div>
    </section>
  )
}
