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
  Sparkles,
  Zap,
  Tag,
  ArrowRight,
  FileText,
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
  '🔒 100% Genuine Certified Hardware & 1-Year Official Warranty',
  '💬 Bulk & Reseller Wholesale Pricing Available — Chat on WhatsApp',
]

export default function Navbar() {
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
    return bannerTitles.length ? bannerTitles : fallbackAnnouncements
  }, [content?.banners])
  const navItems = useMemo(
    () =>
      baseNavItems.map((item) =>
        item.to === '/shop'
          ? { ...item, badge: products.length ? `${products.length}` : null }
          : item
      ),
    [products.length]
  )
  const productCategories = useMemo(() => {
    const categories = products
      .map((product) => String(product.category || '').trim())
      .filter(Boolean)
      .filter((category, index, values) => values.indexOf(category) === index)
      .slice(0, 6)

    return categories.length ? categories : ['CCTV Range', 'Power Solutions', 'Networking']
  }, [products])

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
    `relative whitespace-nowrap rounded-full px-2.5 py-2 text-xs font-bold transition-all duration-200 2xl:px-3 2xl:text-sm ${
      isActive
        ? 'bg-red-600 text-white shadow-md shadow-red-900/20'
        : 'text-slate-700 hover:bg-red-50 hover:text-red-600'
    }`

  const mobileNavLinkClass = ({ isActive }) =>
    `flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold transition-all duration-200 ${
      isActive
        ? 'bg-red-600 text-white shadow-md'
        : 'bg-slate-50 text-slate-700 hover:bg-red-50 hover:text-red-600'
    }`

  return (
    <>
      {/* Top Banner with dynamic rotating announcement */}
      <div className="border-b border-slate-200 bg-slate-100/95 text-slate-700">
        <div className="container-main flex items-center justify-between py-2 text-xs">
          <div className="flex items-center gap-5">
            <a
              href="tel:8006033345"
              className="inline-flex items-center gap-1.5 text-slate-600 transition hover:text-red-600"
            >
              <PhoneCall size={13} className="text-red-600" />
              <span className="font-semibold">+91 80060 33345</span>
            </a>
            <a
              href="mailto:Support@itsaathi.com"
              className="hidden sm:inline-flex items-center gap-1.5 text-slate-600 transition hover:text-red-600"
            >
              <Mail size={13} className="text-red-600" />
              <span className="font-semibold">Support@itsaathi.com</span>
            </a>
          </div>

          {/* Rotating Live Announcement */}
          <div className="hidden md:flex items-center gap-2 overflow-hidden max-w-md lg:max-w-lg">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
            <div key={announcementIdx} className="text-slate-800 font-semibold truncate animate-fade-in text-xs" aria-live="polite">
              {announcements[announcementIdx % announcements.length]}
            </div>
          </div>

          {/* Top Quick Links */}
          <div className="hidden items-center gap-4 text-slate-600 sm:flex">
            <Link to="/shop" className="hover:text-red-600 font-medium transition flex items-center gap-1">
              <ShoppingCart size={13} className="text-red-600" />
              <span>Shop Products</span>
            </Link>
            <span className="h-3 w-px bg-slate-300" />
            <Link to="/account" className="hover:text-red-600 font-medium transition flex items-center gap-1">
              <User size={13} />
              <span>Account / Orders</span>
            </Link>
            <span className="h-3 w-px bg-slate-300" />
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          isScrolled
            ? 'border-slate-200/90 bg-white/95 shadow-[0_10px_30px_rgba(15,23,42,0.06)] backdrop-blur-xl'
            : 'border-slate-200/80 bg-white/90 backdrop-blur-md'
        }`}
      >
        <div className="container-main flex min-h-16 items-center justify-between gap-2 sm:min-h-20 sm:gap-3">
          {/* Logo Branding */}
          <Link to="/" className="group flex min-w-0 shrink-0 items-center" title="IT SAATHI Home">
            <Logo
              variant="horizontal"
              size="sm"
              taglineClassName="hidden min-[1400px]:block"
              className="max-w-[120px] min-[1400px]:max-w-[330px]"
            />
          </Link>

          {/* Desktop Navigation Links */}
          <nav aria-label="Main navigation" className="hidden shrink-0 items-center gap-0.5 min-[1400px]:flex">
            {navItems.map((item) => (
              item.to === '/shop' ? (
                <div key={item.name} className="group relative">
                  <NavLink to={item.to} className={navLinkClass}>
                    <span className="flex items-center gap-1">
                      {item.desktopName || item.name}
                      <ChevronRight size={12} className="rotate-90" />
                      {item.badge && (
                        <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                          {item.badge}
                        </span>
                      )}
                    </span>
                  </NavLink>
                  <div className="invisible absolute left-0 top-full z-50 mt-2 w-60 translate-y-1 rounded-2xl border border-slate-200 bg-white p-2 opacity-0 shadow-xl transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                    {productCategories.map((category) => (
                      <Link
                        key={category}
                        to={`/shop?category=${encodeURIComponent(category)}`}
                        className="block rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-700"
                      >
                        {category}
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
            <div ref={searchRef} className="relative">
              <div className="relative hidden w-36 min-[900px]:block min-[1400px]:w-40 2xl:w-56">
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
                    className="w-full rounded-full border border-slate-300 bg-slate-50/80 py-2 pl-9 pr-4 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none transition focus:border-red-600 focus:bg-white focus:ring-2 focus:ring-red-100"
                  />
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                </form>
              </div>

              {/* Mobile Search Trigger Icon */}
              <button
                onClick={() => setSearchOpen((prev) => !prev)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:text-red-600 min-[900px]:hidden"
                aria-label="Search"
              >
                <Search size={18} />
              </button>

              {/* Autocomplete Dropdown Popup */}
              {searchOpen && (
                <div className="absolute right-0 top-12 z-50 w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-pop-in">
                  {/* Mobile Search input inside popup */}
                  <div className="p-3 border-b border-slate-100 md:hidden">
                    <form onSubmit={handleSearchSubmit}>
                      <div className="relative">
                        <input
                          type="text"
                          autoFocus
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search CCTV, adapters, cables..."
                          className="w-full rounded-xl border border-slate-300 py-2 pl-8 pr-3 text-xs font-semibold text-slate-900 outline-none focus:border-red-600"
                        />
                        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      </div>
                    </form>
                  </div>

                  {/* Results preview */}
                  {searchQuery.trim() ? (
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {searchResults.length > 0 ? (
                        <>
                          <div className="px-4 py-2 bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider flex justify-between">
                            <span>Matching Products</span>
                            <span>{searchResults.length} items found</span>
                          </div>
                          {searchResults.map((p) => {
                            const img = productImages[p.slug]
                            return (
                              <Link
                                key={p.slug}
                                to={`/product/${p.slug}`}
                                onClick={() => setSearchOpen(false)}
                                className="flex items-center gap-3 p-3 hover:bg-red-50/60 transition group"
                              >
                                <div className="h-11 w-11 shrink-0 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center overflow-hidden">
                                  {img ? (
                                    <img src={img} alt={p.name} className="h-full w-full object-contain" />
                                  ) : (
                                    <span className="text-[9px] font-bold text-red-600">IT</span>
                                  )}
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
                    <div className="p-4 space-y-3">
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
              className="relative inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-rose-400 hover:text-rose-600 hover:scale-105 active:scale-95 shadow-sm"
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
              className="relative inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-2.5 text-xs font-bold text-white shadow-md shadow-red-600/15 transition hover:bg-red-700 hover:shadow-lg hover:shadow-red-600/25 active:scale-95 sm:gap-2 sm:px-4 sm:text-sm"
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-red-600 hover:text-red-600 min-[1400px]:hidden"
              aria-label="Toggle menu"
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
          className={`overflow-hidden border-t border-slate-200 bg-white transition-all duration-300 min-[1400px]:hidden ${
            menuOpen ? 'max-h-[calc(100vh-5rem)] overflow-y-auto opacity-100' : 'max-h-0 opacity-0'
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
              <NavLink to="/account" className={mobileNavLinkClass}>
                <span>My Account & Orders</span>
                <ChevronRight size={16} />
              </NavLink>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200 pt-4">
              <a
                href="tel:8006033345"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:border-red-600 hover:text-red-600"
              >
                <PhoneCall size={14} /> Call Support
              </a>
              <a
                href="https://wa.me/918006033345"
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
