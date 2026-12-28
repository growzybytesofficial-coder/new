import { createContext, useContext, useEffect, useState } from 'react'
import { apiFetch } from '../utils/api.js'

const StoreContentContext = createContext({ content: null, error: '' })

export function StoreContentProvider({ children }) {
  const [content, setContent] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let isCurrent = true
    let inFlight = false
    let hasLoadedContent = false
    const loadContent = async () => {
      if (inFlight) return
      inFlight = true
      try {
        const response = await apiFetch('/api/store/content', { cache: 'no-store' })
        const payload = await response.json()
        if (!response.ok || !payload.success || !payload.content) {
          throw new Error(payload.message || `Store content request failed (${response.status})`)
        }
        if (isCurrent) {
          setContent(payload.content)
          setError('')
          hasLoadedContent = true
        }
      } catch (requestError) {
        console.error('Unable to load public store content:', requestError)
        if (isCurrent && !hasLoadedContent) setError('Store content is temporarily unavailable.')
      } finally {
        inFlight = false
      }
    }

    loadContent()
    const refresh = () => { if (!document.hidden) loadContent() }
    const refreshTimer = window.setInterval(refresh, 5000)
    window.addEventListener('focus', refresh)
    window.addEventListener('online', refresh)

    return () => {
      isCurrent = false
      window.clearInterval(refreshTimer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [])

  return (
    <StoreContentContext.Provider value={{ content, error }}>
      {children}
    </StoreContentContext.Provider>
  )
}

export const useStoreContent = () => useContext(StoreContentContext)

export function useStoreContact() {
  const { content } = useStoreContent()
  const settings = content?.settings || {}
  const phone = settings.storePhone?.trim() || '+91 80060 33345'
  const email = settings.storeEmail?.trim() || 'Support@itsaathi.com'
  const digits = (settings.whatsappNumber || phone).replace(/[^0-9]/g, '')
  const whatsapp = digits.length === 10 ? '91' + digits : digits
  return { phone, email, whatsapp, tel: 'tel:' + phone.replace(/[^+0-9]/g, ''), mail: 'mailto:' + email, settings }
}
