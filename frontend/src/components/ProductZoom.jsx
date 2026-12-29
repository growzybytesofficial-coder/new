import { useRef, useState } from 'react'
import { Minus, Plus, X, ZoomIn } from 'lucide-react'
import ProductPhoto from '../../../shared/ProductPhoto.jsx'

const initial = { scale: 1, x: 0, y: 0 }
const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n))

function gesture(points) {
  const [a, b = a] = points.values()
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) }
}

export default function ProductZoom({ product, images }) {
  const dialog = useRef(null)
  const stage = useRef(null)
  const pointers = useRef(new Map())
  const [src, setSrc] = useState('')
  const [view, setView] = useState(initial)

  function change(factor, from, to = from) {
    const box = stage.current.getBoundingClientRect()
    const image = stage.current.querySelector('img')
    const fit = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight)
    const origin = from || { x: box.left + box.width / 2, y: box.top + box.height / 2 }
    const target = to || origin
    setView(prev => {
      const scale = Math.min(5, Math.max(1, prev.scale * factor))
      const ratio = scale / prev.scale
      const x = target.x - origin.x + prev.x * ratio + (origin.x - box.left - box.width / 2) * (1 - ratio)
      const y = target.y - origin.y + prev.y * ratio + (origin.y - box.top - box.height / 2) * (1 - ratio)
      return {
        scale,
        x: clamp(x, Math.max(0, (image.naturalWidth * fit * scale - box.width) / 2)),
        y: clamp(y, Math.max(0, (image.naturalHeight * fit * scale - box.height) / 2)),
      }
    })
  }

  function track(e) {
    const points = pointers.current
    if (e.type === 'pointerdown') {
      if (points.size >= 2 || e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    } else if (e.type === 'pointermove' && points.has(e.pointerId)) {
      const before = gesture(points)
      points.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const after = gesture(points)
      change(before.distance ? after.distance / before.distance : 1, before, after)
    } else {
      points.delete(e.pointerId)
    }
  }

  return <>
    <button type="button" disabled={!src} aria-label="Zoom product image" aria-haspopup="dialog"
      className="w-full enabled:cursor-zoom-in" onClick={() => dialog.current.showModal()}>
      <ProductPhoto product={product} images={images} onLoad={e => setSrc(e.currentTarget.currentSrc)}
        onUnavailable={() => setSrc('')} className="max-h-80 w-full object-contain" />
      {src && <span className="absolute bottom-3 right-4 flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-xs font-bold shadow-sm"><ZoomIn size={16} /> Zoom</span>}
    </button>
    <dialog ref={dialog} aria-label="Product image viewer" className="photo-viewer"
      onClose={() => { pointers.current.clear(); setView(initial) }}>
      <header className="flex items-center justify-between gap-3 px-4">
        <strong className="truncate text-sm">{product.name}</strong>
        <button type="button" aria-label="Close image" onClick={() => dialog.current.close()}
          onTouchEnd={e => {
            if (e.touches.length) return
            const { clientX, clientY } = e.changedTouches[0]
            const rect = e.currentTarget.getBoundingClientRect()
            if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
              e.preventDefault()
              dialog.current.close()
            }
          }}><X /></button>
      </header>
      <div ref={stage} className="min-h-0 touch-none select-none overflow-hidden bg-white"
        style={{ cursor: view.scale > 1 ? 'grab' : 'zoom-in' }}
        onPointerDown={track} onPointerMove={track} onPointerUp={track} onPointerCancel={track} onLostPointerCapture={track}
        onDoubleClick={e => view.scale > 1 ? setView(initial) : change(2.5, { x: e.clientX, y: e.clientY })}
        onWheel={e => change(e.deltaY < 0 ? 1.15 : 1 / 1.15, { x: e.clientX, y: e.clientY })}>
        {src && <img src={src} alt={product.name} draggable={false} referrerPolicy="no-referrer"
          className="pointer-events-none h-full w-full object-contain"
          style={{ transform: 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.scale + ')' }} />}
      </div>
      <div className="flex items-center justify-center gap-4 py-3">
        <button type="button" aria-label="Zoom out" disabled={view.scale <= 1} onClick={() => change(1 / 1.5)}><Minus /></button>
        <button type="button" aria-label="Reset zoom" className="min-w-20 text-sm font-bold" onClick={() => setView(initial)}>{Math.round(view.scale * 100)}%</button>
        <button type="button" aria-label="Zoom in" disabled={view.scale >= 5} onClick={() => change(1.5)}><Plus /></button>
      </div>
    </dialog>
  </>
}
