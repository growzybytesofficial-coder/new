import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import { useStoreContent } from '../context/StoreContentContext.jsx'

const bannerLink = (link) => {
  const value = String(link || '').trim()
  if (!value) return null
  if (value.startsWith('/') && !value.startsWith('//')) return { to: value }
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || url.protocol === 'http:') return { href: url.toString() }
  } catch {
    return null
  }
  return null
}

export default function SiteBannerCarousel() {
  const { content } = useStoreContent()
  const banners = (Array.isArray(content?.banners) ? content.banners : [])
    .slice()
    .sort((a, b) => Number(a.priority || 0) - Number(b.priority || 0))
  const touch = useRef(null)
  const swiped = useRef(false)
  function finishSwipe(event) {
    const start = touch.current
    touch.current = null
    if (!start || event.touches.length || banners.length < 2) return
    const end = event.changedTouches[0]
    const dx = end.clientX - start.clientX
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(end.clientY - start.clientY) * 1.5) return
    swiped.current = true
    setActiveIndex(i => (i + (dx < 0 ? 1 : -1) + banners.length) % banners.length)
  }
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (activeIndex >= banners.length) setActiveIndex(0)
  }, [activeIndex, banners.length])

  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stop = () => { if (media.matches) setPaused(true) }
    media.addEventListener('change', stop)
    return () => media.removeEventListener('change', stop)
  }, [])
  useEffect(() => {
    if (paused || focused || banners.length < 2) return undefined
    const timer = setInterval(() => {
      setActiveIndex((index) => (index + 1) % banners.length)
    }, 7000)
    return () => clearInterval(timer)
  }, [banners.length, paused, focused, activeIndex])

  if (!banners.length) return null

  const banner = banners[activeIndex] || banners[0]
  const destination = bannerLink(banner.link)
  // Existing branded artwork includes a headline on its left half.
  const branded = banner.image?.includes('/itsaathi/banners/')
  const contentBlock = (
    <div className="spotlight-inner container-main">
      <div key={banner.id || activeIndex} className="spotlight-copy">
        <div className="spotlight-label"><i /> IT SAATHI &nbsp; / &nbsp; FEATURED</div>
        <h2>{banner.title}</h2>
        {banner.description && (
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/90 sm:text-base">
            {banner.description}
          </p>
        )}
        {destination && (
          <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-black text-slate-900 shadow-lg">
            Explore now <ArrowRight size={15} />
          </span>
        )}
      </div>
    </div>
  )

  return (
    <section
      aria-label="Featured banners"
      onPointerDown={() => { swiped.current = false }}
      onTouchStart={event => {
        swiped.current = false
        touch.current = event.touches.length === 1 ? event.touches[0] : null
      }}
      onTouchEnd={finishSwipe}
      onTouchCancel={() => { touch.current = null }}
      onClickCapture={event => {
        if (swiped.current && event.detail) {
          event.preventDefault()
          event.stopPropagation()
        }
        swiped.current = false
      }}
      className="store-spotlight"
      onFocusCapture={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlurCapture={() => setFocused(false)}
    >
      <div className={branded ? 'spotlight-art spotlight-branded' : 'spotlight-art'} aria-hidden="true">
        {banner.image && <img key={banner.image} src={banner.image} alt="" fetchPriority="high" />}
      </div>
      <div className="spotlight-lines" aria-hidden="true" />
      {destination?.to ? (
        <Link to={destination.to} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
          {contentBlock}
        </Link>
      ) : destination?.href ? (
        <a href={destination.href} target="_blank" rel="noreferrer" className="block">
          {contentBlock}
        </a>
      ) : contentBlock}

      {banners.length > 1 && (
        <div className="spotlight-controls container-main">
          <button type="button" aria-label="Previous banner"
            onClick={() => setActiveIndex((activeIndex + banners.length - 1) % banners.length)}>
            <ArrowLeft size={16} />
          </button>
          <div className="spotlight-pages">
            {banners.map((item, index) => (
              <button key={item.id || index} type="button" aria-label={`Show banner ${index + 1}`}
                aria-current={index === activeIndex} onClick={() => setActiveIndex(index)}>
                <span />
              </button>
            ))}
          </div>
          <button type="button" aria-label="Next banner"
            onClick={() => setActiveIndex((activeIndex + 1) % banners.length)}>
            <ArrowRight size={16} />
          </button>
          <button type="button" aria-label={paused ? 'Play banners' : 'Pause banners'}
            onClick={() => setPaused(!paused)}>
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
        </div>
      )}
    </section>
  )
}
