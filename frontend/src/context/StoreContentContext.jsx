import { createContext, useContext, useEffect, useState } from 'react'
import { apiFetch } from '../utils/api.js'

const StoreContentContext = createContext({ content: null, error: '' })

export function StoreContentProvider({ children }) {
  const [content, setContent] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let isCurrent = true
    apiFetch('/api/store/content')
      .then(async (response) => {
        const payload = await response.json()
        if (!response.ok || !payload.success || !payload.content) {
          throw new Error(payload.message || `Store content request failed (${response.status})`)
        }
        if (isCurrent) setContent(payload.content)
      })
      .catch((requestError) => {
        console.error('Unable to load public store content:', requestError)
        if (isCurrent) setError('Store content is temporarily unavailable.')
      })

    return () => { isCurrent = false }
  }, [])

  return (
    <StoreContentContext.Provider value={{ content, error }}>
      {children}
    </StoreContentContext.Provider>
  )
}

export const useStoreContent = () => useContext(StoreContentContext)
