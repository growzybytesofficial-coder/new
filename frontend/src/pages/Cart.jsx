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
import { useToast } from '../context/ToastContext'
import { useProductImages } from '../context/ProductImageContext'
import { useStoreContent } from '../context/StoreContentContext'
import { apiFetch } from '../utils/api.js'
import { AUTH_STATE_EVENT_NAME } from '../data/liveProducts.js'
import confetti from 'canvas-confetti'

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
  const navigate = useNavigate()
  const { cartItems, updateQty, removeFromCart, clearCart } = useCart()
  const { productImages } = useProductImages()
  const { content } = useStoreContent()
  const { addToast } = useToast()

  // Form states
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [alternatePhone, setAlternatePhone] = useState('')
  const [address, setAddress] = useState('')
  const [nearestLandmark, setNearestLandmark] = useState('')
  const [shippingArea, setShippingArea] = useState('')
  const [shippingState, setShippingState] = useState('')
  const [shippingPincode, setShippingPincode] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('COD')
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

  // Coupon state
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false)
  
  // Status states
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [placedOrder, setPlacedOrder] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  // Calculate prices
  const subtotal = cartItems.reduce((sum, item) => sum + (Number(item.price) * item.qty), 0)
  const couponEligible = !appliedCoupon || subtotal >= appliedCoupon.minPurchase
  const couponDiscount = appliedCoupon && couponEligible
    ? Math.min(subtotal, appliedCoupon.discountType === 'percentage'
      ? Math.round(subtotal * appliedCoupon.discountAmount / 100)
      : appliedCoupon.discountAmount)
    : 0
  const discountedSubtotal = Math.max(0, subtotal - couponDiscount)
  const configuredGstRate = Number(content?.settings?.gstRate ?? 18)
  const gstRate = Number.isFinite(configuredGstRate) && configuredGstRate >= 0 && configuredGstRate <= 100
    ? configuredGstRate
    : 18
  const gstAmount = Math.round(discountedSubtotal * gstRate / 100)
  const grandTotal = discountedSubtotal + gstAmount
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
    if (!token) return
    let active = true
    setIsLoadingWallet(true)
    setWalletError('')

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
        if (active) setWalletError(error.message || 'Wallet balance could not be loaded.')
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
    if (!code) {
      addToast({
        title: 'Enter a Coupon Code',
        message: 'Please enter a code configured by the store.',
        type: 'error',
      })
      return
    }

    setAppliedCoupon(null)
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
        addToast({
          title: 'Coupon Not Available',
          message: payload.message || 'This coupon is invalid or does not meet its conditions.',
          type: 'error',
        })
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
      addToast({
        title: 'Coupon Applied!',
        message: `${label} applied to your order.`,
        type: 'success',
      })
    } catch (error) {
      addToast({
        title: 'Coupon Validation Failed',
        message: error.message || 'Unable to validate this coupon right now.',
        type: 'error',
      })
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

    const alternateDigits = alternatePhone.replace(/\D/g, '')
    if (!name.trim() || !email.trim() || !phone.trim() || !address.trim() || !shippingArea.trim() || !shippingState.trim() || !/^\d{6}$/.test(shippingPincode) || (alternateDigits && (alternateDigits.length < 10 || alternateDigits.length > 15))) {
      setErrorMsg('Please fill in all mandatory checkout fields.')
      return
    }

    setIsSubmitting(true)

    try {
      const orderData = {
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        alternatePhone,
        shippingAddress: address,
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
                clearCart()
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
        clearCart()
        try {
          confetti({
            particleCount: 80,
            spread: 90,
            origin: { y: 0.6 }
          })
        } catch {}
      } else {
        setErrorMsg(data.message || `The order could not be saved (HTTP ${res.status}). Your cart is still available; please try again.`)
      }
    } catch (err) {
      console.error('Order submission failed:', err)
      setErrorMsg('We could not reach the order service. Your cart is still available; please try again.')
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
    const whatsappUrl = `https://wa.me/918006033345?text=${encodeURIComponent(whatsappMsg)}`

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
  if (cartItems.length === 0) {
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

        {/* Cart Columns */}
        <div className="grid gap-10 lg:grid-cols-3">
          {/* Left Column: Cart items */}
          <div className="lg:col-span-2 space-y-4">
            {cartItems.map((item) => {
              const imageSrc = productImages[item.slug] || 'https://images.unsplash.com/photo-1598450847827-7a7be5258086?w=400'
              return (
                <div 
                  key={item.slug} 
                  className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow duration-300"
                >
                  {/* Product Details Section */}
                  <div className="flex gap-4 items-center">
                    <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 p-2 flex items-center justify-center">
                      <img 
                        src={imageSrc} 
                        alt={item.name} 
                        className="max-h-full max-w-full object-contain"
                        onError={(e) => {
                          e.target.src = 'https://images.unsplash.com/photo-1598450847827-7a7be5258086?w=400'
                        }}
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{item.category}</span>
                      <h3 className="font-black text-slate-900 leading-tight hover:text-red-600">
                        <Link to={`/product/${item.slug}`}>{item.name}</Link>
                      </h3>
                      {item.sku && <p className="text-xs text-slate-500 mt-0.5">SKU: {item.sku}</p>}
                      <p className="text-sm font-bold text-red-600 mt-1">₹{Number(item.price).toLocaleString('en-IN')}</p>
                    </div>
                  </div>

                  {/* Quantity and Actions */}
                  <div className="flex items-center justify-between w-full sm:w-auto gap-6 border-t border-slate-100 pt-4 sm:border-0 sm:pt-0">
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
                        className="w-10 bg-transparent text-center text-sm font-bold text-slate-800 outline-none"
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
                      <p className="text-sm font-bold text-slate-900">₹{(Number(item.price) * item.qty).toLocaleString('en-IN')}</p>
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
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Enter code (e.g. ITSAATHI10 or BULK15)"
                  className="flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-800 outline-none focus:border-red-600 focus:bg-white"
                />
                <button type="submit" disabled={isApplyingCoupon} className="btn-secondary py-2 px-5 text-xs font-bold rounded-2xl disabled:opacity-60">
                  {isApplyingCoupon ? 'Checking...' : 'Apply Code'}
                </button>
              </form>
              {appliedCoupon && (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">
                  <span>
                    {couponEligible
                      ? `✓ ${appliedCoupon.label} (${appliedCoupon.code})`
                      : `Add ₹${(appliedCoupon.minPurchase - subtotal).toLocaleString('en-IN')} to use ${appliedCoupon.code}`}
                  </span>
                  <button onClick={() => setAppliedCoupon(null)} className="text-emerald-900 hover:underline">
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Checkout Form & Total */}
          <div className="space-y-6">
            {/* Price breakdown */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-black text-slate-900 mb-4 tracking-tight">Order Summary</h3>
              
              <div className="space-y-3 text-sm">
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
                <div className="flex justify-between text-slate-500">
                  <span>GST ({gstRate}% input credit eligible)</span>
                  <span className="font-semibold text-slate-800">₹{gstAmount.toLocaleString('en-IN')}</span>
                </div>
                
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
                        {cashbackPerDeliveredOrder > 0 && (
                          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                            <Gift size={13} />
                            Earn ₹{cashbackPerDeliveredOrder.toLocaleString('en-IN')} after delivery.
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
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="text" 
                      placeholder="e.g. Rahul Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium text-xs"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="email" 
                      placeholder="e.g. rahul@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium text-xs"
                    />
                  </div>
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="tel" 
                      placeholder="e.g. 8006033345"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Alternative Number (Optional)</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    placeholder="Second contact number"
                    value={alternatePhone}
                    onChange={(e) => setAlternatePhone(e.target.value.replace(/[^\d+\s()-]/g, '').slice(0, 18))}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium text-xs"
                  />
                </div>

                {/* Delivery Address */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Shipping Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-4 text-slate-400" size={16} />
                    <textarea 
                      placeholder="Complete house/shop address, street, city and area"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                      rows={3}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium resize-none text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Nearest Landmark (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Near City Hospital"
                    value={nearestLandmark}
                    onChange={(e) => setNearestLandmark(e.target.value)}
                    maxLength={180}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Area *</label>
                    <input
                      type="text"
                      placeholder="Area / locality"
                      value={shippingArea}
                      onChange={(e) => setShippingArea(e.target.value)}
                      required
                      maxLength={150}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">State *</label>
                    <input
                      type="text"
                      placeholder="State"
                      value={shippingState}
                      onChange={(e) => setShippingState(e.target.value)}
                      required
                      maxLength={100}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Pincode</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter 6-digit pincode"
                    value={shippingPincode}
                    onChange={(e) => setShippingPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                    maxLength={6}
                    pattern="[0-9]{6}"
                    title="Enter a valid 6-digit pincode"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 px-4 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-100 font-medium text-xs"
                  />
                </div>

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
                    {/* COD option */}
                    <button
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
                        <span>COD</span>
                      </div>
                      {paymentMethod === 'COD' && <Check size={14} className="text-red-600" />}
                    </button>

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

                {/* Place Order Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || !token}
                  className="w-full rounded-full bg-red-600 hover:bg-red-700 py-3.5 text-xs sm:text-sm font-black text-white transition focus:ring-4 focus:ring-red-100 disabled:opacity-50 mt-2 shadow-lg shadow-red-600/20 inline-flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Placing Order...
                    </>
                  ) : (
                    <>
                      <Zap size={16} /> Place Your Order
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
