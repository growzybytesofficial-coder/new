import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  ChevronRight,
  Mail,
  Menu,
  PhoneCall,
  Search,
  ShoppingCart,
  X,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import Logo from './Logo'

const navItems = [
  { name: 'Home', to: '/' },
  { name: 'Shop', to: '/shop' },
  { name: 'About', to: '/about' },
  { name: 'Contact', to: '/contact' },
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const { cartCount } = useCart()
  const location = useLocation()

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        document.getElementById('mobile-menu-toggle')?.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  useEffect(() => {
    const closeMenuOnDesktop = () => {
      if (window.innerWidth >= 1024) setMenuOpen(false)
    }

    window.addEventListener('resize', closeMenuOnDesktop)
    return () => window.removeEventListener('resize', closeMenuOnDesktop)
  }, [])

  const navLinkClass = ({ isActive }) =>
    [
      'relative rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300',
      isActive
        ? 'bg-red-50 text-red-700'
        : 'text-slate-700 hover:bg-slate-100 hover:text-red-600',
    ].join(' ')

  const mobileNavLinkClass = ({ isActive }) =>
    [
      'flex items-center justify-between rounded-2xl border px-4 py-3.5 text-sm font-semibold transition-all duration-300',
      isActive
        ? 'border-red-200 bg-red-50 text-red-700 shadow-sm'
        : 'border-transparent bg-slate-50 text-slate-700 hover:border-red-100 hover:bg-red-50 hover:text-red-600',
    ].join(' ')

  return (
    <>
      <div className="hidden border-b border-slate-200 bg-slate-950 text-white lg:block">
        <div className="container-main flex items-center justify-between py-2 text-xs">
          <div className="flex items-center gap-6">
            <a
              href="tel:8006033345"
              className="inline-flex items-center gap-2 text-white/80 transition hover:text-white"
            >
              <PhoneCall size={14} />
              80060 33345
            </a>

            <a
              href="mailto:Support@itsaathi.com"
              className="inline-flex items-center gap-2 text-white/80 transition hover:text-white"
            >
              <Mail size={14} />
              Support@itsaathi.com
            </a>
          </div>

          <p className="text-white/70">Smart Tech, Trusted Service</p>
        </div>
      </div>

      <header
        className={`sticky top-0 z-50 border-b transition-all duration-300 ${
          isScrolled
            ? 'border-slate-200 bg-white/95 shadow-lg backdrop-blur-xl'
            : 'border-slate-200/80 bg-white/90 backdrop-blur-md'
        }`}
      >
        <div
          className={`container-main relative z-50 flex items-center justify-between gap-4 transition-[height] duration-300 ${
            isScrolled ? 'h-16' : 'h-20'
          }`}
        >
          <Link to="/" className="group flex items-center gap-3 shrink-0">
            <Logo
              variant="horizontal"
              size={isScrolled ? 'sm' : 'md'}
              className="max-w-[220px]"
            />
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-2 lg:flex">
            {navItems.map((item) => (
              <NavLink key={item.name} to={item.to} className={navLinkClass}>
                {item.name}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-red-600 hover:text-red-600"
            >
              <Search size={16} />
              Search
            </Link>

            <a
              href="tel:8006033345"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-red-600 hover:text-red-600"
            >
              <PhoneCall size={16} />
              Call Now
            </a>

            <Link
              to="/shop"
              className="relative inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600"
            >
              <ShoppingCart size={17} />
              Cart
              <span className="inline-flex min-w-[24px] items-center justify-center rounded-full bg-white px-1.5 py-0.5 text-xs font-bold text-red-600">
                {cartCount}
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <Link
              to="/shop"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700"
              aria-label="Go to shop"
            >
              <ShoppingCart size={18} />
              <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-red-600 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              id="mobile-menu-toggle"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation menu"
          tabIndex={-1}
          className={`fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
            menuOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        />

        <div
          id="mobile-navigation"
          aria-label="Mobile navigation"
          aria-hidden={!menuOpen}
          className={`absolute inset-x-0 top-full z-50 overflow-y-auto border-t border-slate-200 bg-white shadow-2xl transition-[max-height,opacity,transform] duration-300 ease-out lg:hidden ${
            menuOpen
              ? 'max-h-[calc(100dvh-4rem)] translate-y-0 opacity-100'
              : 'pointer-events-none max-h-0 -translate-y-2 opacity-0'
          }`}
        >
          <div className="container-main py-4">
            <nav aria-label="Mobile navigation links" className="grid gap-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.to}
                  className={mobileNavLinkClass}
                  tabIndex={menuOpen ? undefined : -1}
                >
                  <span>{item.name}</span>
                  <ChevronRight size={16} />
                </NavLink>
              ))}
            </nav>

            <div className="mt-4 grid gap-2 border-t border-slate-200 pt-4">
              <Link
                to="/shop"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-600"
                tabIndex={menuOpen ? undefined : -1}
              >
                <Search size={16} />
                Browse Products
              </Link>

              <a
                href="tel:8006033345"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-red-600 hover:text-red-600"
                tabIndex={menuOpen ? undefined : -1}
              >
                <PhoneCall size={16} />
                80060 33345
              </a>

              <a
                href="mailto:Support@itsaathi.com"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-red-600 hover:text-red-600"
                tabIndex={menuOpen ? undefined : -1}
              >
                <Mail size={16} />
                Email Support
              </a>
            </div>

            <p className="mt-4 text-center text-xs font-medium text-slate-500">
              Smart Tech, Trusted Service
            </p>
          </div>
        </div>
      </header>
    </>
  )
}