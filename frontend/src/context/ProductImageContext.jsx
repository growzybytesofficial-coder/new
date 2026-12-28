import { createContext, useContext, useState, useEffect } from 'react'
import { apiFetch } from '../utils/api.js'

const ProductImageContext = createContext(null)

export function ProductImageProvider({ children }) {
  const [productImages, setProductImages] = useState({})

  const fetchProductImages = async () => {
    try {
      const response = await apiFetch('/api/products/images')
      const data = await response.json()
      if (data.success && data.images) {
        setProductImages(data.images)
      }
    } catch (err) {
      console.error('Error fetching product images:', err)
    }
  }

  useEffect(() => {
    const refresh = () => { if (!document.hidden) fetchProductImages() }
    refresh()
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return (
    <ProductImageContext.Provider value={{ productImages, fetchProductImages }}>
      {children}
    </ProductImageContext.Provider>
  )
}

export function useProductImages() {
  const context = useContext(ProductImageContext)
  if (!context) {
    return { productImages: {}, fetchProductImages: () => {} }
  }
  return context;
}
