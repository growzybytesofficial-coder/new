import { apiFetch } from '../utils/api.js'

export const PRODUCT_SYNC_STORAGE_KEY = 'itsaathi_catalog_products'
export const PRODUCT_SYNC_EVENT_NAME = 'itsaathi-catalog-sync'
export const PRODUCT_SYNC_SOURCE_KEY = 'itsaathi_catalog_source'
const PRODUCT_SYNC_TIMESTAMP_KEY = 'itsaathi_catalog_synced_at'
const SERVER_CACHE_TTL_MS = 30000

export const getFallbackProducts = () => []

const isLikelyProductArray = (value) => Array.isArray(value) && value.every((item) => item && typeof item === 'object')

const isLegacySeedCatalog = (products) => {
  if (!Array.isArray(products) || products.length === 0) return false

  const legacyMarkers = [
    '25 pin m/m cable',
    'adaptor 12 volt 1.5amp',
    'hikvision 2mp hd dome surveillance camera',
    'tp-link ac1200 dual band gigabit wi-fi router',
    'd-link cat6 utp copper solid lan cable',
    'scanner cable heavy',
    'usb to vga 3.0',
  ]

  return products.some((product) => {
    const name = String(product?.name || '').toLowerCase()
    return legacyMarkers.some((marker) => name.includes(marker))
  })
}

export const readCatalogProductsSync = () => {
  if (typeof window === 'undefined') return getFallbackProducts()

  try {
    const source = localStorage.getItem(PRODUCT_SYNC_SOURCE_KEY)
    const stored = localStorage.getItem(PRODUCT_SYNC_STORAGE_KEY) || localStorage.getItem('admin_products')

    if (stored) {
      const parsed = JSON.parse(stored)
      const products = isLikelyProductArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.products)
          ? parsed.products
          : null

      if (Array.isArray(products)) {
        if (!source && isLegacySeedCatalog(products)) {
          localStorage.removeItem(PRODUCT_SYNC_STORAGE_KEY)
          localStorage.removeItem('admin_products')
          localStorage.removeItem(PRODUCT_SYNC_SOURCE_KEY)
          return getFallbackProducts()
        }

        if (source === 'admin' || source === 'local' || source === 'server') return products
      }
    }

    if (!source) {
      localStorage.removeItem(PRODUCT_SYNC_STORAGE_KEY)
      localStorage.removeItem('admin_products')
      localStorage.removeItem(PRODUCT_SYNC_SOURCE_KEY)
    }
  } catch {
    localStorage.removeItem(PRODUCT_SYNC_STORAGE_KEY)
    localStorage.removeItem('admin_products')
    localStorage.removeItem(PRODUCT_SYNC_SOURCE_KEY)
  }

  return getFallbackProducts()
}

export const readCatalogProducts = async () => {
  const syncValue = readCatalogProductsSync()
  const source = localStorage.getItem(PRODUCT_SYNC_SOURCE_KEY)
  if (source === 'admin' || source === 'local') {
    if (syncValue.length) return syncValue
  }
  if (source === 'server' && localStorage.getItem(PRODUCT_SYNC_STORAGE_KEY) !== null) {
    const lastSyncedAt = Number(localStorage.getItem(PRODUCT_SYNC_TIMESTAMP_KEY))
    if (Number.isFinite(lastSyncedAt) && Date.now() - lastSyncedAt < SERVER_CACHE_TTL_MS) {
      return syncValue
    }
  }

  try {
    const fetchPage = async (page) => {
      const response = await apiFetch(`/api/products?limit=200&page=${page}`)
      if (!response.ok) {
        throw new Error(`Product API request failed with status ${response.status}`)
      }
      const payload = await response.json()
      if (!Array.isArray(payload?.products)) {
        throw new Error('Product API returned an invalid response')
      }
      return payload
    }

    const firstPage = await fetchPage(1)
    const pageCount = Math.max(1, Number(firstPage.pages) || 1)
    const remainingPages = await Promise.all(
      Array.from({ length: pageCount - 1 }, (_, index) => fetchPage(index + 2))
    )
    const safeProducts = [firstPage, ...remainingPages]
      .flatMap((payload) => payload.products)
      .filter((item) => item && typeof item === 'object')

    localStorage.setItem(PRODUCT_SYNC_STORAGE_KEY, JSON.stringify(safeProducts))
    if (source !== 'admin' && source !== 'local') {
      localStorage.setItem(PRODUCT_SYNC_SOURCE_KEY, 'server')
      localStorage.setItem(PRODUCT_SYNC_TIMESTAMP_KEY, String(Date.now()))
    }
    if (source === 'admin') localStorage.setItem('admin_products', JSON.stringify(safeProducts))
    return safeProducts
  } catch (error) {
    console.error('Unable to load the shared product catalog:', error)
    return syncValue
  }

  return getFallbackProducts()
}

export const persistCatalogProducts = (nextProducts) => {
  const safeProducts = Array.isArray(nextProducts) ? nextProducts : getFallbackProducts()

  if (typeof window !== 'undefined') {
    localStorage.setItem(PRODUCT_SYNC_SOURCE_KEY, 'admin')
    localStorage.setItem(PRODUCT_SYNC_STORAGE_KEY, JSON.stringify(safeProducts))
    localStorage.setItem('admin_products', JSON.stringify(safeProducts))
    window.dispatchEvent(new CustomEvent(PRODUCT_SYNC_EVENT_NAME, { detail: safeProducts }))
  }

  return safeProducts
}

export const subscribeToCatalogChanges = (callback) => {
  if (typeof window === 'undefined') {
    callback(getFallbackProducts())
    return () => {}
  }

  const syncFromSource = async () => {
    const nextProducts = await readCatalogProducts()
    const safeProducts = Array.isArray(nextProducts) ? nextProducts : getFallbackProducts()
    callback(safeProducts)
    localStorage.setItem(PRODUCT_SYNC_STORAGE_KEY, JSON.stringify(safeProducts))
  }

  const handleStorage = (event) => {
    if (event.key === PRODUCT_SYNC_STORAGE_KEY || event.key === 'admin_products') {
      syncFromSource()
    }
  }

  const handleCatalogSync = (event) => {
    if (event?.detail) {
      callback(Array.isArray(event.detail) ? event.detail : getFallbackProducts())
      return
    }
    syncFromSource()
  }

  window.addEventListener('storage', handleStorage)
  window.addEventListener(PRODUCT_SYNC_EVENT_NAME, handleCatalogSync)
  syncFromSource()

  const intervalId = window.setInterval(syncFromSource, 30000)

  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener(PRODUCT_SYNC_EVENT_NAME, handleCatalogSync)
    window.clearInterval(intervalId)
  }
}
