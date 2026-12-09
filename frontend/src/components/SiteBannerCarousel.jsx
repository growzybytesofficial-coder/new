import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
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
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (activeIndex >= banners.length) setActiveIndex(0)
  }, [activeIndex, banners.length])

  useEffect(() => {
    if (banners.length < 2) return undefined
    const timer = setInterval(() => {
      setActiveIndex((index) => (index + 1) % banners.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [banners.length])

  if (!banners.length) return null

  const banner = banners[activeIndex]
  const destination = bannerLink(banner.link)
  const contentBlock = (
    <div className="relative z-10 mx-auto flex min-h-[280px] max-w-7xl items-center px-6 py-12 sm:min-h-[360px] sm:px-10 lg:min-h-[420px] lg:px-16">
      <div className="max-w-2xl text-white">
        <span className="inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] backdrop-blur">
          IT SAATHI • Featured
        </span>
        <h2 className="mt-4 text-3xl font-black leading-tight drop-shadow sm:text-5xl">
          {banner.title}
        </h2>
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
      className="relative isolate overflow-hidden bg-slate-950"
    >
      {banner.image && (
        <img
          key={banner.image}
          src={banner.image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-slate-950/20" />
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
        <>
          <button
            type="button"
            aria-label="Previous banner"
            onClick={() => setActiveIndex((index) => (index - 1 + banners.length) % banners.length)}
            className="absolute left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/35 sm:left-6"
          >
            <ArrowLeft size={17} />
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={() => setActiveIndex((index) => (index + 1) % banners.length)}
            className="absolute right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/35 sm:right-6"
          >
            <ArrowRight size={17} />
          </button>
          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-2">
            {banners.map((item, index) => (
              <button
                key={item.id || index}
                type="button"
                aria-label={`Show banner ${index + 1}`}
                aria-current={index === activeIndex}
                onClick={() => setActiveIndex(index)}
                className={`h-2 rounded-full transition-all ${index === activeIndex ? 'w-7 bg-white' : 'w-2 bg-white/60'}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
