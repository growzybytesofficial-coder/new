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
        const response = await apiFetch('/api/store/content')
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
    const refreshTimer = window.setInterval(loadContent, 5000)

    return () => {
      isCurrent = false
      window.clearInterval(refreshTimer)
    }
  }, [])

  return (
    <StoreContentContext.Provider value={{ content, error }}>
      {children}
    </StoreContentContext.Provider>
  )
}

export const useStoreContent = () => useContext(StoreContentContext)
