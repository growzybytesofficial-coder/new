import { useId, useRef } from 'react'
import { Download, Share, SquarePlus, Smartphone, X } from 'lucide-react'

const buttonStyle = 'inline-flex items-center justify-center gap-3 rounded-xl bg-red-600 px-5 py-3 text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-offset-4'

function AppleInstall({ device }) {
  const dialog = useRef(null)
  const title = useId()
  return (
    <>
      <button type="button" className={buttonStyle} aria-haspopup="dialog"
        onClick={() => dialog.current.showModal()}>
        <Smartphone size={20} aria-hidden="true" />
        <span className="text-left">
          <span className="block text-sm font-bold">Install on {device}</span>
          <span className="block text-xs">Add to Home Screen</span>
        </span>
      </button>
      <dialog ref={dialog} aria-labelledby={title}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[min(23rem,92vw)] overflow-auto rounded-3xl bg-white p-6 text-left text-sm font-normal normal-case tracking-normal text-slate-800 shadow-xl backdrop:bg-slate-950/60"
        onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }}>
        <div className="flex items-center gap-3">
          <img src="/apple-touch-icon.png" alt="" className="size-12 rounded-xl border border-slate-200" />
          <h2 id={title} className="flex-1 text-lg font-bold">Install IT Saathi</h2>
          <button type="button" aria-label="Close installation guide" className="rounded-full bg-slate-100 p-2.5"
            onClick={() => dialog.current.close()}><X size={20} /></button>
        </div>
        <ol className="my-5 list-decimal space-y-3 pl-5 leading-6 marker:font-bold marker:text-red-600">
          <li>Open this website in <strong>Safari</strong> on your {device}.</li>
          <li>Tap <Share className="inline text-blue-600" aria-hidden="true" size={18} /> <strong>Share</strong>. If hidden, open the page menu first.</li>
          <li>Scroll down and tap <SquarePlus className="inline" aria-hidden="true" size={17} /> <strong>Add to Home Screen</strong>.</li>
          <li>Turn on <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.</li>
        </ol>
        <p className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">Open IT Saathi from your Home Screen. An internet connection is required.</p>
      </dialog>
    </>
  )
}

export default function DownloadApp() {
  if (import.meta.env.VITE_NATIVE_APP === 'true') return null
  const ipad = /iPad/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (ipad || /iPhone|iPod/i.test(navigator.userAgent)) {
    if (navigator.standalone || window.matchMedia('(display-mode: standalone)').matches) return null
    return <AppleInstall device={ipad ? 'iPad' : 'iPhone'} />
  }
  if (import.meta.env.VITE_SHOW_APK_DOWNLOAD !== 'true') return null
  return (
    <a href="/downloads/IT-Saathi.apk" download="IT-Saathi.apk"
      className={buttonStyle}>
      <Download size={20} aria-hidden="true" />
      <span className="text-left leading-tight">
        <span className="block text-sm font-bold">Download App</span>
        <span className="block text-xs">Android APK</span>
      </span>
    </a>
  )
}
