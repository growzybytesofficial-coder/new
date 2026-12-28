import { createContext, useContext, useState, useCallback } from 'react'
import { CheckCircle2, AlertCircle, Info, X, ShoppingBag, Heart } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback(({ title, message, type = 'success', duration = 3500, action }) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9)
    setToasts((prev) => [...prev, { id, title, message, type, duration, action }])

    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, duration)
    }
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      {/* Toast Notification Container */}
      <div className="fixed bottom-[calc(8.5rem_+_env(safe-area-inset-bottom))] right-0 sm:bottom-5 sm:right-5 z-50 flex flex-col gap-3 max-w-sm w-full px-4 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl p-4 shadow-xl border backdrop-blur-md transition-all duration-300 animate-slide-up ${
              toast.type === 'success'
                ? 'bg-white text-slate-900 border-emerald-500/40 shadow-slate-900/10'
                : toast.type === 'error'
                ? 'bg-white text-slate-900 border-red-500/50 shadow-slate-900/10'
                : toast.type === 'wishlist'
                ? 'bg-white text-slate-900 border-rose-500/40 shadow-slate-900/10'
                : 'bg-white text-slate-900 border-slate-200 shadow-slate-900/10'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && <CheckCircle2 className="text-emerald-600" size={20} />}
              {toast.type === 'error' && <AlertCircle className="text-red-600" size={20} />}
              {toast.type === 'wishlist' && <Heart className="text-rose-600 fill-rose-600" size={20} />}
              {toast.type === 'info' && <Info className="text-blue-600" size={20} />}
            </div>
            <div className="flex-1 min-w-0">
              {toast.title && <h4 className="text-sm font-bold text-slate-900 leading-snug">{toast.title}</h4>}
              {toast.message && <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.message}</p>}
              {toast.action && (
                <div className="mt-2">
                  <button
                    onClick={() => {
                      toast.action.onClick?.()
                      removeToast(toast.id)
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 underline underline-offset-2"
                  >
                    {toast.action.label}
                  </button>
                </div>
              )}
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="shrink-0 text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return context
}
