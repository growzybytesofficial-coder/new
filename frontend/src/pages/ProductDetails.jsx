import BulkOffer from '../components/BulkOffer'
import { isProductOutOfStock } from '../../../shared/cartStock.mjs';
import { CompareProducts, useProductHistory } from '../components/ShoppingTools'
import ProductZoom from '../components/ProductZoom'
import OrderNotice from '../components/OrderNotice'
import ProductRating from '../components/ProductRating'
import { useStoreContact } from '../context/StoreContentContext.jsx'
import { formatPriceAmount } from '../../../shared/price.mjs';
import { useState, useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ShoppingCart,
  Heart,
  ShieldCheck,
  Truck,
  RotateCcw,
  Check,
  Zap,
  ChevronLeft,
  MessageSquare,
  ChevronRight,
  Share2,
  Package,
  Plus,
  Minus,
  BellRing,
} from 'lucide-react'
import { readCatalogProductsSync, subscribeToCatalogChanges } from '../data/liveProducts'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useToast } from '../context/ToastContext'
import { useProductImages } from '../context/ProductImageContext'
import ProductCard from '../components/ProductCard'
import confetti from 'canvas-confetti'
import StockRequestModal from '../components/StockRequestModal'
import { calculateBulkPricing, getBulkPricingTier, getProductBulkPricing } from '../utils/bulkPricing'

export default function ProductDetails() {
  const contact = useStoreContact()
  const { slug } = useParams()
  const [qty, setQty] = useState(1)
  const [quantityInput, setQuantityInput] = useState('1')
  const [justAdded, setJustAdded] = useState(false)
  const [isStockRequestOpen, setIsStockRequestOpen] = useState(false)
  const [products, setProducts] = useState(() => readCatalogProductsSync())

  const { addToCart, openDrawer } = useCart()
  const { toggleWishlist, isInWishlist } = useWishlist()
  const { addToast } = useToast()
  const { productImages } = useProductImages()

  const updateQuantity = (nextQuantity) => {
    const parsedQuantity = Number(nextQuantity)
    const normalizedQuantity = Number.isSafeInteger(parsedQuantity) && parsedQuantity >= 1
      ? parsedQuantity
      : 1
    setQty(normalizedQuantity)
    setQuantityInput(String(normalizedQuantity))
  }

  const handleQuantityInputChange = (event) => {
    const value = event.target.value
    if (!/^\d*$/.test(value)) return

    setQuantityInput(value)
    const parsedQuantity = Number(value)
    if (Number.isSafeInteger(parsedQuantity) && parsedQuantity >= 1) {
      setQty(parsedQuantity)
    }
  }

  const handleQuantityInputBlur = () => {
    const parsedQuantity = Number(quantityInput)
    if (Number.isSafeInteger(parsedQuantity) && parsedQuantity >= 1) {
      updateQuantity(parsedQuantity)
    } else {
      setQuantityInput(String(qty))
    }
  }

  useEffect(() => {
    return subscribeToCatalogChanges((nextProducts) => {
      setProducts(Array.isArray(nextProducts) ? nextProducts : [])
    })
  }, [])

  const product = products.find((item) => item.slug === slug)
  useProductHistory(product?.slug)
  const isOutOfStock = isProductOutOfStock(product)
  const isWished = product ? isInWishlist(product.slug) : false

  useEffect(() => {
    if (!product) return undefined

    const previousTitle = document.title
    const metaDefinitions = [
      ['description', product.seoDescription || product.short || product.name],
      ['keywords', product.seoKeywords || ''],
    ];
    const previousMeta = metaDefinitions.map(([name, content]) => {
      let element = document.querySelector(`meta[name="${name}"]`);
      const created = !element;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute('name', name);
        document.head.appendChild(element);
      }
      const previousContent = element.getAttribute('content');
      element.setAttribute('content', content);
      return { element, created, previousContent };
    });

    document.title = product.seoTitle || `${product.name} | IT SAATHI`;
    return () => {
      document.title = previousTitle;
      previousMeta.forEach(({ element, created, previousContent }) => {
        if (created) element.remove();
        else if (previousContent === null) element.removeAttribute('content');
        else element.setAttribute('content', previousContent);
      });
    };
  }, [product]);

  if (!product) {
    return (
      <section className="section-gap">
        <div className="container-main">
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center space-y-4 shadow-sm">
            <h1 className="text-3xl font-black text-slate-900">Product Not Found</h1>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              The requested IT or CCTV item could not be located in our catalog.
            </p>
            <Link to="/shop" className="btn-primary text-xs py-2.5 px-6">
              Return to Catalog
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const bulkPricingTiers = getProductBulkPricing(product)
  const activePricingTier = getBulkPricingTier(product, qty)
  const quantityPricing = calculateBulkPricing(product, qty)
  const effectiveUnitPrice = quantityPricing.unitPrice
  const totalPrice = Math.round(effectiveUnitPrice * qty * 100) / 100

  const handleAddToCart = () => {
    addToCart(product, qty)
    setJustAdded(true)
    addToast({
      title: 'Added to Cart',
      message: `${qty}x ${product.name} added to cart.`,
      type: 'success',
      action: {
        label: 'Open Cart',
        onClick: openDrawer,
      },
    })
    setTimeout(() => setJustAdded(false), 2000)
  }

  const handleBuyNow = () => {
    addToCart(product, qty)
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
      })
    } catch {
      // ignore
    }
    openDrawer()
  }

  const relatedProducts = products
    .filter((item) => (item.categories || [item.category]).some((category) => (product.categories || [product.category]).includes(category)) && item.slug !== product.slug)


  return (
    <div className="item-detail space-y-6 sm:space-y-12 pb-16">
      {/* Breadcrumb */}
      <div className="container-main pt-6">
        <nav className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Link to="/" className="hover:text-red-700">Home</Link>
          <ChevronRight size={13} />
          <Link to="/shop" className="hover:text-red-700">Shop</Link>
          <ChevronRight size={13} />
          <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-red-700">
            {product.category}
          </Link>
          <ChevronRight size={13} />
          <span className="text-slate-900 font-bold truncate max-w-xs">{product.name}</span>
        </nav>
      </div>

      {/* Main Product Display Stage */}
      <div className="container-main grid grid-cols-1 gap-6 sm:gap-10 lg:grid-cols-[1fr_1.1fr] items-start">
        {/* Left Column: Image Stage */}
        <div className="min-w-0 lg:sticky lg:top-28 space-y-4">
          <div className="relative overflow-hidden rounded-[32px] border border-slate-200 bg-white p-8 shadow-md flex items-center justify-center min-h-[255px] sm:min-h-[420px]">
            {/* Badges */}
            <div className="absolute left-6 top-6 z-10 flex flex-col gap-2">
              <span className="rounded-full bg-red-600 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-white shadow-md">
                {product.badge || 'PRO GRADE'}
              </span>
              {product.oldPrice && (
                <span className="rounded-full bg-emerald-600 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-sm">
                  SAVE {Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)}%
                </span>
              )}
            </div>

            {/* Action buttons (Wishlist & Share) */}
            <div className="absolute right-6 top-6 z-10 flex flex-col gap-2">
              <button
                onClick={() => {
                  toggleWishlist(product)
                  addToast({
                    title: isWished ? 'Removed from Wishlist' : 'Saved to Wishlist',
                    message: product.name,
                    type: 'wishlist',
                  })
                }}
                className={`p-3 rounded-full shadow-sm transition-all cursor-pointer ${
                  isWished
                    ? 'bg-rose-50 text-rose-600 ring-2 ring-rose-300 scale-105'
                    : 'bg-slate-100/90 backdrop-blur-md text-slate-400 hover:text-rose-500 hover:bg-white'
                }`}
                title={isWished ? 'Remove from Wishlist' : 'Add to Wishlist'}
              >
                <Heart size={18} className={isWished ? 'fill-rose-500 text-rose-500' : ''} />
              </button>

              <button
                onClick={() => {
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(window.location.href)
                    addToast({
                      title: 'Link Copied',
                      message: 'Product link copied to clipboard.',
                      type: 'info',
                    })
                  }
                }}
                className="p-3 rounded-full bg-slate-100/90 backdrop-blur-md text-slate-400 hover:text-slate-900 hover:bg-white shadow-sm transition cursor-pointer"
                title="Share product link"
              >
                <Share2 size={18} />
              </button>
            </div>

            <ProductZoom key={slug} product={product} images={productImages} />
          </div>

          {/* Guarantee Badges */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-center shadow-sm">
              <ShieldCheck size={20} className="mx-auto text-red-600" />
              <div className="text-xs font-bold text-slate-900 mt-1">100% Genuine</div>
              <div className="text-[10px] text-slate-400">Testing Warranty</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-center shadow-sm">
              <Truck size={20} className="mx-auto text-blue-600" />
              <div className="text-xs font-bold text-slate-900 mt-1">Express Dispatch</div>
              <div className="text-[10px] text-slate-400">Same-Day Shipping</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-center shadow-sm">
              <RotateCcw size={20} className="mx-auto text-emerald-600" />
              <div className="text-xs font-bold text-slate-900 mt-1">Hassle-Free</div>
              <div className="text-[10px] text-slate-400">7-Day Replacement</div>
            </div>
          </div>
        </div>

        {/* Right Column: Product Info & Actions */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              <span className="text-red-700 bg-red-50 px-2.5 py-1 rounded-md">{product.category}</span>
              <span className="font-mono text-slate-500">SKU: {product.sku}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-snug">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <ProductRating product={product} />
              <a href="#reviews" onClick={() => { document.getElementById('reviews').open = true }} className="text-xs font-semibold text-slate-600 underline">Reviews</a>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                isOutOfStock ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-600'
              }`}>
                {isOutOfStock ? 'Out of Stock' : 'Ready in Stock'}
              </span>
            </div>
          </div>

          {/* Pricing & Bulk Slab Indicator */}
          <OrderNotice />
          <div className="rounded-3xl border border-slate-200 bg-slate-50/70 p-3 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-4xl font-black text-red-700">₹{formatPriceAmount(effectiveUnitPrice)}</span>
              {product.oldPrice && (
                <span className="text-base font-semibold text-slate-400 line-through">
                  ₹{Number(product.oldPrice).toLocaleString('en-IN')}
                </span>
              )}
            </div>
            <p className="-mt-3 text-xs font-medium text-slate-500">GST included</p>

            <BulkOffer product={product} />
            {/* Wholesale Tier Pills */}
            {bulkPricingTiers.length > 0 && (
              <div className="flex flex-wrap gap-1.5 text-center text-xs">
                {bulkPricingTiers.map((tier, index) => {
                  const isActiveTier = Number(activePricingTier?.minQty) === Number(tier.minQty)
                  const benefitLabel = tier.type === 'cashback'
                    ? `₹${Number(tier.value).toLocaleString('en-IN')} cashback/unit`
                    : `${Number(tier.value)}% OFF`
                  return (
                    <div
                      key={`${tier.minQty}-${index}`}
                      className={`min-w-[28%] flex-1 rounded-xl border px-1 py-2 transition ${isActiveTier ? 'border-red-400 bg-red-50 font-black text-red-700' : 'border-slate-200 bg-white text-slate-600'}`}
                    >
                      <div className="font-bold">{tier.minQty}+ Units</div>
                      <div className="mt-0.5 text-[10px] font-extrabold text-emerald-600">{benefitLabel}</div>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
              <span className="text-sm font-bold text-slate-800">Quantity</span>
              <span aria-live="polite" className="text-right text-xs font-semibold text-emerald-700">
                {qty} {qty === 1 ? 'unit' : 'units'}
                {quantityPricing.instantCashback > 0
                  ? ` · ₹${formatPriceAmount(quantityPricing.instantCashback)} cashback`
                  : activePricingTier?.type === 'discount' && Number(activePricingTier.value) > 0
                    ? ` · ${Number(activePricingTier.value)}% off`
                    : ''}
              </span>
            </div>
            <div className="grid grid-cols-[minmax(100px,1fr)_1.65fr] items-center gap-1.5 sm:gap-3">
              <div className="flex min-w-0 items-center rounded-full border border-slate-300 bg-white overflow-hidden shadow-inner">
                <button
                  type="button"
                  disabled={qty <= 1}
                  onClick={() => updateQuantity(qty - 1)}
                  className="grid h-11 w-8 shrink-0 place-items-center sm:w-10 text-slate-600 hover:bg-slate-100 font-black text-sm transition"
                  aria-label="Decrease quantity"
                >
                  <Minus size={14} />
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={quantityInput}
                  onChange={handleQuantityInputChange}
                  onBlur={handleQuantityInputBlur}
                  className="min-w-0 w-full bg-transparent py-2.5 text-center text-sm font-black text-slate-900 outline-none"
                  aria-label="Quantity"
                />
                <button
                  type="button"
                  onClick={() => updateQuantity(qty + 1)}
                  className="grid h-11 w-8 shrink-0 place-items-center sm:w-10 text-slate-600 hover:bg-slate-100 font-black text-sm transition"
                  aria-label="Increase quantity"
                >
                  <Plus size={14} />
                </button>
              </div>

              <div className="grid min-w-0 grid-cols-4 gap-1 sm:gap-2">
                {[5, 15, 25, 50].map((increment) => (
                  <button
                    key={increment}
                    type="button"
                    onClick={() => updateQuantity(qty + increment)}
                    className="h-11 min-w-0 whitespace-nowrap rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    aria-label={`Add ${increment} to quantity`}
                  >
                    +{increment}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm text-slate-600" aria-live="polite">
              <span>Total</span>
              <strong className="text-lg text-slate-900">₹{formatPriceAmount(totalPrice)}</strong>
            </div>
            {isOutOfStock ? (
              <button
                type="button"
                onClick={() => setIsStockRequestOpen(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-4 text-sm font-black text-white transition hover:bg-amber-600"
              >
                <BellRing size={18} /> Notify me when available
              </button>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  onClick={handleAddToCart}
                  className={`inline-flex items-center justify-center gap-2 rounded-2xl py-4 text-xs sm:text-sm font-black transition-all ${
                    justAdded
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 text-white hover:bg-red-600 hover:shadow-lg'
                  }`}
                >
                  {justAdded ? <Check size={18} /> : <ShoppingCart size={18} />}
                  {justAdded ? 'Added to Cart' : 'Add to Cart'}
                </button>

                <button
                  onClick={handleBuyNow}
                  className="btn-primary px-1 sm:px-6 py-4 text-xs sm:text-sm justify-center font-black shadow-lg shadow-red-600/20"
                >
                  <Zap size={18} className="mr-1.5" /> Buy Now
                </button>
              </div>
            )}
          </div>

          <div>
            <div className="mb-3"><CompareProducts key={slug} product={product} products={products} /></div>
            {/* WhatsApp Wholesale Quote */}
            <a
              href={`https://wa.me/${contact.whatsapp}?text=Hello%20IT%20SAATHI%2C%20I%20am%20interested%20in%20wholesale%20pricing%20for%3A%20${encodeURIComponent(product.name)}%20(SKU%3A%20${product.sku})%20Qty%3A%20${qty}`}
              target="_blank"
              rel="noreferrer"
              className="w-full flex items-center justify-center gap-2 rounded-2xl border border-emerald-600/40 bg-emerald-50 py-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
            >
              <MessageSquare size={16} className="text-emerald-600" />
              Inquire Wholesale Dealer Pricing on WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div key={`info-${slug}`} className="container-main space-y-4">
        {(product.description || product.short) && (
          <InfoSection title="Product Information">
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{product.description || product.short}</p>
          </InfoSection>
        )}

        <InfoSection title="Technical Specifications">
          <div className="grid sm:grid-cols-2 gap-4">
            {product.specs?.map((spec, index) => (
              <div key={index} className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <Check size={16} className="text-emerald-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800">{spec}</span>
              </div>
            ))}
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <Check size={16} className="text-emerald-600 shrink-0" />
              <span className="text-xs font-bold text-slate-800">Operating Temperature: -10°C to +60°C</span>
            </div>
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <Check size={16} className="text-emerald-600 shrink-0" />
              <span className="text-xs font-bold text-slate-800">Dielectric Voltage Isolation: Tested 1.5KV Safe</span>
            </div>
          </div>
        </InfoSection>

        <InfoSection title="Wiring & Compatibility">
          <div className="space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              Engineered for 100% interoperability with CP Plus, Hikvision, Dahua, Honeywell, and standard DVR/NVR surveillance platforms, as well as rackmount patch setups.
            </p>
            <ul className="list-disc pl-5 space-y-1 font-semibold text-slate-700">
              <li>Compatible with both Analog HD (AHD/CVI/TVI) and IP PoE Network architectures.</li>
              <li>Heavy copper core ensures minimum line attenuation over 90+ meters runs.</li>
              <li>Flame-retardant PVC/ABS outer molding resistant to ambient shop/warehouse heat.</li>
            </ul>
          </div>
        </InfoSection>

        <InfoSection title="Technician Reviews" id="reviews">
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <ProductRating product={product} />
            <span>No written reviews yet.</span>
          </div>
        </InfoSection>
      </div>

      {/* Suggested Products Carousel */}
      {relatedProducts.length > 0 && (
        <RelatedProducts key={`related-${slug}`} items={relatedProducts} category={product.category} />
      )}
      <StockRequestModal
        product={product}
        isOpen={isStockRequestOpen}
        onClose={() => setIsStockRequestOpen(false)}
        initialQuantity={qty}
      />
    </div>
  )
}

function InfoSection({ id, title, children }) {
  return (
    <details id={id} className="group scroll-mt-32 rounded-2xl border border-slate-200 bg-white">
      <summary className="cursor-pointer list-none rounded-2xl p-4 focus-visible:outline-red-600 sm:p-6 [&::-webkit-details-marker]:hidden">
        <h2 className="flex items-center justify-between gap-3 border-l-4 border-red-600 pl-3 text-base font-black text-slate-900 sm:text-xl">
          {title}
          <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-red-700">
            <span className="group-open:hidden">Show</span>
            <span className="hidden group-open:inline">Hide</span>
            <ChevronRight aria-hidden="true" size={18} className="transition-transform group-open:rotate-90" />
          </span>
        </h2>
      </summary>
      <div className="px-4 pb-4 sm:px-6 sm:pb-6">{children}</div>
    </details>
  )
}

function RelatedProducts({ items, category }) {
  const track = useRef(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(true)

  useEffect(() => {
    const row = track.current
    const update = () => {
      setAtStart(row.scrollLeft <= 1)
      setAtEnd(row.scrollLeft + row.clientWidth >= row.scrollWidth - 1)
    }
    const observer = new ResizeObserver(update)
    observer.observe(row)
    row.addEventListener('scroll', update)
    update()
    return () => {
      observer.disconnect()
      row.removeEventListener('scroll', update)
    }
  }, [items.length])

  function slide(direction) {
    const row = track.current
    const step = row.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap)
    row.scrollBy({ left: direction * step })
  }

  const buttonStyle = 'rounded-full border border-slate-200 bg-white p-2 hover:text-red-700 disabled:opacity-35'
  return (
    <section aria-label="Suggested Products" aria-roledescription="carousel" className="container-main space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl sm:text-3xl font-black text-slate-900">Suggested Products</h3>
        <div className="flex items-center gap-2">
          <Link to={'/shop?category=' + encodeURIComponent(category)} className="btn-secondary text-xs font-bold">
            View Category <ChevronRight size={14} className="ml-1" />
          </Link>
          {items.length > 1 && !(atStart && atEnd) && (
            <>
              <button type="button" aria-label="Previous related product" disabled={atStart} onClick={() => slide(-1)} className={buttonStyle}>
                <ChevronLeft size={20} />
              </button>
              <button type="button" aria-label="Next related product" disabled={atEnd} onClick={() => slide(1)} className={buttonStyle}>
                <ChevronRight size={20} />
              </button>
            </>
          )}
        </div>
      </div>
      <div ref={track} className={items.length === 1 ? "grid sm:grid-cols-2 lg:grid-cols-4" : "relative grid grid-flow-col grid-rows-2 auto-cols-[65%] sm:auto-cols-[calc((100%_-_1rem)/2)] md:auto-cols-[calc((100%_-_2rem)/3)] lg:auto-cols-[calc((100%_-_3rem)/4)] gap-4 overflow-x-auto snap-x snap-mandatory motion-safe:scroll-smooth py-3"}>
        {items.map(item => (
          <div key={item.id} className="grid min-w-0 snap-start">
            <ProductCard product={item} />
          </div>
        ))}
      </div>
    </section>
  )
}
