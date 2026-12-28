import ProductPhoto from '../../../shared/ProductPhoto.jsx'
import OrderNotice from '../components/OrderNotice'
import { useStoreContact } from '../context/StoreContentContext.jsx'
import DownloadApp from './DownloadApp'
import { useEffect, useMemo, useState, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  Mail,
  Menu,
  PhoneCall,
  Search,
  ShoppingCart,
  X,
  Heart,
  User,
  Wallet,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useProductImages } from '../context/ProductImageContext'
import { useStoreContent } from '../context/StoreContentContext.jsx'
import { readCatalogProductsSync, subscribeToCatalogChanges } from '../data/liveProducts'
import Logo from './Logo'

const baseNavItems = [
  { name: 'Home', to: '/' },
  { name: 'Shop Products', desktopName: 'Shop', to: '/shop' },
  { name: 'About Us', to: '/about' },
  { name: 'Contact & Support', desktopName: 'Contact', to: '/contact' },
  { name: 'Blogs', to: '/blogs' },
]

const fallbackAnnouncements = [
  '⚡ Flat 10% OFF on all CCTV & Power orders with code: ITSAATHI10',
  '🚚 FREE Express Delivery across India on orders over ₹999',
  '🔒 100% Genuine Certified Hardware & Testing Warranty',
  '💬 Bulk & Reseller Wholesale Pricing Available — Chat on WhatsApp',
]

export default function Navbar() {
  const contact = useStoreContact()
  const [menuOpen, setMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [announcementIdx, setAnnouncementIdx] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [products, setProducts] = useState(() => readCatalogProductsSync())
  const searchRef = useRef(null)

  const { cartCount, openDrawer } = useCart()
  const { wishlistCount } = useWishlist()
  const { productImages } = useProductImages()
  const { content } = useStoreContent()
  const location = useLocation()
  const navigate = useNavigate()
  const announcements = useMemo(() => {
    const bannerTitles = (Array.isArray(content?.banners) ? content.banners : [])
      .filter((banner) => !banner.status || String(banner.status).toLowerCase() === 'active')
      .map((banner) => String(banner.title || banner.description || '').trim())
      .filter(Boolean)
    const announcement = content?.settings?.announcementText?.trim()
    if (announcement) return [announcement, ...bannerTitles]
    return bannerTitles.length ? bannerTitles : fallbackAnnouncements
  }, [content?.banners, content?.settings?.announcementText])
  const navItems = baseNavItems
  const productCategories = useMemo(() => {
    const configuredCategories = Array.isArray(content?.categories)
      ? [...content.categories]
        .filter((category) => category?.name)
        .sort((a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0))
        .map((category) => String(category.name).trim())
      : products.flatMap((product) => product.categories || [product.category])
        .map((category) => String(category || '').trim())
        .filter(Boolean)
    const categories = [...new Set(configuredCategories)].slice(0, 6)

    return categories.length ? categories : ['CCTV Range', 'Power Solutions', 'Networking']
  }, [content?.categories, products])

  // Rotate live promotions from the CMS, with store announcements as fallback.
  useEffect(() => {
    const timer = setInterval(() => {
      setAnnouncementIdx((previous) => (previous + 1) % announcements.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [announcements.length])

  // Track scroll position
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close menus on route change
  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
    setSearchQuery('')
  }, [location.pathname])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        setSearchOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = menuOpen ? 'hidden' : ''

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return undefined

    const navigation = document.getElementById('mobile-navigation')
    if (!navigation) return undefined

    let frame = 0
    const updateHeight = () => {
      const viewport = window.visualViewport
      const viewportBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight
      const navigationTop = navigation.getBoundingClientRect().top
      const bottomBarTop = document.getElementById('mobile-bottom-navigation')?.getBoundingClientRect().top
      const availableBottom = Math.min(viewportBottom, bottomBarTop ?? viewportBottom)
      navigation.style.setProperty(
        '--mobile-navigation-height',
        `${Math.max(0, availableBottom - navigationTop)}px`
      )
    }
    const scheduleUpdate = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(updateHeight)
    }

    scheduleUpdate()
    window.addEventListener('resize', scheduleUpdate)
    window.visualViewport?.addEventListener('resize', scheduleUpdate)
    window.visualViewport?.addEventListener('scroll', scheduleUpdate)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', scheduleUpdate)
      window.visualViewport?.removeEventListener('resize', scheduleUpdate)
      window.visualViewport?.removeEventListener('scroll', scheduleUpdate)
      navigation.style.removeProperty('--mobile-navigation-height')
    }
  }, [menuOpen])

  // Mobile keyboards can shrink the visual viewport without resizing the page.
  const popupRef = useRef(null)
  useEffect(() => {
    if (!searchOpen) return
    const popup = popupRef.current
    const viewport = window.visualViewport
    const fitPopup = () => {
      const bottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight
      const headerBottom = popup.closest('header').getBoundingClientRect().bottom
      popup.style.setProperty('--search-height', Math.max(72, bottom - headerBottom - 16) + 'px')
    }
    fitPopup()
    viewport?.addEventListener('resize', fitPopup)
    viewport?.addEventListener('scroll', fitPopup)
    window.addEventListener('resize', fitPopup)
    window.addEventListener('scroll', fitPopup)
    return () => {
      viewport?.removeEventListener('resize', fitPopup)
      viewport?.removeEventListener('scroll', fitPopup)
      window.removeEventListener('resize', fitPopup)
      window.removeEventListener('scroll', fitPopup)
    }
  }, [searchOpen])

  // Click outside search popup
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Live search calculation
  useEffect(() => {
    return subscribeToCatalogChanges((nextProducts) => {
      setProducts(Array.isArray(nextProducts) ? nextProducts : [])
    })
  }, [])

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }
    const q = searchQuery.toLowerCase().trim()
    const filtered = products
      .filter(
        (p) =>
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.category || '').toLowerCase().includes(q) ||
          String(p.sku || '').toLowerCase().includes(q) ||
          String(p.short || '').toLowerCase().includes(q)
      )
      .slice(0, 6)
    setSearchResults(filtered)
  }, [searchQuery, products])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`)
      setSearchOpen(false)
    }
  }

  const navLinkClass = ({ isActive }) =>
    `relative inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-2 text-xs font-bold transition-all duration-200 2xl:px-3 2xl:text-sm ${
      isActive
        ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-900/20'
        : 'text-slate-700 hover:-translate-y-0.5 hover:bg-red-50 hover:text-red-600'
    }`

  const mobileNavLinkClass = ({ isActive }) =>
    `flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold transition-all duration-200 ${
      isActive
        ? 'bg-red-600 text-white shadow-md'
        : 'bg-slate-50 text-slate-700 hover:bg-red-50 hover:text-red-600'
    }`

  return (
    <>
      <OrderNotice />
      {/* Dynamic store announcement and quick links */}
      <div className="relative overflow-hidden border-b border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-red-950 text-white">
        <div className="pointer-events-none absolute -right-10 -top-10 h-24 w-48 rounded-full bg-red-500/20 blur-2xl" />
        <div className="container-main relative flex min-h-9 items-center justify-between gap-3 py-1.5 text-[10px] sm:text-xs">
          <div className="hidden shrink-0 items-center gap-4 sm:flex">
            <a
              href={contact.tel}
              className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-white"
            >
              <PhoneCall size={13} className="text-rose-300" />
              <span className="font-semibold">{contact.phone}</span>
            </a>
            <a
              href={contact.mail}
              className="hidden items-center gap-1.5 text-slate-300 transition hover:text-white xl:inline-flex"
            >
              <Mail size={13} className="text-rose-300" />
              <span className="font-semibold">{contact.email}</span>
            </a>
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-center gap-2 sm:max-w-[55%] lg:flex-1 lg:max-w-none">
            <span className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-amber-300">
              <Sparkles size={12} />
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
            </span>
            <div key={announcementIdx} className="truncate font-semibold text-white/90 animate-fade-in" aria-live="polite">
              {announcements[announcementIdx % announcements.length]}
            </div>
          </div>

          <div className="hidden shrink-0 items-center gap-3 text-slate-300 sm:flex">
            <Link to="/shop" className="flex items-center gap-1 font-medium transition hover:text-white">
              <ShoppingCart size={13} className="text-rose-300" />
              <span>Shop Products</span>
            </Link>
            <span className="h-3 w-px bg-white/20" />
            <Link to="/account" className="flex items-center gap-1 font-medium transition hover:text-white">
              <User size={13} />
              <span>Account / Orders</span>
            </Link>
            <Link to="/wallet" className="flex items-center gap-1 font-medium transition hover:text-white">
              <Wallet size={13} />
              <span>Wallet</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          isScrolled
            ? 'border-slate-200/90 bg-white/95 shadow-[0_10px_30px_rgba(15,23,42,0.09)] backdrop-blur-xl'
            : 'border-slate-200/80 bg-white/90 shadow-sm backdrop-blur-md'
        }`}
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-red-300/80 to-transparent" />
        <div className="container-main flex min-h-16 items-center justify-between gap-2 sm:min-h-20 sm:gap-3">
          {/* Logo Branding */}
          <Link to="/" className="group flex min-w-0 shrink-0 items-center" title="IT SAATHI Home">
            <Logo
              variant="horizontal"
              size="sm"
              taglineClassName="hidden min-[1536px]:block"
              className="max-w-[84px] min-[360px]:max-w-[108px] sm:max-w-[135px] min-[1024px]:max-w-[185px] min-[1536px]:max-w-[320px]"
            />
          </Link>

          {/* Desktop Navigation Links */}
          <nav aria-label="Main navigation" className="hidden shrink-0 items-center gap-0.5 min-[1024px]:flex">
            {navItems.map((item) => (
              item.to === '/shop' ? (
                <div key={item.name} className="group relative shrink-0">
                  <NavLink to={item.to} className={navLinkClass}>
                    <span className="flex shrink-0 items-center gap-1 whitespace-nowrap">
                      {item.desktopName || item.name}
                      <ChevronRight size={12} className="rotate-90" />
                    </span>
                  </NavLink>
                  <div className="invisible absolute left-0 top-full z-50 mt-3 w-64 translate-y-1 rounded-2xl border border-slate-200/80 bg-white/95 p-2 opacity-0 shadow-[0_18px_50px_rgba(15,23,42,0.16)] backdrop-blur-xl transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                    <div className="mb-1 flex items-center justify-between rounded-xl bg-gradient-to-r from-red-50 to-rose-50 px-3 py-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-red-700">Shop by category</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-bold text-slate-500">{productCategories.length} picks</span>
                    </div>
                    {productCategories.map((category) => (
                      <Link
                        key={category}
                        to={`/shop?category=${encodeURIComponent(category)}`}
                        className="group/category flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-700"
                      >
                        {category}
                        <ChevronRight size={13} className="text-slate-300 transition group-hover/category:translate-x-0.5 group-hover/category:text-red-500" />
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <NavLink key={item.name} to={item.to} end={item.to === '/'} className={navLinkClass}>
                  {item.desktopName || item.name}
                </NavLink>
              )
            ))}
          </nav>

          {/* Live Search, Wishlist & Cart Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Desktop / Tablet Live Search Input & Popover */}
            <div ref={searchRef} className="min-[860px]:relative">
              <div className="relative hidden w-36 min-[860px]:block min-[1024px]:w-40 2xl:w-56">
                <form onSubmit={handleSearchSubmit}>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setSearchOpen(true)
                    }}
                    onFocus={() => setSearchOpen(true)}
                    placeholder={`Search ${products.length.toLocaleString('en-IN')} items...`}
                    className="w-full rounded-full border border-slate-200 bg-slate-50/80 py-2.5 pl-9 pr-4 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none transition focus:border-red-400 focus:bg-white focus:ring-4 focus:ring-red-100/80"
                  />
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                </form>
              </div>

              {/* Mobile Search Trigger Icon */}
              <button
                onClick={() => setSearchOpen((prev) => !prev)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 sm:h-10 sm:w-10 min-[860px]:hidden"
                aria-label="Search" aria-expanded={searchOpen}
              >
                <Search size={18} />
              </button>

              {/* Autocomplete Dropdown Popup */}
              {searchOpen && (
                <div ref={popupRef} className="absolute inset-x-3 top-full z-50 mx-auto mt-1 flex max-h-[var(--search-height,60dvh)] max-w-lg flex-col min-[860px]:left-auto min-[860px]:right-0 min-[860px]:top-12 min-[860px]:mt-0 min-[860px]:w-96 min-[860px]:max-h-none rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-pop-in">
                  {/* Mobile Search input inside popup */}
                  <div className="flex shrink-0 items-center gap-1 border-b border-slate-100 bg-slate-50/80 p-2 min-[860px]:hidden">
                    <form className="min-w-0 flex-1" onSubmit={handleSearchSubmit}>
                      <div className="relative">
                        <input
                          type="search"
                          aria-label="Search products"
                          enterKeyHint="search"
                          autoFocus
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search products..."
                          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-2 text-base font-medium text-slate-900 outline-none focus:border-red-600"
                        />
                        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      </div>
                    </form>
                    <button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)}
                      className="grid size-11 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-100">
                      <X size={20} />
                    </button>
                  </div>

                  {/* Results preview */}
                  {searchQuery.trim() ? (
                    <div className="min-h-0 max-h-80 overflow-y-auto overscroll-contain break-words divide-y divide-slate-100">
                      {searchResults.length > 0 ? (
                        <>
                          <div className="px-4 py-2 bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider flex justify-between">
                            <span>Matching Products</span>
                            <span>{searchResults.length} items found</span>
                          </div>
                          {searchResults.map((p) => {
                            return (
                              <Link
                                key={p.slug}
                                to={`/product/${p.slug}`}
                                onClick={() => setSearchOpen(false)}
                                className="flex items-center gap-3 p-3 hover:bg-red-50/60 transition group"
                              >
                                <div className="h-11 w-11 shrink-0 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center overflow-hidden">
                                  <ProductPhoto product={p} images={productImages} className="h-full w-full object-contain" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-red-600">
                                    {p.name}
                                  </div>
                                  <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                                    <span>{p.category}</span>
                                    <span>•</span>
                                    <span className="font-mono">{p.sku}</span>
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <span className="text-xs font-black text-red-700">₹{p.price}</span>
                                </div>
                              </Link>
                            )
                          })}
                          <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-center">
                            <Link
                              to={`/shop?search=${encodeURIComponent(searchQuery)}`}
                              onClick={() => setSearchOpen(false)}
                              className="text-xs font-bold text-red-600 hover:text-red-700 inline-flex items-center gap-1"
                            >
                              See all matching results <ArrowRight size={13} />
                            </Link>
                          </div>
                        </>
                      ) : (
                        <div className="p-6 text-center text-xs text-slate-500">
                          No matching hardware found for "<span className="font-bold text-slate-800">{searchQuery}</span>".
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Popular Categories</div>
                      <div className="flex flex-wrap gap-1.5">
                        {productCategories.map((c) => (
                          <Link
                            key={c}
                            to={`/shop?category=${encodeURIComponent(c)}`}
                            onClick={() => setSearchOpen(false)}
                            className="rounded-lg bg-slate-100 hover:bg-red-50 hover:text-red-600 px-2.5 py-1 text-xs font-semibold text-slate-700 transition"
                          >
                            {c}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Wishlist Button */}
            <Link
              to="/shop"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:scale-105 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 active:scale-95 sm:h-11 sm:w-11"
              title="Saved Wishlist"
              aria-label="Wishlist"
            >
              <Heart size={18} className={wishlistCount > 0 ? 'fill-rose-500 text-rose-500' : ''} />
              {wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white shadow-sm animate-pop-in">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Dynamic Cart Button with Drawer Trigger */}
            <button
              onClick={openDrawer}
              className="relative hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-red-600 to-rose-600 px-2.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-red-900/20 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-red-900/25 active:translate-y-0 active:scale-95 sm:gap-2 sm:px-4 sm:text-sm"
              aria-label="Open cart"
            >
              <ShoppingCart size={17} />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex min-w-[22px] items-center justify-center rounded-full bg-white px-1.5 py-0.5 text-xs font-black text-red-700 shadow-sm transition-transform">
                {cartCount}
              </span>
            </button>

            {/* Mobile Menu Hamburger Button */}
            <button
              onClick={() => setMenuOpen((previous) => !previous)}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition min-[1024px]:hidden sm:h-10 sm:w-10 ${
                menuOpen
                  ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                  : 'border-slate-200 bg-white text-slate-700 shadow-sm hover:border-red-300 hover:bg-red-50 hover:text-red-600'
              }`}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <div
          id="mobile-navigation"
          style={menuOpen ? { maxHeight: 'var(--mobile-navigation-height, calc(100dvh - 10rem))' } : undefined}
          className={`border-t border-slate-200 bg-white/95 shadow-[0_18px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-all duration-300 min-[1024px]:hidden ${
            menuOpen
              ? 'overflow-x-hidden overflow-y-auto overscroll-contain [touch-action:pan-y] [-webkit-overflow-scrolling:touch] opacity-100'
              : 'max-h-0 overflow-hidden opacity-0'
          }`}
        >
          <div className="container-main py-4">
            <div className="grid gap-2">
              {navItems.map((item) => (
                <NavLink key={item.name} to={item.to} end={item.to === '/'} className={mobileNavLinkClass}>
                  <span>{item.name}</span>
                  <ChevronRight size={16} />
                </NavLink>
              ))}
              {productCategories.map((category) => (
                <NavLink
                  key={category}
                  to={`/shop?category=${encodeURIComponent(category)}`}
                  className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-600"
                >
                  <span>{category}</span>
                  <ChevronRight size={16} />
                </NavLink>
              ))}
              <DownloadApp />
              <NavLink to="/account" className={mobileNavLinkClass}>
                <span>My Account & Orders</span>
                <ChevronRight size={16} />
              </NavLink>
              <NavLink to="/wallet" className={mobileNavLinkClass}>
                <span>Rewards Wallet</span>
                <ChevronRight size={16} />
              </NavLink>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200 pt-4">
              <a
                href={contact.tel}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:border-red-600 hover:text-red-600"
              >
                <PhoneCall size={14} /> Call Support
              </a>
              <a
                href={`https://wa.me/${contact.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3 py-2.5 text-xs font-bold transition hover:bg-emerald-700 shadow-sm"
              >
                WhatsApp Chat
              </a>
            </div>
          </div>
        </div>
      </header>
    </>
  )
}
