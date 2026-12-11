import React from 'react'
import logoImage from '../assets/logo.jpeg'

export default function Logo({
  variant = 'horizontal',
  size = 'md',
  showTagline = true,
  className = '',
  isDarkBg = false,
  id = 'it-saathi-logo'
}) {
  const heightMap = {
    xs: 'h-8',
    sm: 'h-10',
    md: 'h-12',
    lg: 'h-16',
    xl: 'h-20',
    hero: 'h-24 sm:h-28',
    invoice: 'h-14',
  }

  const selectedHeight = heightMap[size] || size
  const isFill = size === 'fill'
  const logoClass = `${isFill ? 'h-full w-full' : `${selectedHeight} w-auto max-w-full`} object-contain transition-transform duration-300 hover:scale-[1.02]`
  const logoAlt = 'IT SAATHI - Complete IT Accessories Partner'

  if (variant === 'emblem') {
    return (
      <div
        id={id}
        className={`inline-flex items-center justify-center shrink-0 overflow-hidden rounded-2xl ${selectedHeight} aspect-square ${
          isDarkBg
            ? 'bg-slate-900 border border-slate-700/80 shadow-md'
            : 'bg-white border border-slate-200/80 shadow-sm'
        } ${className}`}
      >
        <img src={logoImage} alt={logoAlt} className={`${logoClass} p-1.5`} />
      </div>
    )
  }

  if (variant === 'full') {
    return (
      <div id={id} className={`inline-flex flex-col items-center select-none ${className}`}>
        <img src={logoImage} alt={logoAlt} className={logoClass} />
      </div>
    )
  }

  return (
      <div id={id} className={`inline-flex items-center select-none ${isFill ? 'h-full w-full' : ''} ${className}`}>
      <img src={logoImage} alt={logoAlt} className={logoClass} />
    </div>
  )
}
