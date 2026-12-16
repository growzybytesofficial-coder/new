import { useState, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { ArrowUp, MessageSquare, PhoneCall } from 'lucide-react'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import CartDrawer from './CartDrawer.jsx'
import MobileBottomBar from './MobileBottomBar.jsx'
import SiteBannerCarousel from './SiteBannerCarousel.jsx'

export default function Layout() {
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      const scrollableHeight =
        document.documentElement.scrollHeight - window.innerHeight
      const progress = scrollableHeight > 0
        ? Math.min((window.scrollY / scrollableHeight) * 100, 100)
        : 0

      setShowScrollTop(window.scrollY > 400)
      setScrollProgress(progress)
    }

    window.addEventListener('scroll', handleScroll)
    window.addEventListener('resize', handleScroll)
    handleScroll()

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [])

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 selection:bg-red-500 selection:text-white pb-16 sm:pb-0">
      {/* Background ambient lighting */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-red-200/40 blur-[120px]" />
        <div className="absolute right-0 top-1/4 h-[420px] w-[420px] rounded-full bg-amber-100/40 blur-[140px]" />
        <div className="absolute bottom-10 left-1/3 h-[500px] w-[500px] rounded-full bg-slate-200/50 blur-[160px]" />
      </div>

      <Navbar />
      <SiteBannerCarousel />

      <main className="relative z-10">
        <div className="mx-auto min-h-[70vh]">
          <Outlet />
        </div>
      </main>

      <div className="relative mt-16">
        <div className="mx-auto h-px w-full max-w-7xl bg-gradient-to-r from-transparent via-red-300/80 to-transparent" />
        <Footer />
      </div>

      {/* Global Slide-Out Cart Drawer */}
      <CartDrawer />

      {/* Mobile Sticky Bottom Navigation Bar */}
      <MobileBottomBar />

      {/* Floating Actions (WhatsApp Chat & Scroll to Top) */}
      <div className="fixed bottom-20 sm:bottom-6 left-6 z-40 flex flex-col gap-2.5">
        <a
          href="https://wa.me/918006033345?text=Hello%20IT%20SAATHI%2C%20I%20have%20an%20inquiry%20regarding%20hardware%20products."
          target="_blank"
          rel="noreferrer"
          className="group flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-black text-white shadow-xl shadow-emerald-950/20 transition-all duration-300 hover:bg-emerald-500 hover:scale-105 active:scale-95"
          title="Chat on WhatsApp"
        >
          <MessageSquare size={18} className="animate-bounce" />
          <span className="hidden sm:inline">WhatsApp Helpdesk</span>
        </a>
      </div>

      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          className="group fixed bottom-[calc(5rem_+_env(safe-area-inset-bottom))] sm:bottom-6 right-3 sm:right-6 z-40 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-red-500 to-red-700 text-white shadow-xl shadow-red-900/30 transition-[width,transform,box-shadow] duration-300 ease-out hover:scale-105 hover:shadow-2xl hover:shadow-red-900/40 active:scale-95 animate-pop-in cursor-pointer motion-reduce:transition-none motion-reduce:animate-none sm:hover:w-36 sm:focus-visible:w-36"
          aria-label="Scroll to top"
        >
          <svg
            className="absolute right-0 top-0 h-12 w-12 -rotate-90"
            viewBox="0 0 48 48"
            aria-hidden="true"
          >
            <circle
              cx="24"
              cy="24"
              r="21.5"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeWidth="2"
            />
            <circle
              cx="24"
              cy="24"
              r="21.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray={135.1}
              strokeDashoffset={135.1 * (1 - scrollProgress / 100)}
              strokeLinecap="round"
              className="transition-[stroke-dashoffset] duration-150 motion-reduce:transition-none"
            />
          </svg>
          <ArrowUp
            size={20}
            className="absolute right-[14px] top-[14px] transition-transform duration-200 group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:transform-none"
          />
          <span className="pointer-events-none absolute right-14 hidden whitespace-nowrap text-xs font-bold opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 sm:block sm:translate-x-1">
            Back to top
          </span>
        </button>
      )}
    </div>
  )
}

