import ProductPhoto, { photoSources } from '../../shared/ProductPhoto.jsx'
import CustomerRankings from './components/CustomerRankings.jsx';
import useLiveRecords from './hooks/useLiveRecords.js';
import OtpActivity from './components/OtpActivity.jsx';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactDOM from 'react-dom/client';
import { apiFetch } from './utils/api.js';
import {
  ADMIN_PERMISSION_GROUPS,
  hasAdminPermission,
} from './utils/adminPermissions.js';
import {
  Upload,
  ArrowDownUp,
  FolderDown,
  Link as LinkIcon,
  Search,
  Image as ImageIcon,
  Tag,
  Database,
  LogOut,
  RefreshCw,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Circle,
  AlertCircle,
  X,
  Sparkles,
  ShoppingBag,
  Users,
  Settings,
  Menu,
  FileText,
  Activity,
  Mail,
  Globe,
  Gift,
  BellRing,
  CreditCard
} from 'lucide-react';

import DashboardView from './components/DashboardView.jsx';
import OrdersView from './components/OrdersView.jsx';
import ProductsView from './components/ProductsView.jsx';
import CustomersView from './components/CustomersView.jsx';
import OtherModulesView from './components/OtherModulesView.jsx';
import StockRequirementsView from './components/StockRequirementsView.jsx';
import DataManagementView from './components/DataManagementView.jsx';
import TaxInvoiceView from './components/TaxInvoiceView.jsx';
import PaymentsView from './components/PaymentsView.jsx';
import Logo from './components/Logo.jsx';

import './index.css';

const DatabaseStatusBadge = ({ status }) => {
  const isConnected = status === 'connected';
  const label = status === 'checking'
    ? 'Checking database'
    : isConnected
      ? 'Database connected'
      : status === 'limited' ? 'Database limit reached' : 'Database unavailable';
  const styles = isConnected
    ? 'border-emerald-100 bg-emerald-50 text-emerald-700'
    : status === 'checking'
      ? 'border-amber-100 bg-amber-50 text-amber-700'
      : 'border-red-100 bg-red-50 text-red-700';

  return (
    <span className={`rounded-full border px-2.5 py-1 text-[10px] font-black uppercase ${styles}`}>
      {label}
    </span>
  );
};

const fetchDatabaseProducts = async () => {
  const response = await apiFetch('/api/products/admin');
  const payload = await response.json();
  if (!response.ok || !payload.success || !Array.isArray(payload.products)) {
    throw new Error(payload.message || `Database products request failed (${response.status})`);
  }
  return payload.products;
};

function AdminApp() {
  const productSyncQueue = useRef(Promise.resolve());
  const adminStateSaveQueue = useRef(Promise.resolve());
  const adminStateSaveVersion = useRef(0);
  const lastSavedProductSnapshot = useRef(null);
  const pendingProductSyncs = useRef(new Map());
  const persistProductCatalog = useCallback((nextProducts) => {
    const snapshot = JSON.stringify(nextProducts);
    if (lastSavedProductSnapshot.current === snapshot) return Promise.resolve();
    const pendingRequest = pendingProductSyncs.current.get(snapshot);
    if (pendingRequest) return pendingRequest;

    const request = productSyncQueue.current.catch(() => {}).then(async () => {
      if (lastSavedProductSnapshot.current === snapshot) return;
      const response = await apiFetch('/api/products/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products: nextProducts }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || `Product sync failed (${response.status})`);
      }
      lastSavedProductSnapshot.current = snapshot;
    });

    productSyncQueue.current = request;
    pendingProductSyncs.current.set(snapshot, request);
    request.then(
      () => pendingProductSyncs.current.delete(snapshot),
      () => pendingProductSyncs.current.delete(snapshot)
    );
    return request;
  }, []);

  const persistProductUpdate = useCallback(async (product) => {
    const response = await apiFetch(`/api/products/${encodeURIComponent(product.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.success || !payload.product) {
      throw new Error(payload.message || `Product save failed (${response.status})`);
    }
    try {
      const previouslySavedProducts = JSON.parse(lastSavedProductSnapshot.current || '[]');
      if (Array.isArray(previouslySavedProducts)) {
        const nextSavedProducts = previouslySavedProducts.map((item) => (
          String(item.id) === String(payload.product.id) ? payload.product : item
        ));
        lastSavedProductSnapshot.current = JSON.stringify(nextSavedProducts);
      }
    } catch {
      // A later full sync will persist state when no saved snapshot is available.
      lastSavedProductSnapshot.current = null;
    }
    return payload.product;
  }, []);

  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState(null);
  const [databaseConnection, setDatabaseConnection] = useState('checking');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [adminOtpChallenge, setAdminOtpChallenge] = useState(null);
  const [adminOtpCode, setAdminOtpCode] = useState('');
  const [adminOtpResending, setAdminOtpResending] = useState(false);
  const [adminOtpResendSeconds, setAdminOtpResendSeconds] = useState(0);
  const [authNotice, setAuthNotice] = useState('');
  const [authError, setAuthError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (adminOtpResendSeconds <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setAdminOtpResendSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [adminOtpResendSeconds]);

  // Active navigation tab
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState(null);
  const activePermissionModule = ['otp_activity', 'customer_rankings'].includes(activeTab) ? 'customers' : activeTab === 'invoice'
    ? 'invoices'
    : activeTab === 'logistics'
      ? 'suppliers'
      : activeTab;

  // Submenu and specialized filters
  const [productsMenuOpen, setProductsMenuOpen] = useState(true);
  const [ordersMenuOpen, setOrdersMenuOpen] = useState(false);
  const [customersMenuOpen, setCustomersMenuOpen] = useState(false);
  const [productFilterMode, setProductFilterMode] = useState('all');
  const [customerSubTab, setCustomerSubTab] = useState('all');
  const [showAddProduct, setShowAddProduct] = useState(false);

  // Loaded/Mock datasets with LocalStorage persistence
  const [productsList, setProductsList] = useState([]);
  const [catalogError, setCatalogError] = useState('');
  const [contentError, setContentError] = useState('');
  const [retrySave, setRetrySave] = useState(0);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const savedContent = useRef({});
  const [categoriesList, setCategoriesList] = useState([]);
  const [brandsList, setBrandsList] = useState([]);
  const [couponsList, setCouponsList] = useState([]);
  const [bannersList, setBannersList] = useState([]);
  const [blogsList, setBlogsList] = useState([]);
  const [faqsList, setFaqsList] = useState([]);
  const [testimonialsList, setTestimonialsList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [logisticsZones, setLogisticsZones] = useState([]);
  const [appsList, setAppsList] = useState([]);
  const [systemLogs, setSystemLogs] = useState([]);
  const [storeSettings, setStoreSettings] = useState({});

  // DB Sync collections
  const [imageMap, setImageMap] = useState({});
  const [isFetchingImages, setIsFetchingImages] = useState(false);
  // Shared sub-filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [orderSearchTerm, setOrderSearchTerm] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');

  // Image Upload modal overlay
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState(null);
  const [insertMethod, setInsertMethod] = useState('upload');
  const [externalUrl, setExternalUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [isDragActive, setIsDragActive] = useState(false);

  // Global Toaster notifications
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');
  const [hasHydratedAdminState, setHasHydratedAdminState] = useState(false);
  const [adminStateSaveStatus, setAdminStateSaveStatus] = useState('idle');
  const syncReady = isAuthenticated && databaseConnection === 'connected' && hasHydratedAdminState;
  const canReadCustomers = hasAdminPermission(adminUser, 'customers', 'view') || hasAdminPermission(adminUser, 'cashbacks', 'view');
  const canReadOrders = hasAdminPermission(adminUser, 'orders', 'view');
  const [orders, setOrders, isFetchingOrders, ordersError] = useLiveRecords(
    '/api/orders', 'orders', syncReady && canReadOrders, adminUser, activeTab === 'orders' ? orderStatusFilter : ''
  );
  const [customers, setCustomers, isFetchingCustomers, customersError, fetchCustomers] = useLiveRecords(
    '/api/auth/users', 'users', syncReady && canReadCustomers, adminUser, activeTab === 'customers' ? customerSubTab : ''
  );

  const checkDatabaseConnection = useCallback(async () => {
    try {
      const response = await apiFetch('/api/health', { cache: 'no-store' });
      const payload = await response.json();
      setDatabaseConnection(response.ok && payload.database === 'connected' ? 'connected' : payload.databaseState === 'limited' ? 'limited' : 'unavailable');
    } catch {
      setDatabaseConnection('unavailable');
    }
  }, []);

  const [enquiries, setEnquiries, , enquiryError] = useLiveRecords(
    '/api/enquiries', 'enquiries', syncReady && hasAdminPermission(adminUser, 'enquiry', 'view'), adminUser, activeTab === 'enquiry'
  );
  const [staffList, setStaffList, , staffError] = useLiveRecords(
    '/api/staff', 'staff', syncReady && hasAdminPermission(adminUser, 'staff', 'view'), adminUser, activeTab === 'staff'
  );

  const currentContent = useRef({});
  currentContent.current = {
    categories: categoriesList, brands: brandsList, coupons: couponsList, banners: bannersList,
    blogs: blogsList, faqs: faqsList, testimonials: testimonialsList, suppliers: suppliersList,
    logisticsZones, apps: appsList, systemLogs, storeSettings
  };
  const applyContent = useCallback((state, initial = false) => {
    const setters = {
      categories: setCategoriesList, brands: setBrandsList, coupons: setCouponsList,
      banners: setBannersList, blogs: setBlogsList, faqs: setFaqsList, testimonials: setTestimonialsList,
      suppliers: setSuppliersList, logisticsZones: setLogisticsZones, apps: setAppsList,
      systemLogs: setSystemLogs, storeSettings: setStoreSettings
    };
    for (const [field, setValue] of Object.entries(setters)) {
      const value = field === 'storeSettings' ? (state[field] || {}) : (Array.isArray(state[field]) ? state[field] : []);
      const previous = savedContent.current[field];
      // Preserve unsaved form edits when another device refreshes the store.
      if (!initial && (previous !== currentContent.current[field] || JSON.stringify(previous) === JSON.stringify(value))) continue;
      savedContent.current[field] = value;
      setValue(value);
    }
  }, []);

  const hydrateAdminState = async (signal) => {
    let hydrationSucceeded = false;
    try {
      const response = await apiFetch('/api/admin/state', { signal, cache: 'no-store' });
      const payload = await response.json();
      if (signal.aborted) return false;
      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        setAdminUser(null);
        setIsAuthenticated(false);
        setAuthError(response.status === 401
          ? 'Your admin session expired. Please sign in again.'
          : 'This account does not have admin access.');
        throw new Error(payload.message || 'Admin authorization failed');
      }
      if (!response.ok || !payload.success || !payload.state) {
        throw new Error(payload.message || `Admin state unavailable (${response.status})`);
      }

      const sessionUser = payload.user || adminUser;
      if (payload.user) {
        localStorage.setItem('admin_user', JSON.stringify(payload.user));
      }
      const localCachePermissions = [
        ['admin_products', ['products']],
        ['admin_customers', ['customers', 'cashbacks']],
        ['admin_staff', ['staff']],
        ['admin_categories', ['categories']],
        ['admin_brands', ['brands']],
        ['admin_coupons', ['coupons']],
        ['admin_banners', ['banners']],
        ['admin_blogs', ['blog']],
        ['admin_faqs', ['faq']],
        ['admin_testimonials', ['testimonials']],
        ['admin_suppliers', ['suppliers']],
        ['admin_logistics', ['suppliers']],
        ['admin_apps', ['app_store']],
        ['admin_system_logs', ['logs']],
        ['admin_store_settings', ['settings', 'cashbacks']],
        ['admin_orders', ['orders']],
        ['admin_enquiries', ['enquiry']],
      ];
      localCachePermissions.forEach(([key, modules]) => {
        if (!modules.some((moduleId) => hasAdminPermission(sessionUser, moduleId, 'view'))) {
          localStorage.removeItem(key);
        }
      });
      savedContent.current = {};
      applyContent(payload.state, true);
      setContentError('');
      setAdminStateSaveStatus('idle');
      lastSavedProductSnapshot.current = '[]';
      setCatalogReady(false);
      setProductsList([]);
      setImageMap({});
      if (payload.user) setAdminUser(payload.user);
      hydrationSucceeded = true;
      return true;
    } catch (error) {
      if (signal.aborted) return false;
      setContentError(error.message);
      setToastMessage(`Admin data could not be loaded from the server: ${error.message}`);
      setToastType('error');
      return false;
    } finally {
      if (hydrationSucceeded) setHasHydratedAdminState(true);
    }
  };

  useEffect(() => {
    if (!hasHydratedAdminState || !isAuthenticated || databaseConnection !== 'connected') return undefined;

    const canManage = (moduleId) => hasAdminPermission(adminUser, moduleId, 'manage');
    const stateToPersist = {};

    if (canManage('categories')) stateToPersist.categories = categoriesList;
    if (canManage('brands')) stateToPersist.brands = brandsList;
    if (canManage('coupons')) stateToPersist.coupons = couponsList;
    if (canManage('banners')) stateToPersist.banners = bannersList;
    if (canManage('blog')) stateToPersist.blogs = blogsList;
    if (canManage('faq')) stateToPersist.faqs = faqsList;
    if (canManage('testimonials')) stateToPersist.testimonials = testimonialsList;
    if (canManage('suppliers')) {
      stateToPersist.suppliers = suppliersList;
      stateToPersist.logisticsZones = logisticsZones;
    }
    if (canManage('app_store')) stateToPersist.apps = appsList;
    if (canManage('logs')) stateToPersist.systemLogs = systemLogs;
    if (canManage('settings')) stateToPersist.storeSettings = storeSettings;
    else if (canManage('cashbacks')) {
      stateToPersist.storeSettings = Object.fromEntries(
        Object.entries(storeSettings).filter(([key]) => ['cashbackPerDeliveredOrder', 'globalCashbackPercent'].includes(key))
      );
    }
    const originals = { ...currentContent.current };
    for (const field of Object.keys(stateToPersist)) {
      if (originals[field] === savedContent.current[field]) {
        delete stateToPersist[field];
      }
    }
    if (!Object.keys(stateToPersist).length) {
      return undefined;
    }
    const saveVersion = ++adminStateSaveVersion.current;
    setAdminStateSaveStatus('saving');
    const saveTimer = setTimeout(() => {
      const baseline = savedContent.current;
      const saveRequest = adminStateSaveQueue.current.catch(() => {}).then(async () => {
        if (baseline !== savedContent.current) return;
        const patch = { ...stateToPersist };
        if (patch.storeSettings) {
          patch.storeSettings = Object.fromEntries(Object.entries(patch.storeSettings).filter(
            ([key, value]) => JSON.stringify(value) !== JSON.stringify(baseline.storeSettings?.[key])
          ));
        }
        const response = await apiFetch('/api/admin/state', {
          method: 'PUT',
          headers: getHeaders(),
          body: JSON.stringify({ state: patch }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || !payload.success) {
          const message = payload.message || `Save failed (${response.status})`;
          throw new Error(payload.code ? `${message} (${payload.code})` : message);
        }
        for (const field of Object.keys(stateToPersist)) baseline[field] = originals[field];
      });
      adminStateSaveQueue.current = saveRequest;
      saveRequest.then(
        () => {
          if (adminStateSaveVersion.current === saveVersion) setAdminStateSaveStatus('saved');
        },
        (error) => {
          console.error('Admin state save failed:', error.message);
          if (adminStateSaveVersion.current === saveVersion) {
            setAdminStateSaveStatus('error');
            setToastMessage(`Admin data could not be saved: ${error.message}`);
            setToastType('error');
          }
        }
      );
    }, 250);

    return () => clearTimeout(saveTimer);
  }, [hasHydratedAdminState, isAuthenticated, databaseConnection, categoriesList, brandsList, couponsList, bannersList, blogsList, faqsList, testimonialsList, suppliersList, logisticsZones, appsList, systemLogs, storeSettings, adminUser, retrySave]);

  // Catalog writes use the dedicated product API only.
  useEffect(() => {
    if (!syncReady || !hasAdminPermission(adminUser, 'products', 'manage')) return;
    let isCurrent = true;
    persistProductCatalog(productsList).catch((error) => {
      if (isCurrent) {
        console.error('Product catalog sync failed:', error.message);
        setToastMessage('Product changes could not be saved to the database. Check the connection and try again.');
        setToastType('error');
      }
    });

    return () => { isCurrent = false; };
  }, [syncReady, productsList, persistProductCatalog, adminUser]);

  // Auth checks & bootstrapping
  useEffect(() => {
    const savedToken = localStorage.getItem('admin_token');
    const savedUser = localStorage.getItem('admin_user');
    const hasSavedToken = savedToken && !['undefined', 'null'].includes(savedToken.trim());
    if (hasSavedToken && savedUser) {
      try {
        setAdminUser(JSON.parse(savedUser));
        setIsAuthenticated(true);
      } catch {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
      }
    } else {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
    }
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      setIsAuthenticated(false);
      setAdminUser(null);
      setHasHydratedAdminState(false);
      setAuthError('Your admin session expired. Please sign in again.');
    };
    window.addEventListener('admin-session-expired', handleSessionExpired);
    return () => window.removeEventListener('admin-session-expired', handleSessionExpired);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || databaseConnection !== 'connected' || hasHydratedAdminState) return undefined;
    const controller = new AbortController();
    let retry;
    hydrateAdminState(controller.signal).then(loaded => {
      if (!loaded && !controller.signal.aborted) {
        retry = setTimeout(() => setLoadAttempt(value => value + 1), 15000);
      }
    });
    return () => { controller.abort(); clearTimeout(retry); };
  }, [isAuthenticated, databaseConnection, hasHydratedAdminState, loadAttempt]);

  useEffect(() => {
    if (!isAuthenticated || !hasHydratedAdminState ||
        hasAdminPermission(adminUser, activePermissionModule, 'view')) return;
    const firstAvailable = ADMIN_PERMISSION_GROUPS
      .flatMap((group) => group.modules)
      .find((module) => hasAdminPermission(adminUser, module.id, 'view'));
    setActiveTab(firstAvailable?.id || '');
  }, [isAuthenticated, hasHydratedAdminState, adminUser, activePermissionModule]);

  useEffect(() => {
    checkDatabaseConnection();
    const interval = window.setInterval(checkDatabaseConnection, 30000);
    window.addEventListener('focus', checkDatabaseConnection);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', checkDatabaseConnection);
    };
  }, [checkDatabaseConnection]);

  const getHeaders = useCallback(() => {
    const token = localStorage.getItem('admin_token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => {
      setToastMessage('');
    }, 4000);
  }, []);

  // API requests
  const fetchProductImages = useCallback(async () => {
    setIsFetchingImages(true);
    try {
      const response = await apiFetch('/api/products/images');
      const data = await response.json();
      if (!response.ok || !data.success || !data.images || typeof data.images !== 'object') {
        throw new Error(data.message || `Product images request failed (${response.status})`);
      }
      setImageMap(data.images);
    } catch (error) {
      console.error('Error fetching images:', error);
      showToast(error.message || 'Product images could not be loaded from the database.', 'error');
    } finally {
      setIsFetchingImages(false);
    }
  }, [showToast]);

  const saveBulkProducts = async (items, change) => {
    await productSyncQueue.current;
    const edits = items.map(({ id, before, patch }) => ({ id: String(id), before, after: patch }));
    const response = await apiFetch('/api/products/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ edits, change }),
    });
    const result = await response.json();
    if (!response.ok || !result.success || result.updates?.length !== edits.length) {
      throw new Error(result.message || 'Could not confirm all changes.');
    }
    const patches = new Map(result.updates.map(p => [p.id, p]));
    const merge = rows => rows.map(row => patches.has(String(row.id))
      ? { ...row, ...patches.get(String(row.id)) } : row);
    // Acknowledged changes must not trigger a second full catalog sync.
    lastSavedProductSnapshot.current = JSON.stringify(merge(JSON.parse(lastSavedProductSnapshot.current)));
    setProductsList(merge);
  };

  const currentProducts = useRef(productsList);
  currentProducts.current = productsList;
  const [catalogReady, setCatalogReady] = useState(false);
  const [refreshIndex, setRefreshIndex] = useState(0);

  const canReadProducts = hasAdminPermission(adminUser, 'products', 'view');

  useEffect(() => {
    if (!syncReady) return;
    let active = true;
    let pending = false;
    const refresh = async () => {
      if (document.hidden || pending) return;
      pending = true;
      const version = adminStateSaveVersion.current;
      const snapshot = lastSavedProductSnapshot.current;
      const readContent = async () => {
        const res = await apiFetch('/api/admin/state', { cache: 'no-store' });
        const payload = await res.json();
        if (!res.ok || !payload.success || !payload.state) throw new Error(payload.message || 'Settings unavailable');
        if (!active || version !== adminStateSaveVersion.current) return;
        applyContent(payload.state);
        setContentError('');
      };
      const readProducts = async () => {
        if (!canReadProducts || pendingProductSyncs.current.size) return;
        const items = await fetchDatabaseProducts();
        if (!active || pendingProductSyncs.current.size || lastSavedProductSnapshot.current !== snapshot ||
            JSON.stringify(currentProducts.current) !== snapshot) return;
        const updated = JSON.stringify(items);
        if (updated !== snapshot) {
          lastSavedProductSnapshot.current = updated;
          setProductsList(items);
        }
        setCatalogReady(true);
        setCatalogError('');
      };
      await Promise.all([
        readContent().catch(error => { if (active) setContentError(error.message); }),
        readProducts().catch(error => { if (active) setCatalogError(error.message); }),
      ]);
      pending = false;
    };
    refresh();
    if (canReadProducts) fetchProductImages();
    const timer = window.setInterval(() => {
      refresh();
      if (canReadProducts && !document.hidden) fetchProductImages();
    }, 30000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [syncReady, adminUser, canReadProducts, applyContent, fetchProductImages, refreshIndex]);

  const refreshAll = () => {
    window.dispatchEvent(new Event('itsaathi-refresh-records'));
    setRefreshIndex(n => n + 1);
    if (adminStateSaveStatus === 'error') setRetrySave(n => n + 1);
  };


  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await apiFetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ status: newStatus })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        showToast(`Order status updated to "${newStatus}"`);
        setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: newStatus } : o));
      } else {
        throw new Error(data.message || 'Failed to update order status');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteOrder = async (orderId, shouldConfirm = true) => {
    if (shouldConfirm && !confirm('Confirm you want to cancel and delete this order record.')) return;
    try {
      const response = await apiFetch(`/api/orders/${orderId}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      const data = await response.json();
      if (response.ok && data.success) {
        showToast('Order successfully cancelled.');
        setOrders(prev => prev.filter(o => o._id !== orderId));
      } else {
        throw new Error(data.message || 'Failed to delete order');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Submit image maps
  const handleImageSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('productSlug', activeProduct.slug);
      formData.append('productId', activeProduct.id);
      let photo = selectedFile;
      if (insertMethod === 'url') {
        try {
          const url = new URL(externalUrl.trim());
          if (url.protocol !== 'https:') throw new Error();
          const source = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) });
          if (!source.ok) throw new Error();
          photo = await source.blob();
        } catch {
          throw new Error('This link cannot be copied. Please upload the image file directly. Your previous photo is unchanged.');
        }
      }
      if (!photo || !photo.size || photo.size > 5242880) throw new Error('Choose a photo up to 5 MB.');
      const preview = URL.createObjectURL(photo);
      try {
        const test = new Image();
        test.src = preview;
        await test.decode();
      } catch {
        throw new Error('Cannot read the image. Please choose another file.');
      } finally { URL.revokeObjectURL(preview); }
      formData.append('image', photo, 'photo');
      const response = await apiFetch('/api/products/image', {
        method: 'POST',
        headers: localStorage.getItem('admin_token')
          ? { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
          : {},
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setImageMap(prev => ({
          ...prev,
          [activeProduct.slug]: data.data.imageUrl,
          [data.data.productSlug]: data.data.imageUrl
        }));
        showToast(`Image updated successfully for ${activeProduct.name}`);
        setIsModalOpen(false);
      } else {
        throw new Error(data.error || data.message || 'Image upload failed');
      }
    } catch (err) {
      setModalError(err.message || 'Something went wrong while connecting to server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageDelete = async () => {
    if (!activeProduct) return;
    if (!confirm(`Confirm you want to remove the image for ${activeProduct.name}.`)) return;

    setIsSubmitting(true);
    setModalError('');

    try {
      const response = await apiFetch('/api/products/image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('admin_token')
            ? { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
            : {}),
        },
        body: JSON.stringify({
          productSlug: activeProduct.slug,
          productId: activeProduct.id,
          remove: true
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setImageMap(prev => {
          const next = { ...prev };
          next[activeProduct.slug] = null;
          next[data.data.productSlug] = null;
          return next;
        });
        showToast(`Photo removed for ${activeProduct.name}`);
        setIsModalOpen(false);
      } else {
        throw new Error(data.message || 'Failed to remove association');
      }
    } catch (err) {
      setModalError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openInsertModal = (product) => {
    setActiveProduct(product);
    setInsertMethod('upload');
    setExternalUrl('');
    setSelectedFile(null);
    setFilePreview('');
    setModalError('');
    setIsModalOpen(true);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      handleFileSelection(file);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      handleFileSelection(file);
    }
  };

  const handleFileSelection = (file) => {
    if (!file.type.startsWith('image/')) {
      setModalError('Please upload a valid image file (PNG, JPG, WEBP, etc.)');
      return;
    }
    setSelectedFile(file);
    setModalError('');
    
    const reader = new FileReader();
    reader.onload = (e) => {
      setFilePreview(e.target.result);
    };
    reader.readAsDataURL(file);
  };

  // Auth submissions
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');

    const email = loginEmail.trim();
    const password = loginPassword;
    if (!email || !password.trim()) {
      setAuthError('Username and password are required.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiFetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.success && data.otpRequired) {
        setAdminOtpChallenge({ challengeId: data.challengeId, mobile: data.mobile, email: data.email });
        setAdminOtpResendSeconds(30);
        setAuthNotice(data.message || 'Verification code sent to your registered mobile number and email address.');
        return;
      }
      if (response.ok && data.success) {
        const token = data.accessToken || data.token;
        if (!token) throw new Error('Login response did not include an access token.');

        const role = data.user?.role || '';
        if (!['admin', 'manager', 'sub-admin', 'staff'].includes(role.toLowerCase())) {
          throw new Error('Access denied. Administrator privileges required.');
        }

        localStorage.setItem('admin_token', token);
        localStorage.setItem('admin_user', JSON.stringify(data.user));
        setHasHydratedAdminState(false);
        setAdminUser(data.user);
        setIsAuthenticated(true);
        showToast('Authenticated as administrative operator!');
      } else {
        throw new Error(data.message || 'Invalid administrative credentials');
      }
    } catch (err) {
      setAuthError(err.message || 'Server connection failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdminOtpVerification = async (e) => {
    e.preventDefault();
    if (!adminOtpChallenge) return;
    setAuthError('');
    setIsLoading(true);
    try {
      const response = await apiFetch('/api/auth/verify-admin-login-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: adminOtpChallenge.challengeId, otp: adminOtpCode }),
      });
      const data = await response.json();
      if (!response.ok || !data.success || !data.accessToken) {
        throw new Error(data.message || 'OTP verification failed.');
      }
      localStorage.setItem('admin_token', data.accessToken);
      localStorage.setItem('admin_user', JSON.stringify(data.user));
      setHasHydratedAdminState(false);
      setAdminUser(data.user);
      setIsAuthenticated(true);
      setAdminOtpChallenge(null);
      setAdminOtpCode('');
      setAdminOtpResendSeconds(0);
      setAuthNotice('');
      showToast('Mobile verified. Authenticated as administrative operator!');
    } catch (err) {
      setAuthError(err.message || 'OTP verification failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdminOtpResend = async () => {
    if (!adminOtpChallenge || adminOtpResending || adminOtpResendSeconds > 0) return;
    setAuthError('');
    setAuthNotice('');
    setAdminOtpResending(true);
    try {
      const response = await apiFetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: adminOtpChallenge.challengeId, purpose: 'admin-login' }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not resend OTP.');
      setAuthNotice(data.message || 'OTP resent to your registered mobile number.');
      setAdminOtpResendSeconds(30);
    } catch (err) {
      setAuthError(err.message || 'Could not resend OTP.');
    } finally {
      setAdminOtpResending(false);
    }
  };

  const handleLogout = () => {
    apiFetch('/api/auth/admin-logout', { method: 'POST' }).catch((error) => {
      console.error('Unable to clear admin refresh session:', error);
    });
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    setIsAuthenticated(false);
    setAdminUser(null);
    setHasHydratedAdminState(false);
    showToast('Logged out successfully');
  };

  // Auth gate render
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 p-3 sm:p-6 font-sans">
        <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-slate-200 bg-white p-5 sm:p-8 shadow-xl animate-in fade-in zoom-in-95 duration-300">
          <div className="text-center">
            <div className="flex justify-center mb-3">
              <Logo variant="horizontal" size="md" />
            </div>
            <h1 className="mt-2 text-xl font-black text-slate-900 tracking-tight">
              Administrative Control Desk
            </h1>
            <p className="mt-1 text-xs text-slate-500 font-medium">
              Provide authorization credentials to access product and order databases
            </p>
          </div>

          {authError && (
            <div className="mt-6 flex items-center gap-3 rounded-xl bg-red-50 p-4 text-xs text-red-700 border border-red-100 font-semibold">
              <AlertCircle size={16} className="shrink-0" />
              <span>{authError}</span>
            </div>
          )}
          {authNotice && (
            <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-700">
              {authNotice}
            </div>
          )}

          {adminOtpChallenge ? (
            <form onSubmit={handleAdminOtpVerification} className="mt-6 space-y-4 font-semibold text-slate-700">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-600">
                Enter the 6-digit code sent to {adminOtpChallenge.mobile} and {adminOtpChallenge.email}.
              </div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">6-digit OTP</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={adminOtpCode}
                onChange={(e) => setAdminOtpCode(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-lg tracking-[0.4em] bg-white focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              />
              <button type="submit" disabled={isLoading || adminOtpCode.length !== 6} className="w-full rounded-xl bg-red-600 py-3 text-xs font-bold text-white shadow-lg hover:bg-red-700 disabled:bg-red-400 transition cursor-pointer">
                {isLoading ? 'Verifying OTP...' : 'Verify OTP'}
              </button>
              <button
                type="button"
                onClick={handleAdminOtpResend}
                disabled={adminOtpResending || adminOtpResendSeconds > 0}
                className="w-full py-2 text-xs font-bold text-red-600 hover:text-red-700 disabled:text-slate-400 disabled:cursor-not-allowed"
              >
                {adminOtpResending ? 'Resending OTP...' : adminOtpResendSeconds > 0 ? `Resend OTP in ${adminOtpResendSeconds}s` : 'Resend OTP'}
              </button>
              <button type="button" disabled={isLoading || adminOtpResending} onClick={() => { setAdminOtpChallenge(null); setAdminOtpCode(''); setAdminOtpResendSeconds(0); setAuthError(''); setAuthNotice(''); }} className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-900">
                Back to login
              </button>
            </form>
          ) : (
          <form onSubmit={handleLogin} className="mt-6 space-y-4 font-semibold text-slate-700">
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Username / Email Address
              </label>
              <input
                type="email"
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-xs bg-white focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Password
              </label>
              <input
                type="password"
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-xs bg-white focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-red-600 py-3 text-xs font-bold text-white shadow-lg hover:bg-red-700 disabled:bg-red-400 transition cursor-pointer"
            >
              {isLoading ? 'Verifying Credentials...' : 'Authenticate Access'}
            </button>
          </form>
          )}

        </div>
      </div>
    );
  }

  // Sidebar Menu specification
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Database, category: 'Overview' },
    { id: 'products', label: 'Products Master', icon: ImageIcon, category: 'Catalog' },
    { id: 'orders', label: 'Orders Processing', icon: ShoppingBag, category: 'Sales' },
    { id: 'invoice', label: 'Tax Invoices & Billing', icon: FileText, category: 'Sales' },
    { id: 'enquiry', label: 'Inquiries Box', icon: Mail, category: 'Sales' },
    { id: 'staff', label: 'Staff Logins', icon: Users, category: 'Corporate' },
    { id: 'coupons', label: 'Promo Coupons', icon: Tag, category: 'Marketing' },
    { id: 'cashbacks', label: 'Cashback loyalty', icon: Gift, category: 'Marketing' },
    { id: 'categories', label: 'Categories Range', icon: Tag, category: 'Catalog' },
    { id: 'brands', label: 'Brands Partner', icon: Tag, category: 'Catalog' },
    { id: 'faq', label: 'FAQ CMS Editor', icon: FileText, category: 'CMS Content' },
    { id: 'banners', label: 'Banner Manager', icon: ImageIcon, category: 'CMS Content' },
    { id: 'blog', label: 'Blogs CMS Editor', icon: FileText, category: 'CMS Content' },
    { id: 'testimonials', label: 'Reviews Moderation', icon: FileText, category: 'CMS Content' },
    { id: 'suppliers', label: 'Suppliers directory', icon: Users, category: 'Corporate' },
    { id: 'app_store', label: 'Integration Apps', icon: Globe, category: 'Corporate' },
    { id: 'settings', label: 'Storefront config', icon: Settings, category: 'Settings' },
    { id: 'logs', label: 'System Action Logs', icon: Activity, category: 'Settings' }
  ];

  // Grouped Menu
  const categories = ['Overview', 'Catalog', 'Sales', 'Marketing', 'CMS Content', 'Corporate', 'Settings'];

  return (
    <div className="flex min-h-dvh bg-slate-50 font-sans text-slate-800">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-2xl p-4 shadow-xl border animate-in slide-in-from-bottom duration-300 ${
          toastType === 'success' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          <div className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
          <span className="text-xs font-black tracking-wide">{toastMessage}</span>
        </div>
      )}

      {/* MOBILE HEADER BAR */}
      <div className="fixed top-0 left-0 right-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-5 lg:hidden">
        <div className="flex h-full w-44 items-center gap-2">
          <Logo variant="horizontal" size="fill" showTagline={false} />
        </div>
        <button
          aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={sidebarOpen}
          aria-controls="admin-navigation"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-lg p-3 text-slate-500 hover:bg-slate-100"
        >
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* COLLAPSIBLE SIDEBAR */}
      {sidebarOpen && (
        <button aria-label="Dismiss navigation" className="fixed inset-x-0 bottom-0 top-16 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)} />
      )}
      <aside id="admin-navigation" className={`fixed left-0 bottom-0 top-16 z-40 lg:z-20 w-64 max-w-full border-r border-slate-200 bg-white overflow-y-auto overscroll-contain transition-[transform,translate,visibility] duration-300 lg:top-0 lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : 'invisible -translate-x-full lg:visible lg:translate-x-0'
      }`}>
        {/* Brand header */}
        <div className="hidden h-36 items-center justify-center border-b border-slate-200 px-4 lg:flex">
          <Logo variant="horizontal" size="fill" showTagline={false} className="max-w-[220px]" />
        </div>

        {/* User context widget */}
        <div className="p-4 border-b border-slate-100">
          <div className="rounded-xl bg-slate-50 p-3 flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-red-100 text-red-700 flex items-center justify-center font-black text-xs shrink-0">
              {adminUser?.name?.charAt(0) || 'A'}
            </div>
            <div className="min-w-0">
              <div className="font-black text-xs text-slate-800 truncate leading-tight">{adminUser?.name || 'Administrator'}</div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">{adminUser?.email || 'admin@itsaathi.in'}</div>
            </div>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="p-4 space-y-4">
          <div className="space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 px-3 block">Main Overview</span>
            {hasAdminPermission(adminUser, 'dashboard', 'view') && <button
              onClick={() => {
                setActiveTab('dashboard');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-red-50 text-red-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Database size={14} className={activeTab === 'dashboard' ? 'text-red-600' : 'text-slate-400'} />
                <span>Dashboard Overview</span>
              </span>
              {activeTab === 'dashboard' && <ChevronRight size={10} className="text-red-500" />}
            </button>}

            {hasAdminPermission(adminUser, 'data_management', 'view') && <button
              onClick={() => {
                setActiveTab('data_management');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                activeTab === 'data_management'
                  ? 'bg-red-50 text-red-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ArrowDownUp size={14} className={activeTab === 'data_management' ? 'text-red-600' : 'text-slate-400'} />
                <span>Import / Export Hub</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-red-600 text-white">
                CSV / JSON
              </span>
            </button>}
          </div>

          {/* PRODUCTS ACCORDION */}
          <div className="space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 px-3 block">Catalog Master</span>
            <button
              onClick={() => setProductsMenuOpen(!productsMenuOpen)}
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <ImageIcon size={14} className="text-slate-400" />
                <span>Products Catalog</span>
              </span>
              {productsMenuOpen ? <ChevronUp size={12} className="text-slate-400" /> : <ChevronDown size={12} className="text-slate-400" />}
            </button>

            {productsMenuOpen && (
              <div className="pl-6 space-y-1 pr-1 border-l border-slate-100 ml-4 animate-in slide-in-from-top-1 duration-150">
                {[
                  { label: 'All Product', module: 'products', action: () => { setActiveTab('products'); setProductFilterMode('all'); setShowAddProduct(false); } },
                  { label: 'Add Product', module: 'products', level: 'manage', action: () => { setActiveTab('products'); setProductFilterMode('all'); setShowAddProduct(true); } },
                  { label: 'Import / Export CSV', module: 'data_management', action: () => { setActiveTab('data_management'); } },
                  { label: 'Product Review', module: 'testimonials', action: () => { setActiveTab('testimonials'); } },
                  { label: 'Out of Stock', module: 'products', action: () => { setActiveTab('products'); setProductFilterMode('out_of_stock'); setShowAddProduct(false); } },
                  { label: 'Out-of-Stock Requests', module: 'stock_requirements', action: () => { setActiveTab('stock_requirements'); } },
                  { label: 'Inventory Management', module: 'products', action: () => { setActiveTab('products'); setProductFilterMode('inventory'); setShowAddProduct(false); } },
                  { label: 'Product SEO', module: 'products', action: () => { setActiveTab('products'); setProductFilterMode('seo'); setShowAddProduct(false); } }
                ].filter((sub) => hasAdminPermission(adminUser, sub.module, sub.level || 'view')).map((sub, i) => {
                  const isCurrent = activeTab === 'products' && (
                    (sub.label === 'All Product' && productFilterMode === 'all' && !showAddProduct) ||
                    (sub.label === 'Add Product' && showAddProduct) ||
                    (sub.label === 'Out of Stock' && productFilterMode === 'out_of_stock') ||
                    (sub.label === 'Out-of-Stock Requests' && activeTab === 'stock_requirements') ||
                    (sub.label === 'Inventory Management' && productFilterMode === 'inventory') ||
                    (sub.label === 'Product SEO' && productFilterMode === 'seo')
                  ) || (sub.label === 'Product Review' && activeTab === 'testimonials') ||
                  (sub.label === 'Import / Export CSV' && activeTab === 'data_management');

                  return (
                    <button
                      key={i}
                      onClick={() => {
                        sub.action();
                        setSidebarOpen(false);
                      }}
                      className={`w-full text-left px-2 py-1.5 text-[11px] font-semibold rounded-lg flex items-center gap-2 transition cursor-pointer ${
                        isCurrent
                          ? 'text-red-700 bg-red-50 font-bold'
                          : 'text-slate-400 hover:bg-slate-50 hover:text-slate-800'
                      }`}
                    >
                      <Circle size={5} fill={isCurrent ? '#dc2626' : 'transparent'} className={isCurrent ? 'text-red-600' : 'text-slate-300'} />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ORDERS ACCORDION */}
          <div className="space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 px-3 block">Sales Desk</span>
            <button
              onClick={() => setOrdersMenuOpen(!ordersMenuOpen)}
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <ShoppingBag size={14} className="text-slate-400" />
                <span>Orders Processing</span>
              </span>
              {ordersMenuOpen ? <ChevronUp size={12} className="text-slate-400" /> : <ChevronDown size={12} className="text-slate-400" />}
            </button>

            {ordersMenuOpen && (
              <div className="pl-6 space-y-1 pr-1 border-l border-slate-100 ml-4 animate-in slide-in-from-top-1 duration-150">
                {[
                  { label: 'All Orders', module: 'orders', action: () => { setActiveTab('orders'); setOrderSearchTerm(''); setOrderStatusFilter('All'); } },
                  { label: 'Pre Order Report', module: 'orders', action: () => { setActiveTab('orders'); setOrderStatusFilter('Pending'); } },
                  { label: 'GST Tax Invoices', module: 'invoices', action: () => { setActiveTab('invoice'); } }
                ].filter((sub) => hasAdminPermission(adminUser, sub.module, 'view')).map((sub, i) => {
                  const isCurrent = (activeTab === 'orders' && (
                    (sub.label === 'All Orders' && orderStatusFilter === 'All') ||
                    (sub.label === 'Pre Order Report' && orderStatusFilter === 'Pending')
                  )) || (sub.label === 'GST Tax Invoices' && activeTab === 'invoice');

                  return (
                    <button
                      key={i}
                      onClick={() => {
                        sub.action();
                        setSidebarOpen(false);
                      }}
                      className={`w-full text-left px-2 py-1.5 text-[11px] font-semibold rounded-lg flex items-center gap-2 transition cursor-pointer ${
                        isCurrent
                          ? 'text-red-700 bg-red-50 font-bold'
                          : 'text-slate-400 hover:bg-slate-50 hover:text-slate-800'
                      }`}
                    >
                      <Circle size={5} fill={isCurrent ? '#dc2626' : 'transparent'} className={isCurrent ? 'text-red-600' : 'text-slate-300'} />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Standalone Tax Invoice Direct Button */}
            {hasAdminPermission(adminUser, 'invoices', 'view') && <button
              onClick={() => {
                setActiveTab('invoice');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                activeTab === 'invoice'
                  ? 'bg-red-50 text-red-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <FileText size={14} className={activeTab === 'invoice' ? 'text-red-600' : 'text-slate-400'} />
                <span>GST Tax Invoices</span>
              </span>
              <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-black text-red-700">GST</span>
            </button>}
            {hasAdminPermission(adminUser, 'payments', 'view') && <button
              onClick={() => {
                setActiveTab('payments');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                activeTab === 'payments'
                  ? 'bg-red-50 text-red-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <CreditCard size={14} className={activeTab === 'payments' ? 'text-red-600' : 'text-slate-400'} />
                <span>Payment Activity</span>
              </span>
              {activeTab === 'payments' && <ChevronRight size={10} className="text-red-500" />}
            </button>}
          </div>

          {/* CUSTOMERS ACCORDION */}
          <div className="space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 px-3 block">Corporate CRM</span>
            <button
              onClick={() => setCustomersMenuOpen(!customersMenuOpen)}
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Users size={14} className="text-slate-400" />
                <span>Customers Directory</span>
              </span>
              {customersMenuOpen ? <ChevronUp size={12} className="text-slate-400" /> : <ChevronDown size={12} className="text-slate-400" />}
            </button>

            {customersMenuOpen && (
              <div className="pl-6 space-y-1 pr-1 border-l border-slate-100 ml-4 animate-in slide-in-from-top-1 duration-150">
                {[
                  { label: 'Pending Customers', module: 'customers', action: () => { setActiveTab('customers'); setCustomerSubTab('pending_reg'); } },
                  ...(canReadOrders ? [{ label: 'Customer Rankings', module: 'customers', action: () => setActiveTab('customer_rankings') }] : []),
                  { label: 'OTP Activity', module: 'customers', action: () => setActiveTab('otp_activity') },
                  { label: 'All Customers', module: 'customers', action: () => { setActiveTab('customers'); setCustomerSubTab('all'); } },
                  { label: 'Import / Export CSV', module: 'data_management', action: () => { setActiveTab('data_management'); } },
                  { label: 'Dead Customers', module: 'customers', action: () => { setActiveTab('customers'); setCustomerSubTab('dead'); } },
                  { label: 'Referral Customers', module: 'customers', action: () => { setActiveTab('customers'); setCustomerSubTab('referral'); } },
                  { label: 'Cashback Management', module: 'cashbacks', action: () => { setActiveTab('cashbacks'); } },
                  { label: 'Pending Registration', module: 'customers', action: () => { setActiveTab('customers'); setCustomerSubTab('pending_reg'); } }
                ].filter((sub) => hasAdminPermission(adminUser, sub.module, 'view')).map((sub, i) => {
                  const isCurrent = (sub.label === 'Customer Rankings' && activeTab === 'customer_rankings') || (sub.label === 'OTP Activity' && activeTab === 'otp_activity') || (activeTab === 'customers' && (
                    (sub.label === 'Pending Customers' && customerSubTab === 'pending_reg') ||
                    (sub.label === 'All Customers' && customerSubTab === 'all') ||
                    (sub.label === 'Dead Customers' && customerSubTab === 'dead') ||
                    (sub.label === 'Referral Customers' && customerSubTab === 'referral') ||
                    (sub.label === 'Pending Registration' && customerSubTab === 'pending_reg')
                  )) || (sub.label === 'Cashback Management' && activeTab === 'cashbacks') ||
                  (sub.label === 'Import / Export CSV' && activeTab === 'data_management');

                  return (
                    <button
                      key={i}
                      onClick={() => {
                        sub.action();
                        setSidebarOpen(false);
                      }}
                      className={`w-full text-left px-2 py-1.5 text-[11px] font-semibold rounded-lg flex items-center gap-2 transition cursor-pointer ${
                        isCurrent
                          ? 'text-red-700 bg-red-50 font-bold'
                          : 'text-slate-400 hover:bg-slate-50 hover:text-slate-800'
                      }`}
                    >
                      <Circle size={5} fill={isCurrent ? '#dc2626' : 'transparent'} className={isCurrent ? 'text-red-600' : 'text-slate-300'} />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* OTHERS / CONFIG GROUP */}
          <div className="space-y-1 pt-2 border-t border-slate-100">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 px-3 block">Configuration & CMS</span>
            {[
              { id: 'enquiry', label: 'Inquiries Box', icon: Mail },
              { id: 'coupons', label: 'Promo Coupons', icon: Tag },
              { id: 'categories', label: 'Categories Range', icon: Tag },
              { id: 'brands', label: 'Brands Partner', icon: Tag },
              { id: 'faq', label: 'FAQ CMS Editor', icon: FileText },
              { id: 'banners', label: 'Banner Manager', icon: ImageIcon },
              { id: 'blog', label: 'Blogs CMS Editor', icon: FileText },
              { id: 'staff', label: 'Staff Logins', icon: Users },
              { id: 'suppliers', label: 'Suppliers directory', icon: Users },
              { id: 'app_store', label: 'Integration Apps', icon: Globe },
              { id: 'settings', label: 'Storefront config', icon: Settings },
              { id: 'logs', label: 'Action Logs', icon: Activity }
            ].filter((item) => hasAdminPermission(adminUser, item.id, 'view')).map(item => {
              const Icon = item.icon;
              const isCurrent = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                    isCurrent
                      ? 'bg-red-50 text-red-700'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={14} className={isCurrent ? 'text-red-600' : 'text-slate-400'} />
                    <span>{item.label}</span>
                  </span>
                  {isCurrent && <ChevronRight size={10} className="text-red-500" />}
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-100 pt-3">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
            >
              <LogOut size={14} />
              <span>Terminate Session</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* MASTER CONTENT CONTAINER */}
      <main className="min-w-0 flex-1 lg:pl-64 pt-16 lg:pt-0 min-h-dvh flex flex-col">
        {/* Top bar header */}
        <header className="hidden h-16 items-center justify-between bg-white border-b border-slate-200 px-8 shrink-0 lg:flex">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-black uppercase text-emerald-700 border border-emerald-100">
              Surveillance Node Active
            </span>
            <DatabaseStatusBadge status={databaseConnection} />
            {hasHydratedAdminState && (
              <span className="text-[10px] font-bold text-slate-500">
                Admin settings {adminStateSaveStatus === 'saving' ? 'saving…' : adminStateSaveStatus === 'error' ? 'save failed' : adminStateSaveStatus === 'saved' ? 'saved' : ''}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 text-xs font-bold text-slate-600">
            <span>Store ID: <span className="text-slate-900 font-black font-mono">#ITSAATHI-99</span></span>
            <span className="h-4 w-px bg-slate-200" />
            <span>Role: <span className="text-red-700 font-black uppercase">{adminUser?.role || 'admin'}</span></span>
          </div>
        </header>

        {/* Switch tab contents */}
        <div className="min-w-0 flex-1 p-3 sm:p-6 md:p-8 overflow-auto">
          <div className="mb-4 flex justify-end lg:hidden">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <DatabaseStatusBadge status={databaseConnection} />
              {hasHydratedAdminState && (
                <span className="text-[10px] font-bold text-slate-500">
                  Admin settings {adminStateSaveStatus === 'saving' ? 'saving…' : adminStateSaveStatus === 'error' ? 'save failed' : adminStateSaveStatus === 'saved' ? 'saved' : ''}
                </span>
              )}
            </div>
          </div>
          {['limited', 'unavailable'].includes(databaseConnection) && (
            <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
              <p className="font-bold">{databaseConnection === 'limited'
                ? 'The hosting account has reached its hourly database connection limit.'
                : 'The database is temporarily unavailable.'}</p>
              <p className="mt-2">Reconnecting automatically. Your admin modules will load when the database is available.</p>
              <button type="button" onClick={checkDatabaseConnection} className="mt-3 rounded-lg border border-amber-400 bg-white px-3 py-2 font-semibold">Check status</button>
            </div>
          )}
          {!hasHydratedAdminState && !contentError && ['checking', 'connected'].includes(databaseConnection) && (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm font-semibold text-slate-500">
              Loading your authorized admin modules…
            </div>
          )}
          {hasHydratedAdminState && !hasAdminPermission(adminUser, activePermissionModule, 'view') && (
            <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-800">
              No admin modules are assigned to this account yet. Ask an administrator to grant access.
            </div>
          )}
          {[contentError && 'Store settings: ' + contentError, catalogError && 'Products: ' + catalogError,
            enquiryError && 'Enquiries: ' + enquiryError, staffError && 'Staff: ' + staffError].filter(Boolean).map(message => (
            <p role="alert" key={message} className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{message}</p>
          ))}
          {syncReady && (
            <div className="mb-3 flex justify-end">
              <button type="button" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60"
                disabled={isFetchingCustomers || isFetchingOrders}
                onClick={refreshAll}>
                {isFetchingCustomers || isFetchingOrders ? 'Refreshing...' : 'Refresh data'}
              </button>
            </div>
          )}
          {hasHydratedAdminState && customersError && ['dashboard', 'customers', 'cashbacks'].includes(activeTab) && (
            <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              Customers could not be refreshed: {customersError}
            </div>
          )}
          {hasHydratedAdminState && ordersError && (activeTab === 'dashboard' || activeTab === 'orders') && (
            <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              Orders could not be refreshed: {ordersError}. New orders may not appear until the connection is restored.
            </div>
          )}
          {hasHydratedAdminState && activeTab === 'dashboard' && hasAdminPermission(adminUser, 'dashboard', 'view') && (
            <DashboardView
              orders={orders}
              customers={customers}
              products={productsList}
              enquiries={enquiries}
              suppliers={suppliersList}
              brands={brandsList}
              testimonials={testimonialsList}
              imageMap={imageMap}
              lowStockLimit={storeSettings.lowStockLimit}
              canView={module => hasAdminPermission(adminUser, module, 'view')}
              setActiveTab={(tab, filter) => {
                if (tab === 'orders') {
                  setOrderSearchTerm('');
                  setOrderStatusFilter(filter || 'All');
                }
                if (tab === 'customers') setCustomerSubTab('all');
                if (tab === 'inventory' || tab === 'products') {
                  setProductFilterMode(tab === 'inventory' ? 'inventory' : 'all');
                  setShowAddProduct(false);
                  setSearchTerm('');
                  setSelectedCategory('All');
                  setSelectedStatus(filter || 'All');
                  setCurrentPage(1);
                  tab = 'products';
                }
                setActiveTab(tab);
              }}
            />
          )}

          {hasHydratedAdminState && activeTab === 'orders' && hasAdminPermission(adminUser, 'orders', 'view') && (
            <fieldset disabled={!hasAdminPermission(adminUser, 'orders', 'manage')} className="min-w-0 border-0 p-0">
            <OrdersView
              orders={orders}
              setOrders={setOrders}
              isFetchingOrders={isFetchingOrders}
              orderSearchTerm={orderSearchTerm}
              setOrderSearchTerm={setOrderSearchTerm}
              orderStatusFilter={orderStatusFilter}
              setOrderStatusFilter={setOrderStatusFilter}
              updateOrderStatus={updateOrderStatus}
              deleteOrder={deleteOrder}
              showToast={showToast}
              onGenerateTaxInvoice={(order) => {
                setSelectedOrderForInvoice(order);
                setActiveTab('invoice');
              }}
            />
            </fieldset>
          )}

          {hasHydratedAdminState && activeTab === 'invoice' && hasAdminPermission(adminUser, 'invoices', 'view') && (
            <fieldset disabled={!hasAdminPermission(adminUser, 'invoices', 'manage')} className="min-w-0 border-0 p-0">
            <TaxInvoiceView
              orders={orders}
              showToast={showToast}
              selectedOrderForInvoice={selectedOrderForInvoice}
              storeSettings={storeSettings} gstRate={storeSettings.gstRate ?? 18}
            />
            </fieldset>
          )}

          {hasHydratedAdminState && activeTab === 'payments' && hasAdminPermission(adminUser, 'payments', 'view') && (
            <PaymentsView
              showToast={showToast}
              canManageGateway={hasAdminPermission(adminUser, 'settings', 'manage')}
            />
          )}

          {hasHydratedAdminState && activeTab === 'products' && hasAdminPermission(adminUser, 'products', 'view') && (
            <fieldset disabled={!catalogReady || !hasAdminPermission(adminUser, 'products', 'manage')} className="min-w-0 border-0 p-0">
            <ProductsView
              products={productsList}
              setProducts={setProductsList}
              persistProducts={persistProductCatalog}
              persistProductUpdate={persistProductUpdate}
              saveBulkProducts={saveBulkProducts}
              imageMap={imageMap}
              isFetchingImages={isFetchingImages}
              fetchProductImages={refreshAll}
              openInsertModal={openInsertModal}
              currentPage={currentPage}
              setCurrentPage={setCurrentPage}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              selectedStatus={selectedStatus}
              setSelectedStatus={setSelectedStatus}
              showToast={showToast}
              productFilterMode={productFilterMode}
              setProductFilterMode={setProductFilterMode}
              showAddProduct={showAddProduct}
              setShowAddProduct={setShowAddProduct}
              categoryRecords={categoriesList}
            />
            </fieldset>
          )}

          {hasHydratedAdminState && activeTab === 'customer_rankings' && canReadOrders && hasAdminPermission(adminUser, 'customers', 'view') && (
            <CustomerRankings canMessage={hasAdminPermission(adminUser, 'customers', 'manage')} session={adminUser} />
          )}

          {hasHydratedAdminState && activeTab === 'otp_activity' && hasAdminPermission(adminUser, 'customers', 'view') && (
            <OtpActivity getHeaders={getHeaders} canManage={hasAdminPermission(adminUser, 'customers', 'manage')} />
          )}
          {hasHydratedAdminState && activeTab === 'customers' && hasAdminPermission(adminUser, 'customers', 'view') && (
            <fieldset disabled={!hasAdminPermission(adminUser, 'customers', 'manage')} className="min-w-0 border-0 p-0">
            <CustomersView
              customers={customers}
              setCustomers={setCustomers}
              isFetchingCustomers={isFetchingCustomers}
              fetchCustomers={fetchCustomers}
              showToast={showToast}
              canManageCashbacks={hasAdminPermission(adminUser, 'cashbacks', 'manage')}
              initialSubTab={customerSubTab}
            />
            </fieldset>
          )}

          {hasHydratedAdminState && activeTab === 'data_management' && hasAdminPermission(adminUser, 'data_management', 'view') && (
            <DataManagementView
              products={productsList}
              setProductsList={setProductsList}
              customers={customers}
              setCustomersList={(newList) => {
                setCustomers(newList);
                localStorage.setItem('admin_customers', JSON.stringify(newList));
              }}
              orders={orders}
              setOrdersList={setOrders}
              coupons={couponsList}
              setCouponsList={setCouponsList}
              categories={categoriesList}
              setCategoriesList={setCategoriesList}
              brands={brandsList}
              setBrandsList={setBrandsList}
              staff={staffList}
              setStaffList={setStaffList}
              banners={bannersList}
              setBannersList={setBannersList}
              blogs={blogsList}
              setBlogsList={setBlogsList}
              faqs={faqsList}
              setFaqsList={setFaqsList}
              testimonials={testimonialsList}
              setTestimonialsList={setTestimonialsList}
              suppliers={suppliersList}
              setSuppliersList={setSuppliersList}
              logisticsZones={logisticsZones}
              setLogisticsZones={setLogisticsZones}
              apps={appsList}
              setAppsList={setAppsList}
              systemLogs={systemLogs}
              setSystemLogs={setSystemLogs}
              enquiries={enquiries}
              setEnquiriesList={setEnquiries}
              productImages={imageMap}
              fetchProductImages={fetchProductImages}
              storeSettings={storeSettings}
              setStoreSettings={setStoreSettings}
              showToast={showToast}
              canManage={hasAdminPermission(adminUser, 'data_management', 'manage')}
            />
          )}

          {hasHydratedAdminState && activeTab === 'stock_requirements' && hasAdminPermission(adminUser, 'stock_requirements', 'view') && (
            <fieldset disabled={!hasAdminPermission(adminUser, 'stock_requirements', 'manage')} className="min-w-0 border-0 p-0">
              <StockRequirementsView />
            </fieldset>
          )}

          {/* Grouped lesser tabs inside OtherModulesView */}
          {hasHydratedAdminState && activeTab !== 'dashboard' && activeTab !== 'orders' && activeTab !== 'products' && activeTab !== 'customers' && activeTab !== 'otp_activity' && activeTab !== 'data_management' && activeTab !== 'stock_requirements' && activeTab !== 'payments' && activeTab !== 'invoice' && hasAdminPermission(adminUser, activePermissionModule, 'view') && (
            <fieldset disabled={!hasAdminPermission(adminUser, activePermissionModule, 'manage')} className="min-w-0 border-0 p-0">
            <OtherModulesView
              activeTab={activeTab}
              staffList={staffList} setStaffList={setStaffList}
              customers={customers} setCustomers={setCustomers}
              productsList={productsList} setProductsList={setProductsList}
              categoriesList={categoriesList} setCategoriesList={setCategoriesList}
              brandsList={brandsList} setBrandsList={setBrandsList}
              couponsList={couponsList} setCouponsList={setCouponsList}
              bannersList={bannersList} setBannersList={setBannersList}
              blogsList={blogsList} setBlogsList={setBlogsList}
              faqsList={faqsList} setFaqsList={setFaqsList}
              testimonialsList={testimonialsList} setTestimonialsList={setTestimonialsList}
              suppliersList={suppliersList} setSuppliersList={setSuppliersList}
              logisticsZones={logisticsZones} setLogisticsZones={setLogisticsZones}
              appsList={appsList} setAppsList={setAppsList}
              systemLogs={systemLogs} setSystemLogs={setSystemLogs}
              storeSettings={storeSettings} setStoreSettings={setStoreSettings}
              enquiries={enquiries} setEnquiries={setEnquiries}
              showToast={showToast}
              canManageCashback={hasAdminPermission(adminUser, 'cashbacks', 'manage')}
              canManageSettings={hasAdminPermission(adminUser, 'settings', 'manage')}
            />
            </fieldset>
          )}
        </div>
      </main>

      {/* PRODUCT PHOTO EDITOR */}
      {isModalOpen && activeProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Product Photos</span>
                <h3 className="text-sm font-black text-slate-900">Product: {activeProduct.name}</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 transition"
              >
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleImageSubmit} className="p-6 space-y-4 font-semibold text-slate-700">
              {modalError && (
                <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-xs text-red-700 border border-red-100">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-2 text-xs">
                <ProductPhoto product={activeProduct} images={imageMap} className="h-12 w-12 object-contain" />
                <span>Save a copy in the store database. Saving a new photo replaces the current one.</span>
              </div>
              {/* Toggle upload method */}
              <div className="flex gap-2 rounded-xl bg-slate-100 p-1 border">
                <button
                  type="button"
                  onClick={() => {
                    setInsertMethod('upload');
                    setModalError('');
                  }}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    insertMethod === 'upload' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Upload File (Cloudinary)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInsertMethod('url');
                    setModalError('');
                  }}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    insertMethod === 'url' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Paste Web Image URL
                </button>
              </div>

              {insertMethod === 'upload' ? (
                /* DRAG AND DROP ZONE */
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 transition text-center ${
                    isDragActive ? 'border-red-500 bg-red-50/50' : 'border-slate-200 hover:border-red-300'
                  }`}
                >
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileChange}
                  />

                  {filePreview ? (
                    <div className="space-y-3">
                      <img
                        src={filePreview}
                        alt="Preview"
                        className="mx-auto h-32 w-32 rounded-xl object-cover border bg-slate-50 shadow-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setFilePreview('');
                        }}
                        className="text-xs font-black text-red-600 hover:underline inline-flex items-center gap-1"
                      >
                        <X size={12} />
                        Clear Selected
                      </button>
                    </div>
                  ) : (
                    <label htmlFor="file-upload" className="cursor-pointer space-y-2">
                      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600 border border-red-100">
                        <Upload size={16} />
                      </div>
                      <div className="text-xs text-slate-500">
                        <span className="font-black text-red-600 hover:underline">Click to browse file</span> or drag image here
                      </div>
                      <div className="text-[10px] text-slate-400 font-bold">PNG, JPG, JPEG, WEBP (Max 5MB)</div>
                    </label>
                  )}
                </div>
              ) : (
                /* EXTERNAL URL */
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <LinkIcon size={12} className="text-slate-400" />
                    Web Image Link URL
                  </label>
                  <input
                    type="url"
                    className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none focus:border-red-500"
                    placeholder="https://images.unsplash.com/photo-1557597774-9d273605dfa9"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                  />
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2 border-t border-slate-100 pt-4 justify-between">
                <div>
                  {photoSources(activeProduct, imageMap).length > 0 && (
                    <button
                      type="button"
                      onClick={handleImageDelete}
                      disabled={isSubmitting}
                      className="rounded-xl border border-red-200 text-red-600 hover:bg-red-50 px-4 py-2 text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-red-700 transition disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? 'Saving...' : 'Save Photo'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

// Render root
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AdminApp />
  </React.StrictMode>
);
