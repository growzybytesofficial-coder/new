import { applyPricePercentage } from '../../../shared/price.mjs';
import { apiFetch } from '../utils/api.js'

export const PRODUCT_SYNC_STORAGE_KEY = 'itsaathi_catalog_products'
export const PRODUCT_SYNC_EVENT_NAME = 'itsaathi-catalog-sync'
export const PRODUCT_SYNC_SOURCE_KEY = 'itsaathi_catalog_source'
export const AUTH_STATE_EVENT_NAME = 'itsaathi-auth-state-change'
export const getFallbackProducts = () => []

const isLikelyProductArray = (value) => Array.isArray(value) && value.every((item) => item && typeof item === 'object')

const toRetailCatalog = (products) => products.map((product) => {
  const retailPrice = Number(product.retailPrice ?? product.retail_price)
  const salePrice = Number(product.salePrice ?? product.sale_price)
  const purchaseRate = Number(product.purchaseRate ?? product.purchase_rate)
  const supplierMargin = Number(product.supplierMargin ?? product.supplier_margin)
  const calculatedSalePrice = Number.isFinite(purchaseRate) && purchaseRate > 0 &&
    Number.isFinite(supplierMargin)
    ? applyPricePercentage(purchaseRate, supplierMargin)
    : NaN
  const wholesalePrice = Number.isFinite(calculatedSalePrice) && calculatedSalePrice > 0
    ? calculatedSalePrice
    : Number.isFinite(salePrice) && salePrice > 0
      ? salePrice
      : Number(product.price) || 0
  const retailPercentage = Number(product.retailPercentage ?? product.retail_percentage)
  const hasRetailPercentage = product.retailPercentage !== undefined && product.retailPercentage !== null ||
    product.retail_percentage !== undefined && product.retail_percentage !== null
  const calculatedRetailPrice = hasRetailPercentage && Number.isFinite(wholesalePrice) && wholesalePrice > 0 &&
    Number.isFinite(retailPercentage)
    ? applyPricePercentage(wholesalePrice, retailPercentage)
    : NaN
  const price = Number.isFinite(calculatedRetailPrice) && calculatedRetailPrice > 0
    ? calculatedRetailPrice
    : Number.isFinite(retailPrice) && retailPrice > 0
      ? retailPrice
      : Number.isFinite(wholesalePrice) ? wholesalePrice : 0
  const publicProduct = { ...product };
  [
    'purchaseRate',
    'supplierMargin',
    'retailPercentage',
    'salePrice',
    'retailPrice',
    'purchase_rate',
    'supplier_margin',
    'retail_percentage',
    'sale_price',
    'retail_price',
  ].forEach((field) => delete publicProduct[field])

  return { ...publicProduct, price, retailPrice: price }
})

const writeCatalogCache = (products) => {
  const retailProducts = toRetailCatalog(products)
  try {
    localStorage.setItem(PRODUCT_SYNC_STORAGE_KEY, JSON.stringify(retailProducts))
    localStorage.setItem(PRODUCT_SYNC_SOURCE_KEY, 'server')
  } catch {
    // A full storage quota must not discard a successful live API response.
  }
}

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
    const stored = localStorage.getItem(PRODUCT_SYNC_STORAGE_KEY)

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

        if (source === 'server') return toRetailCatalog(products)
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

export const readCatalogProducts = async ({ requireLive = false } = {}) => {
  const syncValue = readCatalogProductsSync()

  try {
    let requestedToken = localStorage.getItem('user_token')
    const fetchPage = async (page) => {
      const token = localStorage.getItem('user_token')
      const response = await apiFetch(`/api/products?limit=200&page=${page}`, {
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if ((response.status === 401 || response.status === 403) && token) {
        if (localStorage.getItem('user_token') === token) {
          localStorage.removeItem('user_token')
          localStorage.removeItem('user')
          requestedToken = null
          window.dispatchEvent(new Event(AUTH_STATE_EVENT_NAME))
        }
        return fetchPage(page)
      }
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

    if (localStorage.getItem('user_token') !== requestedToken) {
      return readCatalogProducts({ requireLive })
    }
    writeCatalogCache(safeProducts)
    return safeProducts
  } catch (error) {
    console.error('Unable to load the shared product catalog:', error)
    if (requireLive) throw error
    return syncValue
  }

  return getFallbackProducts()
}

export const persistCatalogProducts = (nextProducts) => {
  const safeProducts = Array.isArray(nextProducts) ? toRetailCatalog(nextProducts) : getFallbackProducts()

  if (typeof window !== 'undefined') {
    localStorage.setItem(PRODUCT_SYNC_SOURCE_KEY, 'admin')
    localStorage.setItem(PRODUCT_SYNC_STORAGE_KEY, JSON.stringify(safeProducts))

    window.dispatchEvent(new CustomEvent(PRODUCT_SYNC_EVENT_NAME, { detail: safeProducts }))
  }

  return safeProducts
}

export const subscribeToCatalogChanges = (callback, { requireLive = false, onError } = {}) => {
  if (typeof window === 'undefined') {
    callback(getFallbackProducts())
    return () => {}
  }

  let syncVersion = 0
  const syncFromSource = async () => {
    const currentSync = ++syncVersion
    const tokenAtStart = localStorage.getItem('user_token')
    let nextProducts
    try {
      nextProducts = await readCatalogProducts({ requireLive })
    } catch {
      if (currentSync === syncVersion) onError?.()
      return
    }
    if (currentSync !== syncVersion || tokenAtStart !== localStorage.getItem('user_token')) return
    const safeProducts = Array.isArray(nextProducts) ? nextProducts : getFallbackProducts()
    callback(safeProducts)
  }

  const handleStorage = (event) => {
    if (event.key === PRODUCT_SYNC_STORAGE_KEY || event.key === 'admin_products' || event.key === 'user_token') {
      syncFromSource()
    }
  }

  const handleCatalogSync = (event) => {
    if (!requireLive && event?.detail) {
      callback(Array.isArray(event.detail) ? event.detail : getFallbackProducts())
      return
    }
    syncFromSource()
  }

  window.addEventListener('focus', syncFromSource)
  window.addEventListener('storage', handleStorage)
  window.addEventListener(AUTH_STATE_EVENT_NAME, syncFromSource)
  window.addEventListener(PRODUCT_SYNC_EVENT_NAME, handleCatalogSync)
  syncFromSource()

  const intervalId = window.setInterval(syncFromSource, 30000)

  return () => {
    syncVersion++
    window.removeEventListener('focus', syncFromSource)
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener(AUTH_STATE_EVENT_NAME, syncFromSource)
    window.removeEventListener(PRODUCT_SYNC_EVENT_NAME, handleCatalogSync)
    window.clearInterval(intervalId)
  }
}
