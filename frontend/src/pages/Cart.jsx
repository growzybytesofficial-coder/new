import DeliveryLocation from '../components/DeliveryLocation'
import { changePin, lookupPin } from '../../../shared/pincode.mjs'
import { billingText, readBilling } from '../../../shared/billing.mjs'
import PinHint from '../../../shared/PinHint.jsx'
import OrderNotice from '../components/OrderNotice'
import { MIN_ORDER, PROCESSING_FEE, orderTotalWithFee } from '../../../shared/orderPolicy.mjs'
import { billLines, storeGstRate } from '../../../shared/invoiceTax.mjs'
import { inclusiveOrderItems, orderTaxRows } from '../../../shared/invoiceTax.mjs'
import { useStoreContact } from '../context/StoreContentContext.jsx'
import { formatPriceAmount } from '../../../shared/price.mjs';
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { 
  ShoppingCart, 
  Trash2, 
  Minus, 
  Plus, 
  ArrowLeft, 
  CheckCircle2, 
  MapPin, 
  User, 
  Mail, 
  Phone, 
  CreditCard, 
  Truck, 
  Check, 
  MessageSquare,
  Tag,
  ShieldCheck,
  Building,
  Sparkles,
  Zap,
  FileText,
  Printer,
  Wallet,
  Gift
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import CartProductImage from '../components/CartProductImage'
import CartSuggestions from '../components/CartSuggestions'
import { useStoreContent } from '../context/StoreContentContext'
import { apiFetch } from '../utils/api.js'
import { AUTH_STATE_EVENT_NAME, PRODUCT_SYNC_EVENT_NAME } from '../data/liveProducts.js'
import confetti from 'canvas-confetti'
import BillButton from '../components/BillButton'

const dispatchInput = 'mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal text-slate-900 outline-none focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100'
const validPhone = value => /^[0-9]{10,15}$/.test(value.replace(/[^0-9]/g, ''))

const loadRazorpayCheckout = () => new Promise((resolve, reject) => {
  if (window.Razorpay) {
    resolve()
    return
  }
  const script = document.createElement('script')
  script.src = 'https://checkout.razorpay.com/v1/checkout.js'
  script.async = true
  script.onload = () => resolve()
  script.onerror = () => reject(new Error('Razorpay checkout could not be loaded.'))
  document.body.appendChild(script)
})

export default function Cart() {
  const contact = useStoreContact()
  const navigate = useNavigate()
  const { availableItems: cartItems, unavailableItems, stockStatus, updateQty, removeFromCart, removePurchased } = useCart()
  const refreshStock = () => window.dispatchEvent(new Event(PRODUCT_SYNC_EVENT_NAME))
  const { content } = useStoreContent()

  // Form states
  const codEnabled = content?.settings?.codEnabled !== false
  const [selectedMethod, setPaymentMethod] = useState('COD')
  const paymentMethod = !codEnabled && selectedMethod === 'COD' ? 'UPI' : selectedMethod
  const [gstNumber, setGstNumber] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [includeGstInvoice, setIncludeGstInvoice] = useState(false)
  const [whatsappOrderUpdates, setWhatsappOrderUpdates] = useState(false)
  const [walletBalance, setWalletBalance] = useState(0)
  const [cashbackPerDeliveredOrder, setCashbackPerDeliveredOrder] = useState(0)
  const [isLoadingWallet, setIsLoadingWallet] = useState(false)
  const [walletError, setWalletError] = useState('')
  const [useWallet, setUseWallet] = useState(false)
  const [razorpayEnabled, setRazorpayEnabled] = useState(false)
  const [token, setToken] = useState(() => localStorage.getItem('user_token'))

  useEffect(() => {
    const refreshToken = () => setToken(localStorage.getItem('user_token'))
    window.addEventListener(AUTH_STATE_EVENT_NAME, refreshToken)
    window.addEventListener('storage', refreshToken)
    return () => {
      window.removeEventListener(AUTH_STATE_EVENT_NAME, refreshToken)
      window.removeEventListener('storage', refreshToken)
    }
  }, [])

  const [dispatchProfile, setDispatchProfile] = useState(null)
  const [draft, setDraft] = useState({})
  const [newShipping, setNewShipping] = useState({})
  const [contactDraft, setContactDraft] = useState({})
  const [editing, setEditing] = useState(false)
  const [differentShipping, setDifferentShipping] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [savingAddress, setSavingAddress] = useState(false)
  const [addressMessage, setAddressMessage] = useState('')
  const [selectedAddress, setSelectedAddress] = useState(null)
  const [differentBilling, setDifferentBilling] = useState(false)
  const [billing, setBilling] = useState({})
  const updateBilling = (key, value) => setBilling(old => ({ ...old, [key]: value }))

  useEffect(() => {
    setDraft({})
    setContactDraft({})
    setNewShipping({})
    setDifferentShipping(false)
    setDifferentBilling(false)
    setBilling({})
    setEditing(false)
    setDispatchProfile(null)
    setContactOpen(false)
    setSelectedAddress(null)
    setAddressMessage('')
    if (!token) return
    let active = true
    apiFetch('/api/auth/me', { headers: { Authorization: 'Bearer ' + token } })
      .then(async response => {
        if (!response.ok) throw new Error()
        const { user } = await response.json()
        if (!user) throw new Error()
        if (active) setDispatchProfile({ token, user })
      })
      .catch(() => {
        if (active) setDispatchProfile({ token, user: null })
      })
    return () => { active = false }
  }, [token])

  const profile = dispatchProfile?.token === token ? dispatchProfile.user : null
  const addresses = Array.isArray(profile?.addresses) ? profile.addresses.filter(Boolean) : []
  // Older profiles may have multiple defaults after adding a new address.
  const usable = addresses.filter(a => String(a.street || a.address || '').trim())
  const complete = usable.filter(a => /^\d{6}$/.test(String(a.zipCode || a.pincode || '').trim()) &&
    (a.state || lookupPin(a.zipCode || a.pincode)))
  const choices = complete.length ? complete : usable
  const saved = usable[selectedAddress] || choices.filter(a => a.isDefault).at(-1) || choices[0] || addresses[0] || {}
  const clean = value => String(value ?? '').trim()
  const savedPin = clean(saved.zipCode || saved.pincode)
  const savedPlace = lookupPin(savedPin)
  const city = clean(saved.city) || savedPlace?.city || ''
  const area = clean(saved.area) || city
  const street = clean(saved.street || saved.address)
  const { name, email, phone, alternatePhone, address, nearestLandmark,
    shippingArea, shippingCity, shippingState, shippingPincode } = {
    name: clean(profile?.name),
    phone: clean(saved.phone) || clean(profile?.phone),
    alternatePhone: clean(saved.alternatePhone || profile?.alternatePhone),
    address: street,
    shippingCity: city,
    nearestLandmark: clean(saved.nearestLandmark || saved.landmark),
    shippingArea: area,
    shippingState: clean(saved.state) || savedPlace?.state || '',
    shippingPincode: savedPin,
    ...(differentShipping ? { address: '', nearestLandmark: '', shippingCity: '', shippingArea: '', shippingState: '', shippingPincode: '', ...newShipping } : draft),
    ...contactDraft,
    email: clean(profile?.email) || contactDraft.email || '',
  }
  const changeDispatch = (key, value) => {
    setAddressMessage('')
    const contactField = ['name', 'phone', 'alternatePhone', 'email'].includes(key)
    if (!contactField) setEditing(true)
    const update = contactField ? setContactDraft : differentShipping ? setNewShipping : setDraft
    update(previous => ({ ...previous, [key]: value }))
  }
  const loadingProfile = token && dispatchProfile?.token !== token
  const contactValid = Boolean(profile && name.trim() && email && validPhone(phone) && (!alternatePhone || validPhone(alternatePhone)))
  const showSummary = profile && !editing && address && shippingCity && shippingArea && shippingState && /^[0-9]{6}$/.test(shippingPincode)

  const saveDeliveryAddress = async () => {
    if (!contactValid || !address.trim() || !shippingCity.trim() || !shippingState.trim() || !shippingArea.trim() ||
      !/^\d{6}$/.test(shippingPincode) || !/^\d{10,15}$/.test(phone.replace(/\D/g, ''))) {
      setAddressMessage('Complete your delivery address, PIN and mobile number first.')
      return
    }
    setSavingAddress(true)
    try {
      const entry = { street: address.trim(), city: shippingCity.trim(), state: shippingState.trim(),
        zipCode: shippingPincode, area: shippingArea.trim(), nearestLandmark, phone, alternatePhone, isDefault: true }
      const response = await apiFetch('/api/auth/profile', {
        method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ addresses: [...addresses, entry] })
      })
      const data = await response.json()
      if (!response.ok || !data.user) throw new Error()
      setDispatchProfile({ token, user: data.user })
      setDraft({})
      setEditing(false)
      setAddressMessage('Delivery address saved to your profile.')
    } catch {
      setAddressMessage('Address could not be saved. You can still use it for this order.')
    } finally {
      setSavingAddress(false)
    }
  }

  // Coupon state
  const [couponError, setCouponError] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false)
  
  // Status states
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [placedOrder, setPlacedOrder] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  // Calculate prices
  const subtotal = cartItems.reduce((sum, item) => sum + Math.round(item.lineTotal * 100), 0) / 100
  const productCashback = cartItems.reduce((summary, item) => {
    return {
      hasProductCashback: summary.hasProductCashback || item.hasProductCashback,
      reward: summary.reward + item.instantCashback,
    }
  }, { hasProductCashback: false, reward: 0 })
  const expectedCashback = productCashback.hasProductCashback
    ? 0
    : cashbackPerDeliveredOrder
  const canCheckout = subtotal >= MIN_ORDER && cartItems.length > 0 && cartItems.length <= 100 && stockStatus === 'ready'
  const couponEligible = !appliedCoupon || subtotal >= appliedCoupon.minPurchase
  const couponDiscount = appliedCoupon && couponEligible
    ? Math.min(subtotal, appliedCoupon.discountType === 'percentage'
      ? Math.round(subtotal * appliedCoupon.discountAmount / 100)
      : appliedCoupon.discountAmount)
    : 0
  const discountedSubtotal = Math.max(0, subtotal - couponDiscount)
  const gstRate = storeGstRate(content?.settings?.gstRate)
  const billItems = inclusiveOrderItems(cartItems, couponDiscount, gstRate, content?.settings)
  const includedTaxes = orderTaxRows(billItems, gstRate, shippingState, content?.settings)
  const grandTotal = cartItems.length ? orderTotalWithFee(discountedSubtotal) : 0
  const walletAppliedPreview = useWallet ? Math.min(walletBalance, grandTotal) : 0
  const payablePreview = Math.max(0, grandTotal - walletAppliedPreview)

  useEffect(() => {
    let active = true
    apiFetch('/api/payments/config')
      .then(async (response) => {
        const payload = await response.json()
        if (active) setRazorpayEnabled(Boolean(response.ok && payload.success && payload.enabled))
      })
      .catch((error) => {
        console.error('Unable to load payment options:', error)
        if (active) setRazorpayEnabled(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    setWalletBalance(0)
    setCashbackPerDeliveredOrder(0)
    setWalletError('')
    setIsLoadingWallet(false)
    if (!token) {
      setUseWallet(false)
      return
    }
    let active = true
    setIsLoadingWallet(true)

    apiFetch('/api/wallet', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const payload = await response.json()
        if (!response.ok || !payload.success) {
          throw new Error(payload.message || 'Wallet balance could not be loaded.')
        }
        if (active) {
          setWalletBalance(Number(payload.wallet.balance) || 0)
          setCashbackPerDeliveredOrder(Number(payload.wallet.cashbackPerDeliveredOrder) || 0)
        }
      })
      .catch((error) => {
        if (active) {
          setUseWallet(false)
          setWalletError(error.message || 'Wallet balance could not be loaded.')
        }
      })
      .finally(() => {
        if (active) setIsLoadingWallet(false)
      })

    return () => {
      active = false
    }
  }, [token])

  const handleApplyCoupon = async (e) => {
    e.preventDefault()
    const code = couponCode.trim().toUpperCase()
    if (!code || isApplyingCoupon || appliedCoupon) return
    setCouponError('')
    setIsApplyingCoupon(true)
    try {
      const response = await apiFetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, cartTotal: subtotal }),
      })
      const payload = await response.json()
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || `Coupon validation failed (${response.status})`)
      }
      if (!payload.valid || !payload.coupon) {
        setCouponError(payload.message || 'This coupon is invalid or does not meet its conditions.')
        return
      }

      const coupon = payload.coupon
      const label = coupon.discountType === 'percentage'
        ? `${coupon.discountAmount}% discount`
        : `₹${Number(coupon.discountAmount).toLocaleString('en-IN')} discount`
      setAppliedCoupon({
        code: coupon.code,
        discountType: coupon.discountType,
        discountAmount: Number(coupon.discountAmount),
        minPurchase: Number(coupon.minPurchase) || 0,
        label,
      })
    } catch (error) {
      setCouponError(error.message || 'Unable to validate this coupon right now.')
    } finally {
      setIsApplyingCoupon(false)
    }
  }

  const handleCheckout = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    if (!token) {
      setErrorMsg('Please sign in to your customer account before placing an order.')
      navigate('/account')
      return
    }

    if (!canCheckout || isLoadingWallet || loadingProfile || savingAddress || isSubmitting) return
    const alternateDigits = alternatePhone.replace(/\D/g, '')
    if (!name.trim() || !email.trim() || !validPhone(phone) || !address.trim() || !shippingCity.trim() || !shippingArea.trim() || !shippingState.trim() || !/^\d{6}$/.test(shippingPincode) || (alternatePhone && (alternateDigits.length < 10 || alternateDigits.length > 15))) {
      setErrorMsg('Please fill in all mandatory checkout fields.')
      return
    }

    if (unavailableItems.length && !window.confirm('Place this order with available products only? Excluded items will stay in your cart.')) return
    setIsSubmitting(true)

    try {
      const orderData = {
        billingAddress: differentBilling ? readBilling(billing) : null,
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        alternatePhone,
        shippingAddress: shippingCity && !address.toLowerCase().includes(shippingCity.trim().toLowerCase())
          ? address.trim() + ', ' + shippingCity.trim() : address,
        nearestLandmark,
        shippingArea,
        shippingState,
        shippingPincode,
        paymentMethod,
        companyName: includeGstInvoice ? companyName : '',
        gstNumber: includeGstInvoice ? gstNumber : '',
        couponApplied: appliedCoupon && couponEligible ? appliedCoupon.code : null,
        whatsappOptIn: whatsappOrderUpdates,
        useWallet,
        items: cartItems.map(item => ({
          productSlug: item.slug,
          name: item.name,
          sku: item.sku || 'N/A',
          qty: item.qty,
          price: item.price
        })),
        totalAmount: grandTotal
      }

      if (paymentMethod === 'Razorpay') {
        if (useWallet) {
          setErrorMsg('Turn off wallet redemption to use Razorpay. Wallet payments remain available with COD and UPI.')
          return
        }

        const checkoutResponse = await apiFetch('/api/payments/checkout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(orderData),
        })
        const checkoutData = await checkoutResponse.json()
        if (!checkoutResponse.ok || !checkoutData.success || !checkoutData.payment) {
          if (checkoutResponse.status === 409) refreshStock()
          setErrorMsg(checkoutData.message || 'Razorpay checkout could not be started.')
          return
        }

        await loadRazorpayCheckout()
        await new Promise((resolve) => {
          let settled = false
          const settle = () => {
            if (settled) return
            settled = true
            resolve()
          }
          const reportFailure = async (failure) => {
            const paymentFailure = failure?.error || failure
            try {
              await apiFetch('/api/payments/failure', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  transactionId: checkoutData.payment.transactionId,
                  payment: {
                    id: paymentFailure?.metadata?.payment_id || null,
                    error_code: paymentFailure?.code || null,
                    error_description: paymentFailure?.description || null,
                    error_reason: paymentFailure?.reason || null,
                  },
                }),
              })
            } catch (error) {
              console.error('Unable to record payment failure:', error)
            }
            setErrorMsg(paymentFailure?.description || 'Payment was not completed. You can try again.')
            settle()
          }

          const checkout = new window.Razorpay({
            key: checkoutData.payment.keyId,
            amount: checkoutData.payment.amount,
            currency: checkoutData.payment.currency,
            name: 'IT SAATHI',
            description: 'Order payment',
            order_id: checkoutData.payment.orderId,
            prefill: {
              name: checkoutData.payment.name,
              email: checkoutData.payment.email,
              contact: checkoutData.payment.phone,
            },
            handler: async (paymentResponse) => {
              try {
                const verifyResponse = await apiFetch('/api/payments/verify', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify(paymentResponse),
                })
                const verification = await verifyResponse.json()
                if (!verifyResponse.ok || !verification.success || !verification.order) {
                  setErrorMsg(verification.message || 'Payment status is being verified. Please check your orders before trying again.')
                  return
                }
                setPlacedOrder(verification.order)
                removePurchased(cartItems)
                try {
                  confetti({ particleCount: 80, spread: 90, origin: { y: 0.6 } })
                } catch {}
              } catch (error) {
                console.error('Razorpay verification request failed:', error)
                setErrorMsg('Payment was submitted but could not yet be verified. Do not retry; please check your orders shortly.')
              } finally {
                settle()
              }
            },
            modal: {
              ondismiss: async () => {
                try {
                  await apiFetch('/api/payments/cancel', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ transactionId: checkoutData.payment.transactionId }),
                  })
                } catch (error) {
                  console.error('Unable to record checkout dismissal:', error)
                }
                setErrorMsg('Payment window closed. No order has been placed.')
                settle()
              },
            },
          })
          checkout.on('payment.failed', reportFailure)
          checkout.open()
        })
        return
      }

      const res = await apiFetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(orderData)
      })

      const data = await res.json()

      if (res.ok && data.success && data.order) {
        setPlacedOrder(data.order)
        removePurchased(cartItems)
        try {
          confetti({
            particleCount: 80,
            spread: 90,
            origin: { y: 0.6 }
          })
        } catch {}
      } else {
        if (res.status === 409) refreshStock()
        setErrorMsg(data.message || `The order could not be saved (HTTP ${res.status}). Your cart is still available; please try again.`)
      }
    } catch (err) {
      console.error('Order submission failed:', err)
      setErrorMsg(err.statusCode === 400 ? err.message : 'We could not reach the order service. Your cart is still available; please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Render Placed Order Success Screen
  if (placedOrder) {
    const payableAmount = Number(placedOrder.payableAmount ?? placedOrder.totalAmount)
    const walletUsed = Number(placedOrder.walletUsed) || 0
    const walletNote = walletUsed > 0 ? ' after wallet redemption' : ''
    const whatsappMsg = `Hello IT SAATHI, I have placed an order with Order ID ${placedOrder.orderId} for ₹${payableAmount.toLocaleString('en-IN')}${walletNote}. Please confirm dispatch details.`
    const whatsappUrl = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(whatsappMsg)}`

    return (
      <div className="section-gap min-h-[70vh] flex items-center justify-center">
        <div className="container-main max-w-2xl text-center">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-6 animate-bounce">
            <CheckCircle2 size={48} />
          </div>

          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Order Placed Successfully!</h1>
          <p className="mt-2 text-slate-500 font-medium">Thank you for ordering with IT SAATHI.</p>

          {/* Order Details Card */}
          <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white text-left shadow-xl">
            <div className="bg-red-50 border-b border-red-100 p-6 text-slate-900 flex justify-between items-center flex-wrap gap-4">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Order Reference</span>
                <h3 className="text-xl font-black tracking-tight text-red-700">{placedOrder.orderId}</h3>
                {placedOrder.gstRate != null && placedOrder.items?.every(item => item.gstAmount != null) && (
                  <p className="mt-2 text-sm font-semibold">GST ({storeGstRate(placedOrder.gstRate)}%) ₹{billLines(placedOrder).reduce((sum, item) => sum + Number(item.gstAmount), 0).toFixed(2)}</p>
                )}
                {placedOrder.processingFee > 0 && <p className="text-sm">Processing fee: ₹{placedOrder.processingFee}</p>}
                <BillButton order={placedOrder} settings={content?.settings} />
              </div>
              <div className="text-right">
                {walletUsed > 0 && (
                  <div className="mb-2 text-[11px] font-semibold text-slate-500">
                    <p>Order total before wallet: ₹{Number(placedOrder.totalAmount).toLocaleString('en-IN')}</p>
                    <p className="text-emerald-700">Wallet applied: -₹{walletUsed.toLocaleString('en-IN')}</p>
                  </div>
                )}
                <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">
                  {walletUsed > 0 ? 'Grand Total · Final Payable' : 'Grand Total'}
                </span>
                <p className="text-2xl font-black text-slate-900 font-mono">₹{payableAmount.toLocaleString('en-IN')}</p>
              </div>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              {/* Timeline Status */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Order Progress</h4>
                <div className="relative flex items-center justify-between">
                  <div className="absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 bg-slate-200 z-0"></div>
                  
                  {/* Status Steps */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white font-bold text-xs ring-4 ring-white">1</div>
                    <span className="mt-2 text-[10px] font-bold text-slate-700">Placed</span>
                  </div>
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-400 font-bold text-xs ring-4 ring-white">2</div>
                    <span className="mt-2 text-[10px] font-medium text-slate-400">Processing</span>
                  </div>
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-400 font-bold text-xs ring-4 ring-white">3</div>
                    <span className="mt-2 text-[10px] font-medium text-slate-400">Shipped</span>
                  </div>
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-400 font-bold text-xs ring-4 ring-white">4</div>
                    <span className="mt-2 text-[10px] font-medium text-slate-400">Delivered</span>
                  </div>
                </div>
              </div>

              {/* Customer Info Grid */}
              <div className="grid gap-6 border-t border-slate-100 pt-6 sm:grid-cols-2 text-sm">
                <div>
                  <h4 className="font-bold text-slate-800">Delivery Information</h4>
                  <p className="mt-2 text-slate-600 font-medium">{placedOrder.customerName}</p>
                  <p className="text-slate-500">{placedOrder.customerPhone}</p>
                  {placedOrder.alternatePhone && <p className="text-slate-500">Alternate: {placedOrder.alternatePhone}</p>}
                  <p className="text-slate-500">{placedOrder.customerEmail}</p>
                  <p className="mt-2 text-slate-500 italic">{placedOrder.shippingAddress}</p>
                  {placedOrder.nearestLandmark && <p className="text-slate-500">Landmark: {placedOrder.nearestLandmark}</p>}
                  <p className="text-slate-500">{[placedOrder.shippingArea, placedOrder.shippingState, placedOrder.shippingPincode].filter(Boolean).join(', ')}</p>
                  {placedOrder.billingAddress && <p>Bill to · {billingText(placedOrder.billingAddress)}</p>}
                </div>
                <div>
                  <h4 className="font-bold text-slate-800">Billing & Payment</h4>
                  <p className="mt-2 text-slate-600 font-medium">
                    Payment Type: {placedOrder.paymentMethod === 'Wallet'
                      ? 'Paid with Wallet'
                      : placedOrder.paymentMethod === 'COD'
                        ? 'Cash on Delivery (COD)'
                        : placedOrder.paymentMethod === 'Razorpay'
                          ? 'Razorpay'
                          : 'UPI Scan & Pay'}
                  </p>
                  {placedOrder.paymentMethod === 'Razorpay' && (
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      Payment status: {placedOrder.paymentStatus || 'Authorized'}
                    </p>
                  )}
                  {Number(placedOrder.cashbackReward) > 0 && (
                    <p className="mt-2 text-emerald-700 font-semibold">
                      Earn {Number(placedOrder.cashbackReward).toLocaleString('en-IN')} cashback after delivery.
                    </p>
                  )}
                  {walletUsed > 0 && (
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      Wallet applied: ₹{walletUsed.toLocaleString('en-IN')} · Amount due: ₹{payableAmount.toLocaleString('en-IN')}
                    </p>
                  )}
                  {placedOrder.paymentMethod === 'UPI' && (
                    <div className="mt-3">
                      <img
                        src="/upi-payment-qr.jpeg"
                        alt="IT SAATHI UPI payment QR code"
                        className="w-full max-w-48 rounded-2xl border border-slate-200"
                      />
                      <p className="mt-2 text-xs text-slate-500">
                        Scan this QR code and pay ₹{payableAmount.toLocaleString('en-IN')} after wallet redemption.
                      </p>
                      <div className="mt-3 space-y-1 text-xs text-slate-600">
                        <p><span className="font-semibold text-slate-800">Account number:</span> 6153943928</p>
                        <p><span className="font-semibold text-slate-800">Account name:</span> IT SAATHI GLOBAL IMPORTS (OPC) PVT. LTD.</p>
                        <p><span className="font-semibold text-slate-800">Branch IFSC:</span> KKBK0005006</p>
                        <p><span className="font-semibold text-slate-800">UPI ID:</span> itsaathi.ltd@kotak</p>
                      </div>
                    </div>
                  )}
                  <p className="text-slate-500 mt-2">Our customer support executive will call you to confirm final dispatch.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center items-center flex-wrap">
            <a 
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-700 shadow-md"
            >
              <MessageSquare size={18} />
              Confirm via WhatsApp
            </a>

            <Link 
              to="/account" 
              className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-red-600 shadow-md"
            >
              <CheckCircle2 size={18} />
              View Order in Account
            </Link>
            
            <Link 
              to="/shop" 
              className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition hover:border-red-600 hover:text-red-600 shadow-sm"
            >
              <ArrowLeft size={18} />
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Render empty cart state
  if (!cartItems.length && !unavailableItems.length) {
    return (
      <section className="section-gap">
        <div className="container-main max-w-lg text-center py-16">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-red-50 text-red-600 mb-6">
            <ShoppingCart size={36} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Your Cart is Empty</h2>
          <p className="mt-3 text-slate-500 font-medium leading-relaxed">
            You haven't added any CCTV cameras, SMPS units, cables, or accessories yet. Explore our high-grade inventory!
          </p>
          <div className="mt-8">
            <Link 
              to="/shop" 
              className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-red-600 shadow-md"
            >
              <ArrowLeft size={16} />
              Browse Hardware Catalog
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="section-gap">
      <div className="container-main">
        {/* Page title */}
        <div className="mb-8">
          <Link to="/shop" className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-red-600 transition">
            <ArrowLeft size={15} />
            Back to Hardware Shop
          </Link>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">Shopping Cart & Order Dispatch</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">Review your hardware items, apply wholesale discount coupons, and enter delivery information.</p>
        </div>

        <OrderNotice subtotal={subtotal} />
        {stockStatus !== 'ready' && (
          <div role="status" className="mb-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
            {stockStatus === 'loading' ? 'Checking current stock...' : 'Stock could not be checked. Your cart is saved.'}
            {stockStatus === 'error' && <button className="ml-3 font-bold underline" onClick={refreshStock}>Retry</button>}
          </div>
        )}
        {unavailableItems.length > 0 && stockStatus === 'ready' && (
          <section className="mb-6 rounded-3xl border border-amber-200 bg-amber-50 p-4 sm:p-6">
            <h2 className="font-black text-amber-950">Not included in this order ({unavailableItems.length})</h2>
            <p className="mt-1 text-sm text-amber-900">These products stay in your cart. Only available items count toward the total.</p>
            <ul className="mt-3 divide-y divide-amber-200">
              {unavailableItems.map(item => (
                <li key={item.slug} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0 flex-[1_1_220px]">
                    <p className="font-bold break-words">{item.name}</p>
                    <p className="text-xs text-slate-600">{item.sku} &middot; Requested: {item.qty}</p>
                    <p className="mt-1 font-bold text-red-700">{item.reason}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {!item.unlisted && Number(item.stock) > 0 && Number(item.qty) > Number(item.stock) && (
                      <button className="rounded-xl bg-slate-900 px-4 py-3 font-bold text-white"
                        onClick={() => updateQty(item.slug, Number(item.stock))}>Use {item.stock} available</button>
                    )}
                    <button onClick={() => removeFromCart(item.slug)} aria-label={`Remove ${item.name}`}
                      className="rounded-xl border border-amber-300 bg-white px-3 py-3 font-bold">Remove</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        {!cartItems.length && stockStatus === 'ready' && (
          <div className="rounded-2xl bg-white p-6 text-center">
            <h2 className="mb-4 font-bold">No products are ready for checkout.</h2>
            <Link to="/shop" className="btn-primary">Continue shopping</Link>
          </div>
        )}
        {cartItems.length > 100 && <p role="alert" className="mb-4 text-red-700">Checkout supports up to 100 different products per order. Please split your order.</p>}
        {/* Cart Columns */}
        <div className={cartItems.length ? "grid grid-cols-1 gap-10 lg:grid-cols-3" : "hidden"}>
          {/* Left Column: Cart items */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="font-black text-slate-900">Available products ({cartItems.length})</h2>
            {billItems.map((item) => {
              return (
                <div 
                  key={item.slug} 
                  className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow duration-300"
                >
                  {/* Product Details Section */}
                  <div className="flex min-w-0 gap-4 items-center [overflow-wrap:anywhere]">
                    <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 p-2 flex items-center justify-center">
                      <CartProductImage item={item} />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{item.category}</span>
                      <h3 className="font-black text-slate-900 leading-tight hover:text-red-600">
                        <Link to={`/product/${item.slug}`}>{item.name}</Link>
                      </h3>
                      {item.sku && <p className="text-xs text-slate-500 mt-0.5">SKU: {item.sku}</p>}
                      <p className="text-sm font-bold text-red-600 mt-1">₹{formatPriceAmount(Number(item.price))}</p>
                      {item.hasProductCashback && item.instantCashback > 0 && (
                        <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                          ₹{formatPriceAmount(item.grossAmount)} − ₹{formatPriceAmount(item.instantCashback)} instant cashback
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quantity and Actions */}
                  <div className="flex flex-wrap items-center justify-between w-full sm:w-auto gap-2 border-t border-slate-100 pt-4 sm:border-0 sm:pt-0">
                    <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-full p-1">
                      <button 
                        onClick={() => updateQty(item.slug, item.qty - 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-white hover:text-red-600 transition"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={item.qty}
                        onChange={(e) => {
                          const value = e.target.value
                          if (/^[1-9]\d*$/.test(value)) updateQty(item.slug, Number(value))
                        }}
                        className="w-16 bg-transparent text-center text-sm font-bold text-slate-800 outline-none"
                        aria-label={`Quantity for ${item.name}`}
                      />
                      <button 
                        onClick={() => updateQty(item.slug, item.qty + 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-white hover:text-red-600 transition"
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className="text-right min-w-[100px]">
                      <p className="text-sm font-bold text-slate-900">₹{formatPriceAmount(item.lineTotal)}</p>
                      <p className="mt-1 text-xs font-semibold text-slate-600">Included GST ({gstRate}%) ₹{item.gstAmount.toFixed(2)}</p>
                      <p className="text-xs font-bold text-slate-900">Incl. GST ₹{formatPriceAmount(item.totalWithTax)}</p>
                      <button 
                        onClick={() => removeFromCart(item.slug)}
                        className="mt-1 text-xs inline-flex items-center gap-1 text-slate-400 hover:text-red-600 transition font-medium"
                      >
                        <Trash2 size={13} />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}

            {/* Coupon Code Box */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-xs font-black text-slate-800">
                <Tag size={15} className="text-red-600" />
                <span>Have a Discount or Wholesale Voucher?</span>
              </div>
              {!appliedCoupon && (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    disabled={isApplyingCoupon}
                    aria-label="Coupon code"
                    aria-invalid={!!couponError}
                    aria-describedby={couponError ? 'coupon-error' : undefined}
                    onChange={(e) => {
                      setCouponCode(e.target.value)
                      setCouponError('')
                    }}
                    placeholder="Coupon code"
                    className="min-w-0 flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-800 outline-none focus:border-red-600 focus:bg-white"
                  />
                  <button type="submit" disabled={isApplyingCoupon || !couponCode.trim()} className="btn-secondary whitespace-nowrap shrink-0 py-2 px-3 text-xs font-bold rounded-2xl disabled:opacity-60">
                    {isApplyingCoupon ? 'Checking...' : 'Apply Code'}
                  </button>
                </form>
              )}
              {couponError && (
                <p role="alert" id="coupon-error" className="break-words text-xs font-semibold text-red-700">{couponError}</p>
              )}
              {appliedCoupon && (
                <div role="status" className="flex items-center justify-between gap-2 [overflow-wrap:anywhere] p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">
                  <span>
                    {couponEligible
                      ? `✓ ${appliedCoupon.label} (${appliedCoupon.code})`
                      : `Add ₹${(appliedCoupon.minPurchase - subtotal).toLocaleString('en-IN')} to use ${appliedCoupon.code}`}
                  </span>
                  <button type="button" onClick={() => { setAppliedCoupon(null); setCouponCode('') }} className="text-emerald-900 hover:underline">
                    Remove
                  </button>
                </div>
              )}
            </div>
            <CartSuggestions />
          </div>

          {/* Right Column: Checkout Form & Total */}
          <div className="space-y-6">
            {/* Price breakdown */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-black text-slate-900 mb-4 tracking-tight">Order Summary</h3>
              <BillButton items={billItems} wallet={walletAppliedPreview} total={grandTotal} rate={gstRate} shippingState={shippingState} settings={content?.settings} />
              <div className="space-y-3 text-sm">
                {productCashback.reward > 0 && <>
                  <div className="flex justify-between">Before cashback <span>₹{formatPriceAmount(subtotal + productCashback.reward)}</span></div>
                  <div className="flex justify-between text-emerald-700">Instant cashback <span>−₹{formatPriceAmount(productCashback.reward)}</span></div>
                </>}
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal ({cartItems.reduce((acc, i) => acc + i.qty, 0)} items)</span>
                  <span className="font-semibold text-slate-800">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                {appliedCoupon && couponEligible && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Coupon Discount</span>
                    <span>- ₹{couponDiscount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>Delivery / Dispatch</span>
                  <span className="font-bold text-emerald-600">FREE</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-800"><span>Processing fee</span><span>₹{PROCESSING_FEE}</span></div>
                {includedTaxes.map(row => (
                  <div key={row.label} className="flex justify-between text-slate-500">
                    <span>{row.label} included</span>
                    <span className="font-semibold text-slate-800">₹{row.amount.toFixed(2)}</span>
                  </div>
                ))}
                {gstRate > 0 && includedTaxes[0].label.startsWith('GST') && (
                  <p className="text-xs text-slate-500">Enter your delivery state for the GST breakdown.</p>
                )}
                
                {walletAppliedPreview > 0 && (
                  <>
                    <div className="border-t border-slate-100 pt-3 flex justify-between text-sm font-semibold text-slate-500">
                      <span>Order total before wallet</span>
                      <span>₹{grandTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-emerald-700">
                      <span>Wallet amount applied</span>
                      <span>-₹{walletAppliedPreview.toLocaleString('en-IN')}</span>
                    </div>
                  </>
                )}
                <div className="border-t border-slate-100 pt-3 flex justify-between text-base font-black">
                  <span className="text-slate-900">Grand Total{walletAppliedPreview > 0 ? ' (after wallet)' : ''}</span>
                  <span className="text-red-700">₹{payablePreview.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <Wallet size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-black text-slate-900">Rewards wallet</p>
                    {!token ? (
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        <Link to="/account" className="font-bold text-emerald-700 underline">Sign in</Link> to use wallet balance at checkout.
                      </p>
                    ) : isLoadingWallet ? (
                      <p className="mt-1 text-xs text-slate-500">Checking available balance…</p>
                    ) : walletError ? (
                      <p role="alert" className="mt-1 text-xs font-semibold text-red-600">{walletError}</p>
                    ) : (
                      <>
                        <p className="mt-1 text-xs text-slate-500">
                          Available balance: <span className="font-black text-emerald-700">₹{walletBalance.toLocaleString('en-IN')}</span>
                        </p>
                        {walletBalance > 0 && (
                          <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-xs font-bold text-slate-700">
                            <input
                              type="checkbox"
                              checked={useWallet}
                              onChange={(event) => setUseWallet(event.target.checked)}
                              className="mt-0.5 h-4 w-4 accent-emerald-600"
                            />
                            <span>
                              Use wallet balance
                              <span className="mt-0.5 block font-medium text-slate-500">
                                {useWallet
                                  ? `Available ₹${walletBalance.toLocaleString('en-IN')} · Applied ₹${walletAppliedPreview.toLocaleString('en-IN')} · Final payable ₹${payablePreview.toLocaleString('en-IN')}`
                                  : `Apply up to ₹${Math.min(walletBalance, grandTotal).toLocaleString('en-IN')}`}
                              </span>
                            </span>
                          </label>
                        )}
                        {walletBalance > 0 && (
                          <p className="mt-2 text-[10px] text-slate-400">
                            Enter the same email address used by your signed-in account.
                          </p>
                        )}
                        {expectedCashback > 0 && (
                          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                            <Gift size={13} />
                            Earn ₹{expectedCashback.toLocaleString('en-IN')} cashback after delivery.
                          </p>
                        )}
                        <Link to="/wallet" className="mt-2 inline-flex text-[11px] font-bold text-emerald-700 hover:underline">
                          View wallet activity
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Checkout Form */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
              <h3 className="text-lg font-black text-slate-900 mb-4 tracking-tight">Dispatch Information</h3>

              {unavailableItems.length > 0 && <p className="mb-3 text-sm font-semibold text-amber-800">{unavailableItems.length} unavailable product(s) excluded from checkout.</p>}
              {!token && (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900">
                  Sign in is required to place an order. Your cart will be kept.
                  {' '}
                  <Link to="/account" className="font-black underline">Sign in or create an account</Link>
                </div>
              )}

              {errorMsg && (
                <div className="mb-4 rounded-xl bg-red-50 p-3.5 text-xs font-semibold text-red-600">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleCheckout} className="space-y-4 text-sm">
                {token && (loadingProfile ? <p role="status">Loading your delivery details…</p> :
                <fieldset disabled={savingAddress || isSubmitting} className="min-w-0 space-y-5">
                  {!profile && <p role="status" className="text-xs text-amber-800">Profile unavailable. Enter your registered email and delivery details below.</p>}
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="flex items-center gap-2 font-bold"><User size={17} className="text-red-600" /> Contact details</h4>
                      {contactValid && <button type="button" className="px-1 py-2 text-xs font-bold text-red-700" onClick={() => setContactOpen(!contactOpen)}>
                        {contactOpen ? 'Done' : 'Edit contact'}
                      </button>}
                    </div>
                    {contactValid && !contactOpen ?
                      <div className="space-y-1.5 rounded-2xl bg-slate-50 p-4 text-xs text-slate-600">
                        <strong className="block break-words text-sm text-slate-900">{name}</strong>
                        <p className="flex items-center gap-2 break-all"><Mail size={14} className="shrink-0" />{email}</p>
                        <p className="flex items-center gap-2"><Phone size={14} className="shrink-0" />{[phone, alternatePhone].filter(Boolean).join(' / ')}</p>
                      </div> :
                      <div className="space-y-3">
                        {[
                          ['name', 'Full name', 'text', 'name'],
                          ['email', profile?.email ? 'Registered email' : 'Email address', 'email', 'email'],
                          ['phone', 'Phone number', 'tel', 'tel'],
                          ['alternatePhone', 'Alternative number (optional)', 'tel', 'off']
                        ].map(([key, label, type, autofill]) => (
                          <label key={key} className="block text-xs font-semibold text-slate-700">{label}
                            <input className={dispatchInput} type={type} autoComplete={autofill}
                              readOnly={key === 'email' && Boolean(profile?.email)} required={key !== 'alternatePhone'}
                              value={{ name, email, phone, alternatePhone }[key]}
                              maxLength={type === 'tel' ? 18 : 150}
                              onChange={e => {
                                setContactOpen(true)
                                changeDispatch(key, type === 'tel' ? e.target.value.replace(/[^\d+\s()-]/g, '') : e.target.value)
                              }} />
                          </label>
                        ))}
                        {(!validPhone(phone) && phone || alternatePhone && !validPhone(alternatePhone)) &&
                          <p className="text-xs text-red-700">Use 10 to 15 digits for each phone number.</p>}
                      </div>}
                  </section>

                  <section className="space-y-3 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="flex items-center gap-2 font-bold"><MapPin size={17} className="text-red-600" /> Shipping address</h4>
                      {showSummary && <button type="button" onClick={() => setEditing(true)} className="px-1 py-2 text-xs font-bold text-red-700">Edit address</button>}
                    </div>
                    {usable.length > 1 && !differentShipping && <label className="block text-xs font-semibold">Address book
                      <select className={dispatchInput} value={usable.indexOf(saved)}
                        onChange={e => { setSelectedAddress(Number(e.target.value)); setDraft({}); setEditing(false); setAddressMessage('') }}>
                        {usable.map((a, i) => <option key={i} value={i}>{[a.street || a.address, a.city, a.zipCode || a.pincode].filter(Boolean).join(', ')}</option>)}
                      </select>
                    </label>}
                    {showSummary ? <div className="rounded-2xl border border-slate-200 p-4 text-sm leading-5">
                      <p className="break-words font-semibold">{address}</p>
                      {nearestLandmark && <p className="break-words text-xs text-slate-600">{nearestLandmark}</p>}
                      <p className="break-words text-slate-600">{[shippingArea !== shippingCity && shippingArea, shippingCity, shippingState].filter(Boolean).join(', ')} · {shippingPincode}</p>
                      <DeliveryLocation compact pin={shippingPincode} city={shippingCity} state={shippingState} token={token} payment={paymentMethod} />
                    </div> : <>
                      <label className="block text-xs font-semibold text-slate-700">House / shop number and street *
                        <textarea className={dispatchInput} required rows={2} autoComplete="shipping street-address"
                          placeholder="House / shop number and street" value={address} maxLength={500}
                          onChange={e => changeDispatch('address', e.target.value)} />
                      </label>
                      <label className="block text-xs font-semibold text-slate-700">Area / locality *
                        <input className={dispatchInput} required maxLength={150} autoComplete="shipping address-level3" placeholder="Area / locality"
                          value={shippingArea} onChange={e => changeDispatch('shippingArea', e.target.value)} />
                      </label>
                      <label className="block text-xs font-semibold text-slate-700">Nearest landmark (optional)
                        <input className={dispatchInput} maxLength={180} placeholder="e.g. Near City Hospital"
                          value={nearestLandmark} onChange={e => changeDispatch('nearestLandmark', e.target.value)} />
                      </label>
                      <DeliveryLocation key={differentShipping ? 'new' : 'profile'} state={shippingState} city={shippingCity} pin={shippingPincode}
                        change={changeDispatch} token={token} payment={paymentMethod} />
                      {profile && !street && <button type="button" disabled={savingAddress} onClick={saveDeliveryAddress}
                        className="w-full rounded-xl bg-slate-900 p-3 text-xs font-bold text-white">
                        {savingAddress ? 'Saving…' : 'Save delivery address to profile'}
                      </button>}
                    </>}
                    {street && <div className="flex flex-wrap gap-2 text-xs font-bold text-red-700">
                      {(!showSummary || differentShipping) && <button type="button" className="py-2" onClick={() => {
                        setDifferentShipping(false); setEditing(false); setDraft({}); setAddressMessage('')
                      }}>Use saved address</button>}
                      {!differentShipping && <button type="button" className="py-2" onClick={() => {
                        setDifferentShipping(true); setEditing(true); setAddressMessage('')
                      }}>Use a different shipping address</button>}
                    </div>}
                    {differentShipping && <p className="text-xs text-slate-500">This address applies to this order only.</p>}
                    {addressMessage && <p role="status" className="text-xs font-medium">{addressMessage}</p>}
                  </section>
                <fieldset className="min-w-0 space-y-2 border-t border-slate-100">
                  <legend className="float-left mb-2 flex w-full items-center gap-2 pt-4 font-bold"><FileText size={17} className="text-red-600" /> Billing address</legend>
                  <div className="clear-both space-y-2">
                  <AddressChoice group="billing" active={!differentBilling} onSelect={() => setDifferentBilling(false)}>
                    Same as shipping address
                  </AddressChoice>
                  <AddressChoice group="billing" active={differentBilling} onSelect={() => { setBilling(old => ({ name, company: profile?.companyName || '', ...old })); setDifferentBilling(true) }}>
                    Use a different billing address
                  </AddressChoice>
                  </div>
                  {differentBilling ? <div className="space-y-3 pt-2">
                    {[
                      ['name', 'Full name', 120], ['company', 'Company (optional)', 150],
                      ['street', 'House, street and area', 300], ['pin', 'PIN code', 6],
                      ['city', 'City', 100], ['state', 'State', 100]
                    ].map(([key, label, limit]) => (
                      <label key={key} className="block text-xs font-bold text-slate-600">
                        {label}
                        <input required={key !== 'company'} maxLength={limit} value={billing[key] || ''}
                          className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-normal"
                          inputMode={key === 'pin' ? 'numeric' : 'text'}
                          pattern={key === 'pin' ? '[0-9]{6}' : undefined}
                          autoComplete={'billing ' + ({ name: 'name', company: 'organization', street: 'street-address', pin: 'postal-code', city: 'address-level2', state: 'address-level1' })[key]}
                          onChange={e => key === 'pin'
                            ? changePin(e.target.value, billing.pin || '', pin => updateBilling('pin', pin),
                              city => updateBilling('city', city), state => updateBilling('state', state))
                            : updateBilling(key, e.target.value)} />
                        {key === 'pin' && <PinHint pin={billing.pin || ''} />}
                      </label>
                    ))}
                  </div> : null}
                </fieldset>
                </fieldset>)}
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={whatsappOrderUpdates}
                    onChange={(e) => setWhatsappOrderUpdates(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Send me WhatsApp updates about this order. This is optional and can be stopped anytime.</span>
                </label>

                {/* B2B GST Invoice Optional Toggle */}
                <div className="pt-2">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={includeGstInvoice}
                      onChange={(e) => setIncludeGstInvoice(e.target.checked)}
                      className="rounded border-slate-300 text-red-600 focus:ring-red-500 h-4 w-4"
                    />
                    <span>Add Business GSTIN for Input Tax Credit</span>
                  </label>

                  {includeGstInvoice && (
                    <div className="mt-3 space-y-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 animate-slide-up">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Company / Firm Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Acme Tech Solutions"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-red-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">15-Digit GSTIN Number</label>
                        <input
                          type="text"
                          placeholder="e.g. 07AAAAA0000A1Z5"
                          value={gstNumber}
                          onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                          className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs font-bold uppercase text-slate-800 outline-none focus:border-red-600"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Method Selector */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Payment Method</label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {codEnabled && <button
                      type="button"
                      onClick={() => setPaymentMethod('COD')}
                      className={`flex items-center justify-between rounded-xl border p-3 font-semibold transition ${
                        paymentMethod === 'COD' 
                          ? 'border-red-600 bg-red-50/50 text-red-700' 
                          : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs">
                        <Truck size={16} />
                        <span>Cash on Delivery (COD)</span>
                      </div>
                      {paymentMethod === 'COD' && <Check size={14} className="text-red-600" />}
                    </button>}

                    {/* UPI option */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('UPI')}
                      className={`flex items-center justify-between rounded-xl border p-3 font-semibold transition ${
                        paymentMethod === 'UPI' 
                          ? 'border-red-600 bg-red-50/50 text-red-700' 
                          : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs">
                        <CreditCard size={16} />
                        <span>UPI Pay</span>
                      </div>
                      {paymentMethod === 'UPI' && <Check size={14} className="text-red-600" />}
                    </button>
                    <button
                      type="button"
                      disabled={!razorpayEnabled || useWallet}
                      onClick={() => setPaymentMethod('Razorpay')}
                      className={`flex items-center justify-between rounded-xl border p-3 font-semibold transition ${
                        paymentMethod === 'Razorpay'
                          ? 'border-red-600 bg-red-50/50 text-red-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <div className="flex items-center gap-2 text-xs">
                        <CreditCard size={16} />
                        <span>Razorpay</span>
                      </div>
                      {paymentMethod === 'Razorpay' && <Check size={14} className="text-red-600" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-tight">
                    {paymentMethod === 'COD'
                      ? 'Pay with cash upon physical delivery of IT equipment.' 
                      : paymentMethod === 'Razorpay'
                        ? 'Secure online payment with UPI, cards, and netbanking.'
                        : 'Scan this QR code with any UPI app to make your payment.'}
                  </p>
                  {!razorpayEnabled && (
                    <p className="mt-1 text-[10px] text-slate-400">Razorpay online payments are currently unavailable.</p>
                  )}
                  {useWallet && (
                    <p className="mt-1 text-[10px] text-amber-700">Turn off wallet redemption to enable Razorpay.</p>
                  )}
                  {paymentMethod === 'UPI' && (
                    <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                      <p className="mb-3 text-center text-xs font-bold text-slate-700">
                        Pay ₹{payablePreview.toLocaleString('en-IN')} after wallet balance is applied.
                      </p>
                      <img
                        src="/upi-payment-qr.jpeg"
                        alt="IT SAATHI UPI payment QR code"
                        className="mx-auto w-full max-w-56 rounded-xl border border-slate-200 bg-white"
                      />
                      <div className="mt-3 space-y-1 text-xs text-slate-600">
                        <p><span className="font-semibold text-slate-800">Account number:</span> 6153943928</p>
                        <p><span className="font-semibold text-slate-800">Account name:</span> IT SAATHI GLOBAL IMPORTS (OPC) PVT. LTD.</p>
                        <p><span className="font-semibold text-slate-800">Branch IFSC:</span> KKBK0005006</p>
                        <p><span className="font-semibold text-slate-800">UPI ID:</span> itsaathi.ltd@kotak</p>
                      </div>
                    </div>
                  )}
                </div>

                <OrderNotice subtotal={subtotal} />
                <button
                  type="submit"
                  disabled={isSubmitting || savingAddress || loadingProfile || !token || !canCheckout || isLoadingWallet}
                  className="w-full rounded-full bg-red-600 hover:bg-red-700 py-3.5 text-xs sm:text-sm font-black text-white transition focus:ring-4 focus:ring-red-100 disabled:opacity-50 mt-2 shadow-lg shadow-red-600/20 inline-flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Placing Order...
                    </>
                  ) : (
                    <>
                      <Zap size={16} /> {unavailableItems.length ? 'Order available products only' : 'Place Your Order'}
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function AddressChoice({ group, active, onSelect, children }) {
  return (
    <label className={'flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm font-medium ' +
      (active ? 'border-red-300 bg-red-50 text-red-800' : 'border-slate-200 text-slate-700')}>
      <input type="radio" name={group} checked={active} onChange={onSelect} className="h-4 w-4 shrink-0 accent-red-600" />
      {children}
    </label>
  )
}
