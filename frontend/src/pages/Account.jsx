import OrderPdfButton from '../components/OrderPdfButton.jsx'
import ProfileOverview from '../components/ProfileOverview.jsx'
import { getIndianStateName } from '../../../shared/invoiceTax.mjs'
import { lookupPin, changePin } from '../../../shared/pincode.mjs'
import PinHint from '../../../shared/PinHint.jsx'
import { downloadOrderBill } from '../../../shared/downloadOrderBill.mjs'
import { billLines, storeGstRate } from '../../../shared/invoiceTax.mjs'
import { useStoreContact } from '../context/StoreContentContext.jsx'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiFetch } from '../utils/api.js'
import { AUTH_STATE_EVENT_NAME } from '../data/liveProducts.js'
import {
  User,
  Mail,
  Phone,
  Building,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  LogOut,
  ShoppingBag,
  CreditCard,
  MapPin,
  ChevronRight,
  ShieldCheck,
  Smartphone,
  Sparkles,
  HelpCircle,
  Truck,
  Printer,
  Gift
} from 'lucide-react'

export default function Account() {
  const contact = useStoreContact()
  const [user, setUser] = useState(null)
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(true)
  const [authMode, setAuthMode] = useState('login') // 'login' | 'register'
  const [otpChallenge, setOtpChallenge] = useState(null)
  const [otpCode, setOtpCode] = useState('')
  const [otpResendSeconds, setOtpResendSeconds] = useState(0)
  const [otpResending, setOtpResending] = useState(false)
  
  // Dashboard active tab
  const [activeTab, setActiveTab] = useState('profile') // 'profile' | 'orders' | 'addresses' | 'wholesale'

  // Form Fields - Login
  const [identifier, setIdentifier] = useState('')

  // Form Fields - Register
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regRole, setRegRole] = useState('customer') // 'customer' | 'wholesaler'
  const [regCompanyName, setRegCompanyName] = useState('')
  const [regPanNumber, setRegPanNumber] = useState('')
  const [regGstin, setRegGstin] = useState('')
  const [regReferralCode, setRegReferralCode] = useState('')
  const [regDateOfBirth, setRegDateOfBirth] = useState('')
  const [regAddress, setRegAddress] = useState('')
  const [regCity, setRegCity] = useState('')
  const [regState, setRegState] = useState('')
  const [regArea, setRegArea] = useState('')
  const [regPincode, setRegPincode] = useState('')

  // Form Fields - Profile Edit
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editCompanyName, setEditCompanyName] = useState('')
  const [editGstin, setEditGstin] = useState('')

  // Form Fields - Addresses
  const [addressLine, setAddressLine] = useState('')
  const [addressPhone, setAddressPhone] = useState('')
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')
  const [pincode, setPincode] = useState('')
  const [isDefault, setIsDefault] = useState(false)

  // Dynamic Data
  const [overview, setOverview] = useState(null)
  const [orders, setOrders] = useState([])
  const [isFetchingOrders, setIsFetchingOrders] = useState(false)

  // Global Alerts
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [syncError, setSyncError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  // Load auth state on mount
  useEffect(() => {
    if (otpResendSeconds <= 0) return undefined
    const timer = window.setTimeout(() => setOtpResendSeconds((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [otpResendSeconds])

  useEffect(() => {
    const savedToken = localStorage.getItem('user_token')
    const savedUser = localStorage.getItem('user')
    if (savedToken && savedUser) {
      try {
        setToken(savedToken)
        const parsedUser = JSON.parse(savedUser)
        setUser(parsedUser)
        
        // Initialize profile edit fields
        setEditName(parsedUser.name || '')
        setEditPhone(parsedUser.phone || '')
        setEditCompanyName(parsedUser.companyName || '')
        setEditGstin(parsedUser.gstin || '')
      } catch (e) {
        localStorage.removeItem('user_token')
        localStorage.removeItem('user')
        window.dispatchEvent(new Event(AUTH_STATE_EVENT_NAME))
      }
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const syncSession = () => {
      const current = localStorage.getItem('user_token')
      setToken(current || '')
      if (!current) setUser(null)
    }
    window.addEventListener(AUTH_STATE_EVENT_NAME, syncSession)
    return () => window.removeEventListener(AUTH_STATE_EVENT_NAME, syncSession)
  }, [])

  // Recheck the signed-in account without overwriting an in-progress edit.
  useEffect(() => {
    if (!user || !token) {
      setOverview(null)
      setOrders([])
      return
    }
    let active = true
    let busy = false
    const refresh = async (first = false) => {
      if (busy || document.hidden) return
      busy = true
      const cached = localStorage.getItem('user')
      const options = { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
      const current = () => active && localStorage.getItem('user_token') === token
      const read = async path => {
        const response = await apiFetch(path, options)
        const result = await response.json()
        if (!response.ok || !result.success) throw new Error(result.message || 'Unable to load account data.')
        return result
      }
      const refreshProfile = async () => {
        // Reconcile delivered rewards before reading the profile balance.
        if (first) await read('/api/wallet').catch(() => {})
        const { user: profile } = await read('/api/auth/me')
        if (!profile || !current() || cached !== localStorage.getItem('user')) return
        const previous = JSON.parse(cached || '{}')
        for (const [field, set] of [['name', setEditName], ['phone', setEditPhone],
          ['companyName', setEditCompanyName], ['gstin', setEditGstin]]) {
          set(value => value === (previous[field] || '') ? profile[field] || '' : value)
        }
        setUser(profile)
        localStorage.setItem('user', JSON.stringify(profile))
      }
      const refreshOrders = async () => {
        if (!['orders','bills','profile'].includes(activeTab)) return
        if (first) setIsFetchingOrders(true)
        try {
          const result = await read('/api/orders/my-orders')
          if (current()) {
            setOrders(result.orders || [])
            setOverview({ account: user._id || user.email, message: result.profileMessage, asOf: result.asOf })
          }
        } finally {
          if (active) setIsFetchingOrders(false)
        }
      }
      const results = await Promise.allSettled([refreshProfile(), refreshOrders()])
      const failure = results.find(result => result.status === 'rejected')
      if (current()) setSyncError(failure ? 'Account refresh failed. Showing the last available data.' : '')
      busy = false
    }
    const resume = () => refresh()
    refresh(true)
    const timer = window.setInterval(resume, 15000)
    window.addEventListener('focus', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [token, user?._id, activeTab])

  const handleLogin = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setActionLoading(true)

    try {
      const res = await apiFetch('/api/auth/request-login-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() })
      })
      const data = await res.json()
      if (res.ok && data.success && data.otpRequired) {
        setOtpChallenge({ challengeId: data.challengeId, purpose: 'login', destination: identifier.trim(), channel: data.channel })
        setOtpResendSeconds(30)
      } else {
        setErrorMsg(data.message || 'Could not send OTP. Please try again.')
      }
    } catch (err) {
      setErrorMsg('Connection failed. Please check your internet.')
    } finally {
      setActionLoading(false)
    }
  }

  const [gstLoading, setGstLoading] = useState(false)
  const [gstMessage, setGstMessage] = useState('')
  const [gstResult, setGstResult] = useState(null)

  const gstRequest = useRef(null)
  useEffect(() => () => gstRequest.current?.abort(), [])

  function updateGstin(value) {
    const next = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15)
    if (next === regGstin) return
    gstRequest.current?.abort()
    gstRequest.current = null
    setGstLoading(false)
    if (gstResult) {
      // Clear only values that still match the previous lookup.
      for (const [key, setter] of Object.entries(businessFields)) {
        setter(old => old === gstResult[key] ? '' : old)
      }
    }
    setGstResult(null)
    setGstMessage('')
    setRegGstin(next)
    if (next.length === 15) fetchBusiness(next)
  }

  const businessFields = { companyName: setRegCompanyName, pan: setRegPanNumber,
    address: setRegAddress, area: setRegArea, pincode: setRegPincode, city: setRegCity, state: setRegState }

  async function fetchBusiness(gstin) {
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(gstin)) {
      setGstMessage('Enter a valid 15-character GSTIN to fetch details.')
      return
    }
    const controller = new AbortController()
    gstRequest.current = controller
    const timer = setTimeout(() => controller.abort(), 12000)
    setGstLoading(true)
    let business
    try {
      const res = await apiFetch('/api/auth/gst-details', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gstin }), signal: controller.signal
      })
      if (res.ok) business = (await res.json()).business
    } catch {
      // PAN and state can still be derived locally.
    } finally {
      clearTimeout(timer)
    }
    if (gstRequest.current !== controller) return
    gstRequest.current = null
    setGstLoading(false)
    const place = lookupPin(business?.pincode)
    const details = { ...business, pan: gstin.slice(2, 12),
      city: business?.city || place?.city,
      state: business?.state || place?.state || getIndianStateName(gstin.slice(0, 2)) }
    for (const [key, setter] of Object.entries(businessFields)) {
      if (details[key]) setter(old => old || details[key])
    }
    setGstResult(details)
    setGstMessage(business?.companyName
      ? 'Found: ' + business.companyName + '. Please review your details.'
      : 'Check your PAN and state. Enter the company name and address. Your PIN code fills in the city and state.')
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (gstLoading) return
    setErrorMsg('')
    setSuccessMsg('')
    setActionLoading(true)

    const payload = {
      name: regName,
      email: regEmail,
      phone: regPhone,
      role: regRole,
      companyName: regRole === 'wholesaler' ? regCompanyName : '',
      panNumber: regPanNumber,
      gstin: regRole === 'wholesaler' ? regGstin : '',
      referralCode: regReferralCode.trim(),
      dateOfBirth: regDateOfBirth,
      address: regAddress,
      city: regCity,
      state: regState,
      area: regArea,
      pincode: regPincode
    }

    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await res.json()

      if (res.ok && data.success && data.otpRequired) {
        setOtpChallenge({ challengeId: data.challengeId, purpose: 'register', phone: data.mobile, channel: data.channel })
        setOtpResendSeconds(30)
        setSuccessMsg(data.message || 'Verification code sent to your mobile number and email address.')
        return
      }
      setErrorMsg(data.message || 'Registration requires WhatsApp verification.')
    } catch (err) {
      setErrorMsg('Connection error. Could not complete registration.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleResendOtp = async () => {
    if (!otpChallenge || otpResending || otpResendSeconds > 0) return
    setErrorMsg('')
    setOtpResending(true)
    try {
      const res = await apiFetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: otpChallenge.challengeId, purpose: otpChallenge.purpose })
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.message || 'Could not resend the verification code.')
      setOtpCode('')
      setOtpResendSeconds(30)
      if (data.channel) setOtpChallenge(prev => prev && ({ ...prev, channel: data.channel }))
      setSuccessMsg(data.message)
    } catch (err) {
      setErrorMsg(err.message || 'Could not resend the verification code.')
    } finally {
      setOtpResending(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    if (!otpChallenge) return
    setErrorMsg('')
    setSuccessMsg('')
    setActionLoading(true)
    try {
      const endpoint = otpChallenge.purpose === 'login' ? 'verify-login-otp' : 'verify-registration-otp'
      const res = await apiFetch(`/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: otpChallenge.challengeId, otp: otpCode.trim() })
      })
      const data = await res.json()
      if (res.ok && data.success && data.accessToken) {
        localStorage.setItem('user_token', data.accessToken)
        localStorage.setItem('user', JSON.stringify(data.user))
        window.dispatchEvent(new Event(AUTH_STATE_EVENT_NAME))
        setToken(data.accessToken)
        setUser(data.user)
        setEditName(data.user.name || '')
        setEditPhone(data.user.phone || '')
        setEditCompanyName(data.user.companyName || '')
        setEditGstin(data.user.gstin || '')
        setIdentifier('')
        setSuccessMsg(otpChallenge.purpose === 'register' ? 'Account created and OTP verified.' : 'OTP verified. Logged in successfully!')
        setOtpChallenge(null)
        setOtpCode('')
      } else {
        setErrorMsg(data.message || 'OTP verification failed.')
      }
    } catch (err) {
      setErrorMsg('Could not verify OTP. Please try again.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setActionLoading(true)

    const payload = {
      name: editName,
      phone: editPhone,
      companyName: editCompanyName,
      gstin: editGstin
    }

    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })
      const data = await res.json()

      if (res.ok && data.success) {
        localStorage.setItem('user', JSON.stringify(data.user))
        setUser(data.user)
        setSuccessMsg('Profile updated successfully!')
      } else {
        setErrorMsg(data.message || 'Profile update failed.')
      }
    } catch (err) {
      setErrorMsg('Failed to sync updates with server.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleAddAddress = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setActionLoading(true)

    if (!addressLine.trim() || !addressPhone.trim() || !city.trim() || !stateName.trim() || !/^\d{6}$/.test(pincode.trim())) {
      setErrorMsg('Please complete all address fields.')
      setActionLoading(false)
      return
    }

    const newAddress = {
      street: addressLine,
      phone: addressPhone,
      city,
      state: stateName,
      zipCode: pincode,
      isDefault
    }

    const updatedAddresses = [...(user.addresses || []), newAddress]

    try {
      // Put directly to server profile addresses
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ addresses: updatedAddresses })
      })
      const data = await res.json()

      if (res.ok && data.success) {
        localStorage.setItem('user', JSON.stringify(data.user))
        setUser(data.user)
        setSuccessMsg('Address added successfully!')
        setAddressLine('')
        setAddressPhone('')
        setCity('')
        setStateName('')
        setPincode('')
        setIsDefault(false)
      } else {
        setErrorMsg(data.message || 'Failed to save address.')
      }
    } catch (err) {
      setErrorMsg('Failed to update address book on database.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDeleteAddress = async (indexToDelete) => {
    setErrorMsg('')
    setSuccessMsg('')
    setActionLoading(true)

    const updatedAddresses = (user.addresses || []).filter((_, idx) => idx !== indexToDelete)

    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ addresses: updatedAddresses })
      })
      const data = await res.json()

      if (res.ok && data.success) {
        localStorage.setItem('user', JSON.stringify(data.user))
        setUser(data.user)
        setSuccessMsg('Address removed successfully.')
      } else {
        setErrorMsg(data.message || 'Failed to delete address.')
      }
    } catch (err) {
      setErrorMsg('Failed to update database.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleLogout = () => {
    apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    localStorage.removeItem('user_token')
    localStorage.removeItem('user')
    window.dispatchEvent(new Event(AUTH_STATE_EVENT_NAME))
    setUser(null)
    setToken('')
    setSuccessMsg('Logged out successfully.')
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-red-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <section className="section-gap">
      <div className="container-main max-w-6xl">
        
        {/* Global Notification Banners */}
        {errorMsg && (
          <div className="mb-6 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-600 flex items-center gap-3 border border-red-100 animate-in fade-in duration-200">
            <AlertCircle size={18} className="flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-6 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700 flex items-center gap-3 border border-emerald-100 animate-in fade-in duration-200">
            <CheckCircle2 size={18} className="flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* LOGGED OUT PORTAL */}
        {!user ? (
          <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
            
            {/* Header Tabs */}
            <div className="flex border-b border-slate-100 bg-slate-50/50">
              <button
                disabled={actionLoading || !!otpChallenge}
                onClick={() => { setAuthMode('login'); setErrorMsg(''); setSuccessMsg(''); }}
                className={`flex-1 py-4 text-sm font-bold transition duration-300 ${
                  authMode === 'login'
                    ? 'border-b-2 border-red-600 text-red-700 bg-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                disabled={actionLoading || !!otpChallenge}
                onClick={() => { setAuthMode('register'); setErrorMsg(''); setSuccessMsg(''); }}
                className={`flex-1 py-4 text-sm font-bold transition duration-300 ${
                  authMode === 'register'
                    ? 'border-b-2 border-red-600 text-red-700 bg-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="p-8 md:p-10">
              {/* Brand Heading */}
              <div className="text-center mb-8">
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-red-600">IT SAATHI</span>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
                  {authMode === 'login' ? 'Welcome Back!' : 'Join our Network'}
                </h2>
                <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
                  {authMode === 'login' 
                    ? 'Login to access saved address book, order status, and wholesale cashback balance.' 
                    : 'Sign up as a regular consumer or register your business to request official Wholesale trading status.'}
                </p>
              </div>

              {/* LOGIN FORM */}
              {otpChallenge && (
                <form onSubmit={handleVerifyOtp} className="space-y-4 text-sm">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                    <Smartphone className="mx-auto mb-2 text-red-600" size={22} />
                    <p className="font-semibold text-slate-700">
                      {otpChallenge.purpose === 'register'
                        ? `Enter the 6-digit OTP sent via WhatsApp to ${otpChallenge.phone}.`
                        : `Enter the 6-digit code sent via ${otpChallenge.channel} to ${otpChallenge.destination}.`}
                    </p>
                  </div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">{otpChallenge.purpose === 'register' ? 'WhatsApp OTP' : '6-digit OTP'}</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    required
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 px-4 text-center text-lg tracking-[0.4em] outline-none focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100"
                  />
                  <button type="submit" disabled={actionLoading || otpResending || otpCode.length !== 6} className="w-full rounded-full bg-slate-950 py-3.5 text-sm font-bold text-white transition hover:bg-red-600 disabled:opacity-50">
                    {actionLoading ? 'Verifying OTP...' : 'Verify OTP'}
                  </button>
                  <button type="button" disabled={actionLoading || otpResending || otpResendSeconds > 0} onClick={handleResendOtp} className="w-full py-2 text-xs font-bold text-red-600 disabled:text-slate-400">
                    {otpResending ? 'Sending code...' : otpResendSeconds > 0 ? `Resend code in ${otpResendSeconds}s` : 'Resend code'}
                  </button>
                  <button type="button" disabled={actionLoading || otpResending} onClick={() => { setOtpChallenge(null); setOtpCode(''); setOtpResendSeconds(0); setSuccessMsg(''); setErrorMsg(''); }} className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-900">
                    Back
                  </button>
                </form>
              )}

              {!otpChallenge && authMode === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4 text-sm">
                  <label htmlFor="login-identifier" className="block font-bold text-slate-700">Mobile number or email</label>
                  <input
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    maxLength={254}
                    placeholder="Mobile number or email address"
                    value={identifier}
                    onChange={e => setIdentifier(e.target.value)}
                    disabled={actionLoading}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 px-4 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                  />
                  <p className="text-xs text-slate-500">We'll send a 6-digit OTP by WhatsApp to your registered mobile number or by email.</p>

                  <button
                    type="submit"
                    disabled={actionLoading || !identifier.trim()}
                    className="w-full rounded-full bg-slate-950 py-3.5 text-sm font-bold text-white transition hover:bg-red-600 focus:ring-4 focus:ring-red-100 disabled:opacity-50 mt-2 shadow-md inline-flex items-center justify-center gap-2"
                  >
                    {actionLoading ? 'Sending OTP...' : 'Next'}
                  </button>
                </form>
              )}

              {/* REGISTER FORM */}
              {!otpChallenge && authMode === 'register' && (
                <form onSubmit={handleRegister} className="text-sm">
                  <fieldset className="min-w-0 space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Account Type</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        aria-pressed={regRole === 'customer'} onClick={() => { updateGstin(''); setRegRole('customer') }}
                        className={`p-3 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                          regRole === 'customer'
                            ? 'border-red-600 bg-red-50/40 text-red-700'
                            : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <User size={16} />
                        <span>Customer</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={regRole === 'wholesaler'} onClick={() => setRegRole('wholesaler')}
                        className={`p-3 rounded-2xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                          regRole === 'wholesaler'
                            ? 'border-red-600 bg-red-50/40 text-red-700'
                            : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <Building size={16} />
                        <span>Business</span>
                      </button>
                    </div>
                  </div>

                  {regRole === 'wholesaler' && (
                    <div>
                      <label htmlFor="reg-gst" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">GSTIN / UIN Number (Optional)</label>
                      <div className="flex flex-wrap gap-2">
                        <input id="reg-gst" className="min-w-0 flex-auto rounded-xl border border-slate-300 px-4 py-3 uppercase" placeholder="Enter GSTIN / UIN" autoCapitalize="characters" spellCheck={false}
                          value={regGstin} onChange={e => updateGstin(e.target.value)}
                          pattern="[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]" title="Enter a valid 15-character GSTIN" />
                      </div>
                      <p role="status" className={gstResult?.companyName ? 'mt-2 text-emerald-700' : 'mt-2 text-slate-600'}>{gstLoading ? 'Checking details...' : gstMessage || 'Enter your GSTIN to fill in your PAN and state.'}</p>
                      {gstResult && !gstResult.companyName && (
                        <a href="https://services.gst.gov.in/services/searchtp" target="_blank" rel="noopener noreferrer"
                          className="mt-2 inline-block font-semibold text-blue-700 underline">
                          Check company details on the GST portal
                        </a>
                      )}
                    </div>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input
                        type="text"
                        placeholder="Shivam Gupta"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        required
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                      />
                    </div>
                  </div>

                  {regRole === 'wholesaler' && (
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Company Name</label>
                      <div className="relative">
                        <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                          type="text"
                          placeholder="Enter company name"
                          value={regCompanyName}
                          onChange={(e) => setRegCompanyName(e.target.value)}
                          required
                          maxLength={255}
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">PAN Number (Optional)</label>
                    <div className="relative">
                      <FileText className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input
                        type="text"
                        placeholder="Enter PAN number"
                        value={regPanNumber}
                        onChange={(e) => setRegPanNumber(e.target.value.toUpperCase())}
                        maxLength={10}
                        pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]"
                        title="Enter a valid 10-character PAN number"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="registration-dob" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Date of Birth <span className="normal-case tracking-normal text-slate-400">(Optional · gifting purpose)</span></label>
                    <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 px-3.5 transition focus-within:border-red-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-red-100">
                      <Gift aria-hidden="true" className="pointer-events-none shrink-0 text-slate-400" size={16} />
                      <input
                        id="registration-dob"
                        aria-describedby="birthday-hint"
                        type="date"
                        value={regDateOfBirth}
                        onChange={(e) => setRegDateOfBirth(e.target.value)}
                        max={new Date().toISOString().slice(0, 10)}
                        autoComplete="bday"
                        className="min-w-0 flex-1 bg-transparent py-3 font-medium outline-none"
                      />
                    </div>
                    <p id="birthday-hint" className="mt-1.5 text-xs text-slate-400">Share your birthday so we can send you a little surprise.</p>
                  </div>

                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input
                        type="email"
                        placeholder="Support@itsaathi.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        required
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Mobile Number (WhatsApp)</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input
                        type="tel"
                        placeholder="+91 80060 33345"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        required
                        maxLength={18}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                      />
                    </div>
                  </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Address</label>
                    <textarea
                      placeholder="Enter your address"
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      required
                      maxLength={500}
                      rows={3}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-3 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Pincode</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Enter 6-digit pincode"
                        value={regPincode}
                        onChange={(e) => changePin(e.target.value, regPincode, setRegPincode, setRegCity, setRegState)}
                        required
                        minLength={6}
                        maxLength={6}
                        pattern="[0-9]{6}"
                        title="Enter a valid 6-digit pincode"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                      />
                      <PinHint pin={regPincode} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">City</label>
                      <input
                        type="text"
                        placeholder="Enter your city"
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        required
                        maxLength={100}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">State</label>
                      <input
                        type="text"
                        placeholder="Enter your state"
                        value={regState}
                        onChange={(e) => setRegState(e.target.value)}
                        required
                        maxLength={100}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Area</label>
                      <input
                        type="text"
                        placeholder="Enter your area"
                        value={regArea}
                        onChange={(e) => setRegArea(e.target.value)}
                        required
                        maxLength={150}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Referral Code (Optional)</label>
                    <input
                      type="text"
                      placeholder="Enter referral code"
                      value={regReferralCode}
                      onChange={(e) => setRegReferralCode(e.target.value)}
                      maxLength={64}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={actionLoading || gstLoading}
                    className="w-full rounded-full bg-slate-950 py-3.5 text-sm font-bold text-white transition hover:bg-red-600 focus:ring-4 focus:ring-red-100 disabled:opacity-50 mt-2 shadow-md inline-flex items-center justify-center gap-2"
                  >
                    {actionLoading ? 'Sending OTP...' : 'Send WhatsApp OTP'}
                  </button>
                  </fieldset>
                </form>
              )}
            </div>
          </div>
        ) : (
          
          /* LOGGED IN ACCOUNT CONSOLE */
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">
            
            {/* Sidebar Menu */}
            <div className="min-w-0 space-y-6">
              
              {/* Profile Card Summary */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-700 font-black text-xl mb-3">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'C'}
                </div>
                <h3 className="text-base font-black text-slate-900 truncate leading-tight">{user.name}</h3>
                <p className="text-xs text-slate-400 truncate mt-0.5">{user.email}</p>
                
                {/* Role Badge */}
                <div className="mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-700 uppercase tracking-wider">
                  {user.role === 'wholesaler' ? 'B2B Wholesaler' : 'Retail Customer'}
                </div>

                {user.role === 'wholesaler' && (
                  <div className="mt-2">
                    {user.status === 'PendingApproval' ? (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <Clock size={10} />
                        Pending Approval
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <ShieldCheck size={10} />
                        Wholesale Active
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Sidebar Menu Items */}
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-sm text-sm font-bold">
                <nav className="space-y-1">
                  {[
                    { id: 'profile', label: 'My Profile', icon: User },
                    { id: 'orders', label: 'Order History', icon: ShoppingBag },
                    { id: 'bills', label: 'GST BILL', icon: FileText },
                    { id: 'addresses', label: 'Address Book', icon: MapPin },
                    { id: 'wholesale', label: 'Wholesale & B2B', icon: Building, cond: user.role === 'wholesaler' }
                  ].map(tab => {
                    if (tab.cond === false) return null
                    const Icon = tab.icon
                    return (
                      <button
                        key={tab.id}
                        onClick={() => { setActiveTab(tab.id); setErrorMsg(''); setSuccessMsg(''); }}
                        className={`w-full flex items-center justify-between rounded-2xl px-4 py-3 transition ${
                          activeTab === tab.id
                            ? 'bg-red-50 text-red-700'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon size={16} />
                          <span>{tab.label}</span>
                        </div>
                        <ChevronRight size={14} className={activeTab === tab.id ? 'text-red-600' : 'text-slate-300'} />
                      </button>
                    )
                  })}

                  <Link
                    to="/wallet"
                    className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-emerald-700 transition hover:bg-emerald-50"
                  >
                    <div className="flex items-center gap-2.5">
                      <Gift size={16} />
                      <span>Rewards Wallet</span>
                    </div>
                    <ChevronRight size={14} className="text-emerald-500" />
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 rounded-2xl px-4 py-3 text-red-600 hover:bg-red-50 transition border-t border-slate-100 mt-2 pt-3"
                  >
                    <LogOut size={16} />
                    <span>Logout Session</span>
                  </button>
                </nav>
              </div>

              {/* Quick WhatsApp Support desk widget */}
              <div className="rounded-3xl bg-slate-900 p-5 text-white shadow-md relative overflow-hidden">
                <div className="absolute right-[-10px] bottom-[-10px] opacity-10">
                  <HelpCircle size={100} />
                </div>
                <h4 className="font-black text-sm tracking-wide">Need Support?</h4>
                <p className="text-xs text-white/70 mt-1 leading-relaxed">
                  Have doubts about product specifications or dynamic orders? Speak directly to our support desk on WhatsApp.
                </p>
                <a
                  href={`https://wa.me/${contact.whatsapp}?text=${encodeURIComponent('Hello IT SAATHI, I need customer support with my account.')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 block text-center rounded-xl bg-white px-4 py-2 text-xs font-black text-slate-950 transition hover:bg-red-600 hover:text-white"
                >
                  Message Support
                </a>
              </div>
            </div>

            {/* Main Tab View */}
            <div className="min-w-0 space-y-6 [overflow-wrap:anywhere]">
              
              {/* Profile Overview and Welcome header banner */}
              <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-red-950 p-6 md:p-8 text-white shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-red-400 font-bold flex items-center gap-1.5">
                    <Sparkles size={12} />
                    Verified Customer Portal
                  </span>
                  <h1 className="text-2xl md:text-3xl font-black mt-1.5 tracking-tight">Hello, {user.name}!</h1>
                  <p className="text-xs text-white/70 mt-1">Smart Tech, Trusted Service since 2016.</p>
                </div>
                
                {/* Cashback balance summary card */}
                <Link to="/wallet" className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 min-w-[180px] transition hover:bg-white/15">
                  <span className="text-[10px] uppercase tracking-wider text-white/60 font-bold block">Cashback Balance</span>
                  <p className="text-2xl font-black text-red-400 mt-1">₹{(user.cashbackBalance || 0).toLocaleString('en-IN')}</p>
                  <span className="text-[9px] text-white/50 block mt-0.5">Use your balance at checkout · View wallet</span>
                </Link>
              </div>

              {activeTab === 'profile' && overview?.account === (user._id || user.email) &&
                <ProfileOverview user={user} orders={orders} overview={overview} navigate={setActiveTab} />}
              {/* PROFILE TAB PANEL */}
              {syncError && <p role="alert" className="mb-3 text-sm text-amber-800">{syncError}</p>}
              {activeTab === 'profile' && (
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-black text-slate-900 mb-6 tracking-tight flex items-center gap-2">
                    <User size={18} className="text-red-600" />
                    Profile Details
                  </h2>

                  <form onSubmit={handleUpdateProfile} className="space-y-6 text-sm">
                    <div className="grid gap-6 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Full Name</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          required
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white font-medium"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Phone Number</label>
                        <input
                          type="tel"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          required
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white font-medium"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Email Address</label>
                        <input
                          type="email"
                          value={user.email}
                          disabled
                          className="w-full rounded-2xl border border-slate-200 bg-slate-100 py-3 px-4 text-slate-400 font-medium cursor-not-allowed"
                        />
                        <p className="text-[10px] text-slate-400 mt-1">Contact support to change your account email address.</p>
                      </div>

                      {user.role === 'wholesaler' && (
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Company Name</label>
                          <input
                            type="text"
                            value={editCompanyName}
                            onChange={(e) => setEditCompanyName(e.target.value)}
                            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white font-medium"
                          />
                        </div>
                      )}
                    </div>

                    {user.role === 'wholesaler' && (
                      <div className="border-t border-slate-100 pt-6">
                        <div className="grid gap-6 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">GSTIN Number</label>
                            <input
                              type="text"
                              value={editGstin}
                              onChange={(e) => setEditGstin(e.target.value)}
                              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white font-medium uppercase"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="pt-4">
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="rounded-full bg-slate-950 px-6 py-3 text-sm font-bold text-white transition hover:bg-red-600 disabled:opacity-50 shadow-md inline-flex items-center gap-2"
                      >
                        {actionLoading ? 'Saving changes...' : 'Save Profile Updates'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ORDER HISTORY TAB PANEL */}
              {activeTab === 'bills' && (
                <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
                  <h2 className="flex items-center gap-2 text-lg font-black"><FileText size={20} className="text-red-600" />GST BILL</h2>
                  {isFetchingOrders ? <p role="status">Loading bills...</p> :
                    !orders.length ? <p className="text-sm text-slate-500">Your bills will appear here after checkout.</p> :
                    orders.map(order => (
                      <article key={order._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4">
                        <div className="min-w-0 [overflow-wrap:anywhere]">
                          <h3 className="font-bold">{order.billName || 'Order PDF'}</h3>
                          <p className="text-xs text-slate-500">Order {order.orderId} | {new Date(order.createdAt).toLocaleDateString('en-IN')}</p>
                        </div>
                        <OrderPdfButton order={order} />
                        {order.billName && <button type="button" className="rounded-full bg-red-700 px-4 py-2 text-sm font-bold text-white"
                          onClick={async () => {
                            setErrorMsg('')
                            try {
                              const res = await apiFetch('/api/orders/' + encodeURIComponent(order._id) + '/bill', {
                                headers: { Authorization: 'Bearer ' + token }, cache: 'no-store'
                              })
                              await downloadOrderBill(res, order)
                            } catch (err) { setErrorMsg(err.message) }
                          }}>Download uploaded bill</button>}
                      </article>
                    ))}
                </section>
              )}

              {activeTab === 'orders' && (
                <div className="rounded-3xl border border-slate-200 bg-white p-3 sm:p-6 shadow-sm">
                  <div className="flex flex-col items-start gap-1 mb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:mb-6">
                    <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                      <ShoppingBag size={18} className="text-red-600" />
                      Order Ledger
                    </h2>
                    <span className="min-w-0 max-w-full text-xs font-medium text-slate-500">Linked to: {user.email}</span>
                  </div>

                  {isFetchingOrders ? (
                    <div className="py-12 flex flex-col items-center justify-center">
                      <div className="h-8 w-8 animate-spin rounded-full border-3 border-red-600 border-t-transparent" />
                      <p className="mt-2 text-xs font-bold text-slate-400">Checking dispatcher log...</p>
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="py-12 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-4">
                        <ShoppingBag size={24} />
                      </div>
                      <h4 className="font-bold text-slate-800 text-base">No Orders Located</h4>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                        You have not placed any orders yet. Visit our shop to browse computer parts, CCTV setups, or networking accessories.
                      </p>
                      <div className="mt-6">
                        <Link to="/shop" className="rounded-full bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-700 transition shadow-sm">
                          Browse hardware shop
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map(order => {
                        const orderTotal = Number(order.totalAmount) || 0
                        const walletUsed = Number(order.walletUsed) || 0
                        const payableAmount = Number(order.payableAmount ?? orderTotal)
                        return (
                          <div key={order._id || order.orderId} className="overflow-hidden rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition duration-300 shadow-xs">
                            
                            {/* Order Header */}
                            <div className="bg-red-50/70 border-b border-red-100 p-3 sm:p-4 text-slate-900 grid grid-cols-2 items-center gap-3 sm:flex sm:justify-between sm:flex-wrap">
                              <div>
                                <span className="text-[9px] uppercase tracking-wider text-slate-500 block font-bold">Order ID</span>
                                <span className="font-black text-red-700 text-sm">{order.orderId}</span>
                              </div>
                              <div className="text-right sm:text-left">
                                <span className="text-[9px] uppercase tracking-wider text-slate-500 block font-bold">Date Placed</span>
                                <span className="text-xs font-bold text-slate-800">{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                              </div>
                              <div>
                                {walletUsed > 0 && (
                                  <div className="mb-1 text-[9px] font-semibold text-slate-500">
                                    <div>Before wallet: ₹{orderTotal.toLocaleString('en-IN')}</div>
                                    <div className="text-emerald-700">Wallet: -₹{walletUsed.toLocaleString('en-IN')}</div>
                                  </div>
                                )}
                                <span className="text-[9px] uppercase tracking-wider text-slate-500 block font-bold">
                                  {walletUsed > 0 ? 'Grand Total · Final Due' : 'Grand Total'}
                                </span>
                                <span className="text-sm font-black text-red-700">₹{payableAmount.toLocaleString('en-IN')}</span>
                              </div>
                              <div className="text-right">
                                <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                                  order.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' :
                                  order.status === 'Cancelled' ? 'bg-red-100 text-red-800' :
                                  order.status === 'Shipped' ? 'bg-blue-100 text-blue-800' : 'bg-red-600 text-white animate-pulse'
                                }`}>
                                  {order.status}
                                </span>
                              </div>
                            </div>

                            {order.trackingNumber && (
                              <div className="border-b border-slate-100 bg-blue-50 px-4 py-3 text-xs text-slate-800">
                                <div>Tracking ID (AWB) <strong className="select-all break-all font-mono">{order.trackingNumber}</strong></div>
                                <div>{[order.shipmozoCourier, order.shipmozoStatus].filter(Boolean).join(' - ')}</div>
                              </div>
                            )}
                            {/* Order Body */}
                            <div className="p-3 sm:p-5 space-y-4 text-xs font-medium">
                              
                              {/* Items List */}
                              <div className="divide-y divide-slate-100 border-b border-slate-100">
                                {billLines(order).map((itm, i) => (
                                  <div key={i} className="grid grid-cols-2 items-center gap-x-3 gap-y-1 py-3 first:pt-0 sm:grid-cols-[minmax(0,1fr)_auto_auto] text-slate-700">
                                    <div className="col-span-2 min-w-0 sm:col-span-1">
                                      <span className="font-bold text-slate-900">{itm.name}</span>
                                      <span className="block text-slate-500 text-[11px] sm:inline sm:ml-2">SKU: {itm.sku}</span>
                                      {itm.gstAmount != null && <p className="text-xs text-slate-600">GST {order.gstRate != null && '(' + storeGstRate(order.gstRate) + '%)'} ₹{Number(itm.gstAmount).toFixed(2)}</p>}
                                    </div>
                                    <div className="text-slate-500">Qty: {itm.qty}</div>
                                    <div className="sm:min-w-[80px] text-right font-bold text-slate-900">₹{(itm.price * itm.qty).toLocaleString('en-IN')}</div>
                                  </div>
                                ))}
                              </div>

                              {/* Delivery info */}
                              <div className="grid gap-4 sm:grid-cols-2 text-[11px] text-slate-500 leading-relaxed border-b border-slate-100 pb-3">
                                <div>
                                  <span className="block font-black text-slate-700 uppercase tracking-wide text-[9px] mb-1">Shipping Details</span>
                                  <p className="font-bold text-slate-800">{order.customerName}</p>
                                  <p>{order.customerPhone}</p>
                                  <p className="italic text-slate-500 mt-1">{order.shippingAddress}</p>
                                </div>
                                <div>
                                  <span className="block font-black text-slate-700 uppercase tracking-wide text-[9px] mb-1">Billing Summary</span>
                                  {order.processingFee > 0 && <p>Plateform Fess: ₹{order.processingFee}</p>}
                                  <p>Payment: <span className="font-bold">{order.paymentMethod === 'COD'
                                    ? 'Cash on Delivery (COD)'
                                    : order.paymentMethod}</span></p>
                                  {['Razorpay', 'Cashfree', 'Wallet'].includes(order.paymentMethod) && (
                                    <p className="mt-1">Payment status: <span className="font-bold">{order.paymentStatus || 'Authorized'}</span></p>
                                  )}
                                  <p className="mt-1">For delivery dispatch queries, our support executive can assist with your transaction.</p>
                                </div>
                              </div>

                              <OrderPdfButton order={order} />
                              <div className="flex justify-between items-center flex-wrap gap-2 pt-1">
                                <span className="text-[10px] text-slate-400">Order Ref: #{order.orderId}</span>
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-lg">
                                  <CheckCircle2 size={13} />
                                  <span>Official Store Receipt Confirmed</span>
                                </span>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ADDRESS BOOK TAB PANEL */}
              {activeTab === 'addresses' && (
                <div className="space-y-6">
                  
                  {/* Saved Addresses list */}
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-black text-slate-900 mb-6 tracking-tight flex items-center gap-2">
                      <MapPin size={18} className="text-red-600" />
                      Saved Delivery Addresses
                    </h2>

                    {(!user.addresses || user.addresses.length === 0) ? (
                      <p className="text-xs font-semibold text-slate-400 italic">No delivery addresses saved in your workbook. Use the form below to register one.</p>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {user.addresses.map((addr, idx) => (
                          <div key={idx} className="relative p-5 rounded-2xl border border-slate-150 bg-slate-55/40 text-xs leading-relaxed">
                            {addr.isDefault && (
                              <span className="absolute top-4 right-4 bg-red-600 text-white font-black text-[8px] uppercase px-1.5 py-0.5 rounded-full">
                                Default
                              </span>
                            )}
                            <h4 className="font-black text-slate-800 text-sm flex items-center gap-1.5">
                              <MapPin size={14} className="text-red-600" />
                              Address #{idx + 1}
                            </h4>
                            <p className="mt-3 text-slate-700 font-semibold">{addr.street}</p>
                            <p className="text-slate-500">{addr.city}, {addr.state} - <span className="font-bold text-slate-800">{addr.zipCode}</span></p>
                            <p className="mt-1 text-slate-500">Mobile: {addr.phone || user.phone}</p>
                            
                            <div className="mt-4 border-t border-slate-100 pt-3 flex justify-end">
                              <button
                                onClick={() => handleDeleteAddress(idx)}
                                className="text-[10px] font-black text-red-600 hover:underline"
                              >
                                Delete Address
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add Address Form */}
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="font-bold text-slate-900 mb-4 text-sm">Add New Address</h3>
                    <form onSubmit={handleAddAddress} className="space-y-4 text-xs font-semibold">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Street Address</label>
                        <input
                          type="text"
                          placeholder="Complete house details, shop number, road name"
                          value={addressLine}
                          onChange={(e) => setAddressLine(e.target.value)}
                          required
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 px-3.5 outline-none focus:border-red-500 focus:bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Mobile Number</label>
                        <input
                          type="tel"
                          inputMode="tel"
                          placeholder="Enter delivery contact number"
                          value={addressPhone}
                          onChange={(e) => setAddressPhone(e.target.value)}
                          required
                          maxLength={18}
                          pattern="[+]?[0-9 ()-]{10,18}"
                          title="Enter a valid mobile number"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 px-3.5 outline-none focus:border-red-500 focus:bg-white"
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Pincode (ZIP)</label>
                          <input
                            type="text"
                            placeholder="6-digit e.g. 263139"
                            value={pincode}
                            required
                            inputMode="numeric"
                            maxLength={6}
                            pattern="[0-9]{6}"
                            title="Enter a valid 6-digit pincode"
                            onChange={(e) => changePin(e.target.value, pincode, setPincode, setCity, setStateName)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 px-3.5 outline-none focus:border-red-500 focus:bg-white"
                          />
                          <PinHint pin={pincode} />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">City</label>
                          <input
                            type="text"
                            placeholder="e.g. Haldwani"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            required
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 px-3.5 outline-none focus:border-red-500 focus:bg-white"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">State</label>
                          <input
                            type="text"
                            placeholder="e.g. Uttarakhand"
                            value={stateName}
                            onChange={(e) => setStateName(e.target.value)}
                            required
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 px-3.5 outline-none focus:border-red-500 focus:bg-white"
                          />
                        </div>

                      </div>

                      <div className="flex items-center gap-2 py-1">
                        <input
                          type="checkbox"
                          id="default_address_checkbox"
                          checked={isDefault}
                          onChange={(e) => setIsDefault(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                        />
                        <label htmlFor="default_address_checkbox" className="text-slate-600 cursor-pointer select-none">Set as primary default address</label>
                      </div>

                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="rounded-full bg-slate-950 px-5 py-2.5 text-xs font-black text-white hover:bg-red-600 transition disabled:opacity-50 inline-flex items-center gap-1.5"
                      >
                        Add Address Record
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* WHOLESALE B2B TAB PANEL */}
              {activeTab === 'wholesale' && user.role === 'wholesaler' && (
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6 text-sm">
                  <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                    <Building size={18} className="text-red-600" />
                    Wholesale B2B trade profile
                  </h2>

                  {user.status === 'PendingApproval' ? (
                    <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-5 space-y-3 leading-relaxed">
                      <div className="flex items-center gap-2 text-amber-800 font-bold">
                        <Clock size={18} />
                        <h4>Verification Application Under Management Review</h4>
                      </div>
                      <p className="text-xs text-amber-700/90 font-medium">
                        Your wholesale trading request for <span className="font-bold text-slate-900">{user.companyName}</span> (GSTIN: <span className="font-mono bg-white px-1.5 py-0.5 rounded border text-[11px] font-bold">{user.gstin}</span>) has been saved in our directory. Our administrators are validating tax records to authorize wholesale prices.
                      </p>
                      <p className="text-xs text-amber-700/90">
                        In the meantime, you can browse retail products or contact support directly on WhatsApp at <span className="font-bold text-slate-950">{contact.phone}</span> to expedite approval.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-5 space-y-3 leading-relaxed">
                      <div className="flex items-center gap-2 text-emerald-800 font-bold">
                        <CheckCircle2 size={18} />
                        <h4>Wholesale Trading Status: Activated</h4>
                      </div>
                      <p className="text-xs text-emerald-700/90 font-medium">
                        Excellent! Your B2B reseller account is certified. You have access to specialized pricing, corporate invoice generation with GST compliance, and high cashback ledger options.
                      </p>
                    </div>
                  )}

                  <div className="grid gap-6 sm:grid-cols-2 font-medium">
                    <div className="rounded-2xl border border-slate-100 p-4 space-y-2">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Trading Company</span>
                      <p className="text-base font-black text-slate-800">{user.companyName || 'Not Defined'}</p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 p-4 space-y-2">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">GSTIN Registry</span>
                      <p className="text-base font-black font-mono text-slate-800 uppercase">{user.gstin || 'Not Provided'}</p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-900 p-5 text-white space-y-3">
                    <h4 className="font-black text-sm tracking-wide flex items-center gap-1.5">
                      <Sparkles size={16} className="text-red-500 animate-pulse" />
                      Exclusive B2B Benefits
                    </h4>
                    <ul className="space-y-2 text-xs text-white/80 list-disc list-inside leading-relaxed">
                      <li>Up to <span className="text-red-400 font-bold">35% discount</span> on wholesale lots of Cat6 copper cables & coaxial connectors.</li>
                      <li>GST-compliant business tax invoices to claim input credit on surveillance CCTV systems.</li>
                      <li>Same-day local shipping in Haldwani and regional transport tracking.</li>
                      <li>Direct credit ledger support and cashbacks directly to store wallet balance.</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
