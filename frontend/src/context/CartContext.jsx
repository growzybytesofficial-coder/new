import { stockIssue } from '../../../shared/cartStock.mjs'
import { createContext, useContext, useMemo, useState, useEffect } from 'react'
import { subscribeToCatalogChanges } from '../data/liveProducts'
import { calculateBulkPricing } from '../utils/bulkPricing'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('itsaathi_cart')
      const items = saved ? JSON.parse(saved) : []
      return Array.isArray(items) ? items.map(item => {
        const qty = Number(item.qty)
        const baseUnitPrice = Number(item.baseUnitPrice ?? item.price)
        return { ...item, qty, baseUnitPrice, price: calculateBulkPricing(item, qty, baseUnitPrice).unitPrice }
      }) : []
    } catch {
      return []
    }
  })
  const [stockStatus, setStockStatus] = useState('loading')
  const [catalog, setCatalog] = useState([])
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem('itsaathi_cart', JSON.stringify(cartItems))
    } catch (e) {
      console.error('Failed to save cart', e)
    }
  }, [cartItems])

  useEffect(() => subscribeToCatalogChanges((products) => {
    setCatalog(products)
    setStockStatus('ready')
    const productsById = new Map(products.filter(p => p.id != null).map(p => [String(p.id), p]))
    const productsBySlug = new Map(products.map((product) => [product.slug, product]))
    setCartItems((previous) => {
      let changed = false
      const updated = previous.map((item) => {
        const product = productsById.get(String(item.id)) || productsBySlug.get(item.slug)
        if (!product) {
          if (item.unlisted) return item
          changed = true
          return { ...item, unlisted: true }
        }
        const baseUnitPrice = Number(product.price)
        const previousBasePrice = Number(item.baseUnitPrice ?? item.price)
        const pricingChanged = JSON.stringify(product.bulkPricing ?? null) !==
          JSON.stringify(item.bulkPricing ?? null)
        const nextPrice = calculateBulkPricing(product, item.qty, baseUnitPrice).unitPrice
        const priceChanged = Number(item.price) !== nextPrice
        if (!item.unlisted && item.slug === product.slug && item.image === product.image &&
          item.catalogImage === product.catalogImage && item.imageRemoved === product.imageRemoved && item.stock === product.stock &&
          item.isActive === product.isActive && item.name === product.name && item.sku === product.sku &&
          baseUnitPrice === previousBasePrice && !pricingChanged && !priceChanged &&
          Number.isFinite(Number(item.baseUnitPrice))) return item
        changed = true
        const refreshedItem = { ...item, ...product, unlisted: false, qty: Number(item.qty), baseUnitPrice }
        return {
          ...refreshedItem,
          price: nextPrice,
        }
      })
      return changed ? updated : previous
    })
  }, { requireLive: true, onError: () => setStockStatus('error') }), [])

  const { availableItems, unavailableItems } = useMemo(() => {
    const availableItems = []
    const unavailableItems = []
    for (const item of cartItems) {
      const reason = stockIssue(item.unlisted ? null : item, Number(item.qty))
      if (reason) unavailableItems.push({ ...item, reason })
      else availableItems.push({
        ...item,
        ...calculateBulkPricing(item, item.qty, item.baseUnitPrice ?? item.price),
      })
    }
    return { availableItems, unavailableItems }
  }, [cartItems])

  const addToCart = (product, quantity = 1, openCartDrawer = false) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.slug === product.slug)
      const baseUnitPrice = Number(product.price)

      if (existing) {
        const qty = Number(existing.qty) + Number(quantity)
        const updatedItem = {
          ...existing,
          ...product,
          unlisted: false,
          qty,
          baseUnitPrice: Number.isFinite(baseUnitPrice)
            ? baseUnitPrice
            : Number(existing.baseUnitPrice ?? existing.price) || 0,
        }
        return prev.map((item) =>
          item.slug === product.slug
            ? {
              ...updatedItem,
              price: calculateBulkPricing(updatedItem, qty, updatedItem.baseUnitPrice).unitPrice,
            }
            : item
        )
      }

      const item = {
        ...product,
        qty: quantity,
        baseUnitPrice: Number.isFinite(baseUnitPrice) ? baseUnitPrice : Number(product.price) || 0,
      }
      return [...prev, {
        ...item,
        price: calculateBulkPricing(item, quantity, item.baseUnitPrice).unitPrice,
      }]
    })

    if (openCartDrawer) {
      setIsDrawerOpen(true)
    }
  }

  const removeFromCart = (slug) => {
    setCartItems((prev) => prev.filter((item) => item.slug !== slug))
  }

  const updateQty = (slug, qty) => {
    if (qty <= 0) {
      removeFromCart(slug)
      return
    }
    setCartItems((prev) => prev.map((item) => {
      if (item.slug !== slug) return item
      const baseUnitPrice = Number(item.baseUnitPrice ?? item.price) || 0
      return {
        ...item,
        qty,
        baseUnitPrice,
        price: calculateBulkPricing(item, qty, baseUnitPrice).unitPrice,
      }
    }))
  }

  const removePurchased = (items) => {
    const ordered = new Map(items.map(item => [item.slug, Number(item.qty)]))
    setCartItems(current => current.flatMap(item => {
      if (!ordered.has(item.slug)) return [item]
      const qty = Number(item.qty) - ordered.get(item.slug)
      if (qty <= 0) return []
      return [{ ...item, qty, price: calculateBulkPricing(item, qty, item.baseUnitPrice).unitPrice }]
    }))
  }

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.qty, 0),
    [cartItems]
  )

  const subtotal = useMemo(
    () => availableItems.reduce((sum, item) => sum + Math.round(item.lineTotal * 100), 0) / 100,
    [availableItems]
  )

  return (
    <CartContext.Provider
      value={{
        cartItems,
        catalog,
        addToCart,
        removeFromCart,
        updateQty,
        removePurchased,
        availableItems,
        unavailableItems,
        stockStatus,
        cartCount,
        subtotal,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        toggleDrawer: () => setIsDrawerOpen((prev) => !prev),
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within CartProvider')
  }
  return context
}
