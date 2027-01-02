import { MIN_ORDER } from '../../../shared/orderPolicy.mjs'
import { storeGstRate } from '../utils/invoiceTax.js'
import useLiveRecords from '../hooks/useLiveRecords.js';
import React, { useEffect, useState } from 'react';
import { apiFetch } from '../utils/api.js';
import ShipmozoIntegration from './ShipmozoIntegration.jsx';
import AiSensyIntegration from './AiSensyIntegration.jsx';
import InstagramIntegration from './InstagramIntegration.jsx';
import FounderPhotoSettings from './FounderPhotoSettings.jsx';
import {
  Users,
  ShieldAlert,
  Tag,
  Plus,
  Trash2,
  Pencil,
  X,
  Calendar,
  Truck,
  Database,
  FileText,
  Activity,
  Globe,
  PlusCircle,
  HelpCircle,
  MessageSquare,
  Gift,
  AlertCircle,
  CheckCircle,
  Settings,
  Mail,
  Sliders
} from 'lucide-react';
import {
  ADMIN_PERMISSION_IDS,
  ADMIN_PERMISSION_GROUPS,
  createEmptyAdminPermissions,
  normalizeAdminPermissions,
  resolveAdminPermissions,
} from '../utils/adminPermissions.js';

const PermissionEditor = ({ permissions, onChange }) => (
  <div className="max-h-80 space-y-3 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3">
    <p className="text-[10px] leading-relaxed text-slate-500">
      View allows opening and reading a module. Manage includes View and allows changes. Full backup/restore grants broad access across all modules.
    </p>
    {ADMIN_PERMISSION_GROUPS.map((group) => (
      <div key={group.label}>
        <h4 className="mb-1 text-[9px] font-black uppercase tracking-wide text-slate-500">{group.label}</h4>
        <div className="space-y-1">
          {group.modules.map((module) => {
            const value = permissions[module.id] || { view: false, manage: false };
            const disabled = module.adminOnly;
            return (
              <div key={module.id} className="grid grid-cols-[minmax(0,1fr)_52px_58px] items-center gap-1 text-[10px]">
                <span className={disabled ? 'text-slate-400' : 'font-semibold text-slate-700'}>{module.label}</span>
                <label className="flex items-center gap-1 text-slate-500">
                  <input
                    type="checkbox"
                    checked={value.view}
                    disabled={disabled}
                    onChange={(event) => onChange(module.id, 'view', event.target.checked)}
                    aria-label={`${module.label} view access`}
                  />
                  View
                </label>
                <label className="flex items-center gap-1 text-slate-500">
                  <input
                    type="checkbox"
                    checked={value.manage}
                    disabled={disabled}
                    onChange={(event) => onChange(module.id, 'manage', event.target.checked)}
                    aria-label={`${module.label} manage access`}
                  />
                  Manage
                </label>
              </div>
            );
          })}
        </div>
      </div>
    ))}
  </div>
);

export default function OtherModulesView({
  activeTab,
  staffList, setStaffList,
  customers = [], setCustomers,
  productsList = [], setProductsList,
  categoriesList, setCategoriesList,
  brandsList, setBrandsList,
  couponsList, setCouponsList,
  bannersList, setBannersList,
  blogsList, setBlogsList,
  faqsList, setFaqsList,
  testimonialsList, setTestimonialsList,
  suppliersList, setSuppliersList,
  logisticsZones, setLogisticsZones,
  appsList, setAppsList,
  systemLogs, setSystemLogs,
  storeSettings, setStoreSettings,
  enquiries, setEnquiries,
  showToast,
  canManageCashback = false,
  canManageSettings = false
}) {
  
  // Local Form state managers
  const [shipmozoConnected, setShipmozoConnected] = useState(null);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('staff');
  const [newStaffPermissions, setNewStaffPermissions] = useState(createEmptyAdminPermissions);
  const [editingStaffId, setEditingStaffId] = useState(null);
  const [staffPermissionDraft, setStaffPermissionDraft] = useState(createEmptyAdminPermissions);
  const [isSavingStaffPermissions, setIsSavingStaffPermissions] = useState(false);
  const [isRegisteringStaff, setIsRegisteringStaff] = useState(false);
  const [staffPhoneDrafts, setStaffPhoneDrafts] = useState({});

  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryNameDraft, setCategoryNameDraft] = useState('');
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandDesc, setNewBrandDesc] = useState('');

  const [editingCoupon, setEditingCoupon] = useState(null);
  const [couponMinimum, setCouponMinimum] = useState(MIN_ORDER);
  const [couponLimit, setCouponLimit] = useState(100);
  const [couponExpiry, setCouponExpiry] = useState('');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponAmount, setNewCouponAmount] = useState(10);
  const [newCouponType, setNewCouponType] = useState('percentage');
  const [testCouponInput, setTestCouponInput] = useState('');
  const [testResult, setTestResult] = useState('');

  const [cashbackAmount, setCashbackAmount] = useState(() => String(Number(storeSettings?.cashbackPerDeliveredOrder ?? 0)));
  const [adjustCashbackUserId, setAdjustCashbackUserId] = useState('');
  const [adjustCashbackAmount, setAdjustCashbackAmount] = useState('100');
  const [cashbackTransactions, , isLoadingCashbackTransactions, cashbackTransactionsError, refreshTransactions] =
    useLiveRecords('/api/wallet/admin/transactions?limit=100', 'transactions', activeTab === 'cashbacks');

  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');

  const [bannerForm, setBannerForm] = useState({
    title: '',
    description: '',
    image: '',
    link: '/shop',
    priority: 1,
    status: 'Active',
  });
  const [editingBannerId, setEditingBannerId] = useState(null);

  const [newBlogTitle, setNewBlogTitle] = useState('');
  const [newBlogSummary, setNewBlogSummary] = useState('');
  const [newBlogContent, setNewBlogContent] = useState('');
  const [newBlogImage, setNewBlogImage] = useState('');
  const [newBlogAuthor, setNewBlogAuthor] = useState('Adarsh Jain');
  const [newBlogStatus, setNewBlogStatus] = useState('Published');
  const [editingBlogId, setEditingBlogId] = useState(null);

  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierPhone, setNewSupplierPhone] = useState('');
  const [newSupplierBal, setNewSupplierBal] = useState(0);

  useEffect(() => {
    setCashbackAmount(String(Number(storeSettings?.cashbackPerDeliveredOrder ?? 0)));
  }, [storeSettings?.cashbackPerDeliveredOrder]);

  // Helper log action
  const logAction = (user, type, module, details) => {
    const newLog = {
      id: `LOG-${Math.floor(1000 + Math.random() * 9000)}`,
      user,
      type,
      module,
      details,
      date: new Date().toISOString()
    };
    setSystemLogs(prev => [newLog, ...prev]);
  };

  // Staff managers
  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!newStaffName.trim() || !newStaffEmail.trim() || !newStaffPhone.trim() || newStaffPassword.length < 8) {
      showToast('Provide a name, valid email, mobile number, and password with at least 8 characters.', 'error');
      return;
    }
    if (!ADMIN_PERMISSION_IDS.some((moduleId) => moduleId !== 'staff' && newStaffPermissions[moduleId]?.view)) {
      showToast('Select at least one module permission before registering this staff account.', 'error');
      return;
    }
    setIsRegisteringStaff(true);
    try {
      const response = await apiFetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newStaffName.trim(),
          email: newStaffEmail.trim(),
          phone: newStaffPhone.trim(),
          password: newStaffPassword,
          role: newStaffRole,
          permissions: newStaffPermissions,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.staff) {
        throw new Error(payload.message || `Staff registration failed (${response.status})`);
      }
      setStaffList((current) => [...current.filter((member) => member.id !== payload.staff.id), payload.staff]);
      logAction('Admin', 'Create', 'Staff', `Created database login for ${payload.staff.name}`);
      showToast(`Staff login created for ${payload.staff.name}`);
      setNewStaffName('');
      setNewStaffEmail('');
      setNewStaffPhone('');
      setNewStaffPassword('');
      setNewStaffRole('staff');
      setNewStaffPermissions(createEmptyAdminPermissions());
    } catch (error) {
      showToast(error.message || 'Staff login could not be created.', 'error');
    } finally {
      setIsRegisteringStaff(false);
    }
  };

  const updatePermissionDraft = (setDraft, moduleId, level, enabled) => {
    setDraft((current) => {
      const permissions = normalizeAdminPermissions(current);
      const next = { ...permissions[moduleId] };
      if (level === 'manage') {
        next.manage = enabled;
        if (enabled) next.view = true;
      } else {
        next.view = enabled;
        if (!enabled) next.manage = false;
      }
      return { ...permissions, [moduleId]: next };
    });
  };

  const saveStaffPermissions = async (member) => {
    setIsSavingStaffPermissions(true);
    try {
      const response = await apiFetch(`/api/staff/${encodeURIComponent(member.id)}/permissions`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions: staffPermissionDraft }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.staff) {
        throw new Error(payload.message || 'Could not save staff permissions.');
      }
      setStaffList((current) => current.map((item) => item.id === member.id ? payload.staff : item));
      setEditingStaffId(null);
      showToast(`Access permissions saved for ${member.name}.`);
    } catch (error) {
      showToast(error.message || 'Could not save staff permissions.', 'error');
    } finally {
      setIsSavingStaffPermissions(false);
    }
  };

  const saveStaffPhone = async (member) => {
    const phone = String(staffPhoneDrafts[member.id] ?? member.phone ?? '').trim();
    try {
      const response = await apiFetch(`/api/staff/${encodeURIComponent(member.id)}/phone`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.staff) throw new Error(payload.message || 'Could not save staff mobile number.');
      setStaffList((current) => current.map((item) => item.id === member.id ? payload.staff : item));
      setStaffPhoneDrafts((current) => ({ ...current, [member.id]: payload.staff.phone }));
      showToast(`Mobile number saved for ${member.name}.`);
    } catch (error) {
      showToast(error.message || 'Could not save staff mobile number.', 'error');
    }
  };

  const toggleStaffStatus = async (member) => {
    const status = member.status === 'Active' ? 'Suspended' : 'Active';
    try {
      const response = await apiFetch(`/api/staff/${encodeURIComponent(member.id)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || 'Could not update staff access.');
      setStaffList((current) => current.map((item) => item.id === member.id ? payload.staff : item));
      logAction('Admin', 'Edit', 'Staff', `Changed ${member.name} access to ${status}`);
      showToast(`Staff access changed to ${status}`);
    } catch (error) {
      showToast(error.message || 'Could not update staff access.', 'error');
    }
  };

  // Categories & Brands
  const handleAddCategory = (e) => {
    e.preventDefault();
    const categoryName = newCategoryName.trim();
    if (!categoryName) return;
    if (categoriesList.some((category) => category.name.trim().toLowerCase() === categoryName.toLowerCase())) {
      showToast(`Category "${categoryName}" already exists.`, 'error');
      return;
    }
    const newCat = {
      id: `CAT-${Date.now()}`,
      name: categoryName,
      displayOrder: categoriesList.length + 1,
      status: 'Active',
      count: 0
    };
    setCategoriesList(prev => [...prev, newCat]);
    logAction('Admin', 'Create', 'Catalog', `Added new product category: ${newCategoryName}`);
    showToast(`Category "${categoryName}" registered successfully`);
    setNewCategoryName('');
  };

  const handleRenameCategory = (category) => {
    const name = categoryNameDraft.trim();
    if (!name) {
      showToast('Category name is required.', 'error');
      return;
    }
    if (categoriesList.some((item) => item.id !== category.id && item.name.trim().toLowerCase() === name.toLowerCase())) {
      showToast(`Category "${name}" already exists.`, 'error');
      return;
    }
    const oldName = category.name;
    setCategoriesList((current) => current.map((item) => item.id === category.id ? { ...item, name } : item));
    setProductsList?.((current) => current.map((product) => {
      const ids = product.categoryIds || [];
      const oldNames = product.categories || [product.category];
      const matchesId = ids.includes(category.id);
      const nextCategories = matchesId
        ? ids.map((id, index) => id === category.id ? name : oldNames[index]).filter(Boolean)
        : oldNames.map((item) => item === oldName ? name : item).filter(Boolean);
      const nextPrimary = ids.length
        ? (ids[0] === category.id ? name : oldNames[0] || product.category)
        : (product.category === oldName ? name : product.category);
      return { ...product, category: nextPrimary, categories: nextCategories };
    }));
    logAction('Admin', 'Edit', 'Catalog', `Renamed category "${oldName}" to "${name}"`);
    showToast(`Category renamed to "${name}". Saving to database…`);
    setEditingCategoryId(null);
    setCategoryNameDraft('');
  };

  const handleAddBrand = (e) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    const newBrd = {
      id: `BRD0${brandsList.length + 1}`,
      name: newBrandName,
      status: 'Active',
      slug: newBrandName.toLowerCase().replace(/\s+/g, '-'),
      desc: newBrandDesc || 'Authorized products brand partner'
    };
    setBrandsList(prev => [...prev, newBrd]);
    logAction('Admin', 'Create', 'Catalog', `Added brand partner: ${newBrandName}`);
    showToast(`Brand partner "${newBrandName}" registered successfully`);
    setNewBrandName('');
    setNewBrandDesc('');
  };

  // Coupon manager
  const fillCoupon = (coupon = null) => {
    setEditingCoupon(coupon?.id ?? null);
    setNewCouponCode(coupon?.code || '');
    setNewCouponType(coupon?.discountType || 'percentage');
    setNewCouponAmount(coupon?.discountAmount ?? 10);
    setCouponMinimum(Math.max(MIN_ORDER, coupon?.minPurchase || 0));
    setCouponLimit(coupon ? coupon.maxUsage ?? '' : 100);
    setCouponExpiry(coupon?.expiryDate || '');
    setTestResult('');
  };

  const handleAddCoupon = (e) => {
    e.preventDefault();
    const code = newCouponCode.trim().toUpperCase();
    if (!code || couponsList.some(c => c.id !== editingCoupon && c.code.trim().toUpperCase() === code)) {
      showToast('Enter a unique coupon code.', 'error');
      return;
    }
    const fields = { code, discountType: newCouponType, discountAmount: Number(newCouponAmount),
      minPurchase: Number(couponMinimum), maxUsage: couponLimit === '' ? null : Number(couponLimit),
      expiryDate: couponExpiry };
    setCouponsList(prev => editingCoupon !== null
      ? prev.map(c => c.id === editingCoupon ? { ...c, ...fields } : c)
      : [...prev, { ...fields, id: crypto.randomUUID(), usageCount: 0, status: 'Active' }]);
    logAction('Admin', editingCoupon !== null ? 'Update' : 'Create', 'Marketing', 'Coupon ' + code);
    fillCoupon();
    showToast('Coupon ' + code + ' saved.');
  };

  const handleTestCoupon = async () => {
    const codeUpper = testCouponInput.trim().toUpperCase();
    const coupon = couponsList.find(item => item.code === codeUpper);
    if (!codeUpper || !coupon) {
      setTestResult('Invalid or unavailable coupon code.');
      return;
    }
    try {
      const response = await apiFetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeUpper, cartTotal: Math.max(MIN_ORDER, Number(coupon.minPurchase) || 0) }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || `Coupon validation failed (${response.status})`);
      }
      setTestResult(payload.valid
        ? `VALID! ${payload.coupon.discountAmount}${payload.coupon.discountType === 'percentage' ? '%' : ' ₹'} discount.`
        : `INVALID! ${payload.message || 'Coupon is unavailable.'}`);
    } catch (error) {
      setTestResult(`Validation failed: ${error.message || 'Unable to reach the coupon service.'}`);
    }
  };

  // Cashback config
  const handleSaveCashbackAmount = () => {
    const rewardAmount = Number(cashbackAmount);
    if (!Number.isFinite(rewardAmount) || rewardAmount < 0 || rewardAmount > 1000000) {
      showToast('Reward must be between ₹0 and ₹10,00,000.', 'error');
      return;
    }
    setCashbackAmount(String(rewardAmount));
    setStoreSettings(prev => ({ ...prev, cashbackPerDeliveredOrder: rewardAmount }));
    logAction('Admin', 'Edit', 'Marketing', `Set cashback reward to ₹${rewardAmount} per delivered order`);
    showToast(`Cashback reward saved: ₹${rewardAmount} per delivered order.`);
  };

  const [editingBalance, setEditingBalance] = useState(null);
  const [balanceSearch, setBalanceSearch] = useState('');
  const handleAdjustCashback = async (e) => {
    e.preventDefault();
    if (!adjustCashbackUserId) {
      showToast('Please specify target account.', 'error');
      return;
    }
    const target = customers.find(customer =>
      customer._id === adjustCashbackUserId ||
      customer.email?.toLowerCase() === adjustCashbackUserId.trim().toLowerCase()
    );
    if (!target) {
      showToast('Customer not found in the database.', 'error');
      return;
    }

    try {
      const response = await apiFetch(`/api/wallet/admin/customers/${encodeURIComponent(target._id)}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(adjustCashbackAmount),
          note: 'Admin manual wallet adjustment',
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.user) {
        throw new Error(payload.message || `Cashback update failed (${response.status})`);
      }

      const updatedCustomers = customers.map(customer =>
        customer._id === payload.user._id ? { ...customer, ...payload.user } : customer
      );
      setCustomers?.(updatedCustomers);
      localStorage.setItem('admin_customers', JSON.stringify(updatedCustomers));
      logAction('Admin', Number(adjustCashbackAmount) >= 0 ? 'Credit' : 'Debit', 'Marketing', `Adjusted wallet balance for customer ${target._id} by ₹${adjustCashbackAmount}`);
      showToast(`Wallet balance updated to ₹${payload.user.cashbackBalance} for ${payload.user.name}.`);
      setAdjustCashbackUserId('');
      refreshTransactions();
    } catch (error) {
      showToast(error.message || 'Cashback update failed.', 'error');
    }
  };

  // FAQ CRUD
  const handleAddFaq = (e) => {
    e.preventDefault();
    if (!newFaqQuestion.trim() || !newFaqAnswer.trim()) return;
    const newFaq = {
      id: `FAQ0${faqsList.length + 1}`,
      question: newFaqQuestion,
      answer: newFaqAnswer
    };
    setFaqsList(prev => [...prev, newFaq]);
    logAction('Admin', 'Create', 'CMS', `Added FAQ card: ${newFaqQuestion}`);
    showToast('New FAQ accordion card registered.');
    setNewFaqQuestion('');
    setNewFaqAnswer('');
  };

  // Banner CRUD
  const handleSaveBanner = (e) => {
    e.preventDefault();
    if (!bannerForm.title.trim() || !bannerForm.image.trim()) {
      showToast('Banner title and image URL are required.', 'error');
      return;
    }
    const banner = {
      ...bannerForm,
      id: editingBannerId || `BNR-${Date.now()}`,
      title: bannerForm.title.trim(),
      description: bannerForm.description.trim(),
      image: bannerForm.image.trim(),
      link: bannerForm.link.trim(),
      priority: Number(bannerForm.priority) || 0,
    };
    setBannersList((previous) => editingBannerId
      ? previous.map((item) => item.id === editingBannerId ? banner : item)
      : [...previous, banner]);
    logAction('Admin', editingBannerId ? 'Edit' : 'Create', 'CMS', `${editingBannerId ? 'Updated' : 'Created'} banner: ${banner.title}`);
    showToast(`Banner "${banner.title}" ${editingBannerId ? 'updated' : 'added'}.`);
    setEditingBannerId(null);
    setBannerForm({ title: '', description: '', image: '', link: '/shop', priority: 1, status: 'Active' });
  };

  const editBanner = (banner) => {
    setEditingBannerId(banner.id);
    setBannerForm({
      title: banner.title || '',
      description: banner.description || '',
      image: banner.image || '',
      link: banner.link || '',
      priority: Number(banner.priority) || 1,
      status: String(banner.status || '').toLowerCase() === 'inactive' ? 'Inactive' : 'Active',
    });
  };

  const deleteBanner = (id, title) => {
    if (!window.confirm(`Delete banner "${title}".`)) return;
    setBannersList((previous) => previous.filter((item) => item.id !== id));
    if (editingBannerId === id) {
      setEditingBannerId(null);
      setBannerForm({ title: '', description: '', image: '', link: '/shop', priority: 1, status: 'Active' });
    }
    logAction('Admin', 'Delete', 'CMS', `Deleted banner: ${title}`);
    showToast(`Banner "${title}" deleted.`, 'info');
  };

  // Blog CRUD
  const handleSaveBlog = (e) => {
    e.preventDefault();
    if (!newBlogTitle.trim() || !newBlogSummary.trim() || !newBlogContent.trim() || !newBlogAuthor.trim()) {
      showToast('Title, summary, full post, and author are required.', 'error');
      return;
    }
    const postId = editingBlogId || `BLG-${Date.now()}`;
    const slug = newBlogTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || postId.toLowerCase();
    const post = {
      id: postId,
      slug,
      title: newBlogTitle.trim(),
      summary: newBlogSummary.trim(),
      content: newBlogContent.trim(),
      author: newBlogAuthor.trim(),
      date: new Date().toLocaleDateString('en-IN'),
      views: blogsList.find((item) => item.id === editingBlogId)?.views || 0,
      image: newBlogImage.trim(),
      status: newBlogStatus,
    };
    setBlogsList((previous) => editingBlogId
      ? previous.map((item) => item.id === editingBlogId ? post : item)
      : [...previous, post]);
    logAction('Admin', editingBlogId ? 'Edit' : 'Create', 'CMS', `${editingBlogId ? 'Updated' : 'Published'} blog article: ${post.title}`);
    showToast(`Blog post "${post.title}" ${editingBlogId ? 'updated' : newBlogStatus === 'Published' ? 'published' : 'saved as draft'}.`);
    setEditingBlogId(null);
    setNewBlogTitle('');
    setNewBlogSummary('');
    setNewBlogContent('');
    setNewBlogImage('');
    setNewBlogAuthor('Adarsh Jain');
    setNewBlogStatus('Published');
  };

  const editBlog = (post) => {
    setEditingBlogId(post.id);
    setNewBlogTitle(post.title || '');
    setNewBlogSummary(post.summary || '');
    setNewBlogContent(post.content || post.body || post.summary || '');
    setNewBlogImage(post.image || '');
    setNewBlogAuthor(post.author || 'Adarsh Jain');
    setNewBlogStatus(String(post.status || '').toLowerCase() === 'draft' ? 'Draft' : 'Published');
  };

  // Testimonials moderation
  const moderateReview = (id, action) => {
    setTestimonialsList(prev => prev.map(t => {
      if (t.id === id) {
        logAction('Admin', 'Moderate', 'Reviews', `${action} customer review from ${t.reviewer}`);
        showToast(`Review status updated to: ${action}`);
        return { ...t, status: action };
      }
      return t;
    }));
  };

  // Supplier
  const handleAddSupplier = (e) => {
    e.preventDefault();
    if (!newSupplierName.trim() || !newSupplierPhone.trim()) return;
    const newSup = {
      id: `SPL0${suppliersList.length + 1}`,
      name: newSupplierName,
      contact: 'General Account',
      phone: newSupplierPhone,
      address: 'Industrial Area, India',
      balance: Number(newSupplierBal),
      status: 'Active'
    };
    setSuppliersList(prev => [...prev, newSup]);
    logAction('Admin', 'Create', 'Suppliers', `Added B2B supplier profile: ${newSupplierName}`);
    showToast(`Supplier profile configured for ${newSupplierName}`);
    setNewSupplierName('');
    setNewSupplierPhone('');
    setNewSupplierBal(0);
  };

  // Delete helpers
  const deleteStaff = async (id, name) => {
    try {
      const response = await apiFetch(`/api/staff/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || 'Could not remove staff account.');
      setStaffList((current) => current.filter((member) => member.id !== id));
      logAction('Admin', 'Delete', 'Staff', `Removed staff login for ${name}`);
      showToast(`Staff account for ${name} removed.`, 'info');
    } catch (error) {
      showToast(error.message || 'Could not remove staff account.', 'error');
    }
  };

  const deleteCategory = (id, name) => {
    setCategoriesList(prev => prev.filter(c => c.id !== id));
    logAction('Admin', 'Delete', 'Catalog', `Deleted category: ${name}`);
    showToast(`Category "${name}" deleted.`, 'info');
  };

  const deleteBrand = (id, name) => {
    setBrandsList(prev => prev.filter(b => b.id !== id));
    logAction('Admin', 'Delete', 'Catalog', `Deleted brand partner: ${name}`);
    showToast(`Brand partner "${name}" deleted.`, 'info');
  };

  const deleteCoupon = (id, code) => {
    setCouponsList(prev => prev.filter(c => c.id !== id));
    logAction('Admin', 'Delete', 'Marketing', `Deleted promo voucher: ${code}`);
    showToast(`Coupon "${code}" deleted.`, 'info');
  };

  const deleteFaq = (id) => {
    setFaqsList(prev => prev.filter(f => f.id !== id));
    showToast('FAQ entry removed.', 'info');
  };

  const deleteBlog = (id, title) => {
    if (!window.confirm(`Delete blog post "${title}".`)) return;
    setBlogsList(prev => prev.filter(b => b.id !== id));
    if (editingBlogId === id) {
      setEditingBlogId(null);
      setNewBlogTitle('');
      setNewBlogSummary('');
      setNewBlogContent('');
      setNewBlogImage('');
      setNewBlogAuthor('Adarsh Jain');
      setNewBlogStatus('Published');
    }
    showToast(`Blog article "${title}" deleted.`, 'info');
  };

  const deleteSupplier = (id, name) => {
    setSuppliersList(prev => prev.filter(s => s.id !== id));
    showToast(`Supplier "${name}" removed.`, 'info');
  };

  // Apps integration toggler
  const toggleAppIntegration = (id) => {
    setAppsList(prev => prev.map(app => {
      if (app.id === id) {
        const nextStatus = app.status === 'Active' ? 'Inactive' : 'Active';
        logAction('Admin', 'Integrate', 'AppStore', `Toggled ${app.name} service to ${nextStatus}`);
        showToast(`${app.name} status updated to ${nextStatus}`);
        return { ...app, status: nextStatus };
      }
      return app;
    }));
  };

  // Public Enquiries
  const resolveEnquiry = async (id, name, email) => {
    try {
      const response = await apiFetch(`/api/enquiries/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token') || ''}`
        },
        body: JSON.stringify({ status: 'Resolved' })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setEnquiries(prev => prev.map(enq => enq._id === id ? { ...enq, status: 'Resolved' } : enq));
        logAction('Admin', 'Resolve', 'Enquiry', `Marked enquiry ticket #${id} from ${name} as Resolved`);
        showToast(`Ticket #${id.slice(-5)} marked as Resolved! draft auto-email logged to ${email}`);
      } else {
        throw new Error(data.message || 'Resolution failed');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteEnquiryObj = async (id) => {
    if (!confirm('Confirm you want to delete this enquiry record.')) return;
    try {
      const response = await apiFetch(`/api/enquiries/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('admin_token') || ''}`
        }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setEnquiries(prev => prev.filter(enq => enq._id !== id));
        showToast('Enquiry ticket record deleted.');
      } else {
        throw new Error(data.message || 'Deletion failed');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // General config save
  const handleSaveStoreConfig = (e) => {
    e.preventDefault();
    const gstRate = Number(storeSettings.gstRate ?? 18) || 18;
    const lowStockLimit = Number(storeSettings.lowStockLimit ?? 10);
    if (!storeSettings.storeName?.trim()) {
      showToast('Enterprise store label is required.', 'error');
      return;
    }
    if (!Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) {
      showToast('GST rate must be between 0 and 100.', 'error');
      return;
    }
    if (!Number.isFinite(lowStockLimit) || lowStockLimit < 0) {
      showToast('Low-stock threshold cannot be negative.', 'error');
      return;
    }
    logAction('Admin', 'Update', 'Config', 'Saved modified general storefront settings');
    showToast('Storefront settings are being saved to the database.');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs animate-in fade-in duration-200">
      
      {/* 1. STAFF AND ROLES */}
      {activeTab === 'staff' && (
        <div className="space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Users size={16} className="text-red-600" />
              Administrative Staff Directory
            </h2>
            <p className="text-xs text-slate-400 mt-1">Configure operator logins, suspend access, and edit staff authority levels.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Table */}
            <div className="lg:col-span-2 overflow-x-auto rounded-xl border">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b font-bold text-slate-400 uppercase">
                    <th className="p-3">Staff Operator</th>
                    <th className="p-3">Role Authority</th>
                    <th className="p-3">Access State</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-semibold text-slate-700">
                  {staffList.map(s => (
                    <React.Fragment key={s.id}>
                      <tr className="hover:bg-slate-50/50">
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{s.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{s.email}</div>
                          <div className="mt-2 flex max-w-xs gap-1.5">
                            <input
                              type="tel"
                              required
                              placeholder="+91 mobile number"
                              aria-label={`Mobile number for ${s.name}`}
                              className="min-w-0 flex-1 rounded border px-2 py-1 text-[10px] font-semibold"
                              value={staffPhoneDrafts[s.id] ?? s.phone ?? ''}
                              onChange={(e) => setStaffPhoneDrafts((current) => ({ ...current, [s.id]: e.target.value }))}
                            />
                            <button type="button" onClick={() => saveStaffPhone(s)} className="text-[10px] font-bold text-red-600 hover:underline">Save phone</button>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            s.role === 'admin' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {s.role}
                          </span>
                          {s.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStaffId(s.id);
                                setStaffPermissionDraft(resolveAdminPermissions(s));
                              }}
                              className="mt-1 block text-[10px] font-bold text-blue-700 hover:underline"
                            >
                              Edit module access
                            </button>
                          )}
                          {s.role === 'admin' && <span className="mt-1 block text-[9px] text-slate-400">Full access</span>}
                        </td>
                        <td className="p-3">
                          <span className={`inline-block h-2 w-2 rounded-full mr-1.5 ${s.status === 'Active' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          {s.status}
                        </td>
                        <td className="p-3 text-right space-x-2">
                          <button
                            onClick={() => toggleStaffStatus(s)}
                            className="text-[10px] font-black text-slate-700 hover:underline cursor-pointer"
                          >
                            {s.status === 'Active' ? 'Suspend' : 'Reinstate'}
                          </button>
                          <button
                            onClick={() => deleteStaff(s.id, s.name)}
                            className="text-[10px] font-black text-red-600 hover:text-red-700 hover:underline cursor-pointer inline-flex items-center gap-0.5"
                            title="Remove staff member"
                          >
                            <Trash2 size={11} />
                          </button>
                        </td>
                      </tr>
                      {editingStaffId === s.id && (
                        <tr>
                          <td colSpan={4} className="bg-slate-50 p-4">
                            <div className="mx-auto max-w-2xl space-y-3">
                              <h4 className="text-xs font-black text-slate-800">Module access for {s.name}</h4>
                              <PermissionEditor
                                permissions={staffPermissionDraft}
                                onChange={(moduleId, level, enabled) => updatePermissionDraft(setStaffPermissionDraft, moduleId, level, enabled)}
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingStaffId(null)}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={isSavingStaffPermissions}
                                  onClick={() => saveStaffPermissions(s)}
                                  className="rounded-lg bg-red-600 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-60"
                                >
                                  {isSavingStaffPermissions ? 'Saving…' : 'Save access'}
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Form */}
            <form onSubmit={handleAddStaff} className="p-5 border rounded-xl bg-slate-50/50 space-y-4">
              <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">Register New Staff Profile</h3>
              
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Operator Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Chandra"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none focus:border-red-500"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Login Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. ramesh@itsaathi.in"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none focus:border-red-500"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Login OTP Mobile Number</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. +91 98765 43210"
                  autoComplete="tel"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none focus:border-red-500"
                  value={newStaffPhone}
                  onChange={(e) => setNewStaffPhone(e.target.value)}
                />
                <p className="text-[10px] text-slate-400">Admin panel sign-in OTP will be sent to this saved number.</p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Initial Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none focus:border-red-500"
                  value={newStaffPassword}
                  onChange={(e) => setNewStaffPassword(e.target.value)}
                />
                <p className="text-[10px] text-slate-400">The password is hashed before it is stored in the database.</p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Base Role (access is selected below)</label>
                <select
                  className="w-full text-xs font-bold rounded-lg border px-3 py-2 bg-white focus:outline-none"
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value)}
                >
                  <option value="staff">Standard Operator (Staff)</option>
                  <option value="sub-admin">Sub Admin (select module access below)</option>
                  <option value="manager">Manager (module access is selected below)</option>
                </select>
              </div>

              <p className="text-[10px] leading-relaxed text-slate-500">
                New accounts start without module access. Select at least one View or Manage permission before registering.
              </p>
              <PermissionEditor
                permissions={newStaffPermissions}
                onChange={(moduleId, level, enabled) => updatePermissionDraft(setNewStaffPermissions, moduleId, level, enabled)}
              />

              <button
                type="submit"
                disabled={isRegisteringStaff || !ADMIN_PERMISSION_IDS.some((moduleId) => moduleId !== 'staff' && newStaffPermissions[moduleId]?.view)}
                className="w-full py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
              >
                <PlusCircle size={13} />
                {isRegisteringStaff ? 'Creating Database Login...' : 'Confirm Registration'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. CATEGORIES AND BRANDS */}
      {(activeTab === 'categories' || activeTab === 'brands') && (
        <div className="space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Tag size={16} className="text-red-600" />
              Store Catalog Attributes ({activeTab === 'categories' ? 'Categories' : 'Brands'})
            </h2>
            <p className="text-xs text-slate-400 mt-1">Configure taxonomic segmentation, navigation display order priorities, and brand listing indices.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {activeTab === 'categories' ? (
              <>
                {/* Categories Table */}
                <div className="lg:col-span-2 overflow-x-auto rounded-xl border">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b font-bold text-slate-400 uppercase">
                        <th className="p-3">Category Name</th>
                        <th className="p-3 text-center">Display Order</th>
                        <th className="p-3">Listing State</th>
                        <th className="p-3 text-right">Items</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y font-semibold text-slate-700">
                      {categoriesList.map(cat => {
                        const itemCount = productsList.filter((product) => (
                          (product.categoryIds || []).includes(cat.id) ||
                          (product.categories || [product.category]).includes(cat.name)
                        )).length;
                        const isEditing = editingCategoryId === cat.id;
                        return (
                        <tr key={cat.id} className="hover:bg-slate-50/50">
                          <td className="p-3 font-bold text-slate-900">
                            {isEditing ? <input autoFocus value={categoryNameDraft} onChange={(event) => setCategoryNameDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') handleRenameCategory(cat); if (event.key === 'Escape') setEditingCategoryId(null); }} className="w-full rounded-md border border-slate-300 px-2 py-1 outline-none focus:border-red-500" aria-label={`Edit ${cat.name}`} /> : cat.name}
                          </td>
                          <td className="p-3 text-center font-mono">{cat.displayOrder}</td>
                          <td className="p-3">
                            <span className="inline-block h-2 w-2 rounded-full mr-1.5 bg-emerald-500" />
                            {cat.status}
                          </td>
                          <td className="p-3 text-right font-mono text-slate-400">{itemCount}</td>
                          <td className="p-3 text-right">
                            {isEditing ? <>
                              <button onClick={() => handleRenameCategory(cat)} className="mr-2 text-emerald-600 hover:text-emerald-700" title="Save category name" aria-label="Save category name"><CheckCircle size={14} /></button>
                              <button onClick={() => { setEditingCategoryId(null); setCategoryNameDraft(''); }} className="mr-2 text-slate-400 hover:text-slate-700" title="Cancel rename" aria-label="Cancel rename"><X size={14} /></button>
                            </> : <button onClick={() => { setEditingCategoryId(cat.id); setCategoryNameDraft(cat.name); }} className="mr-2 text-slate-400 hover:text-red-600" title="Edit category name" aria-label={`Edit ${cat.name}`}><Pencil size={13} /></button>}
                            <button
                              onClick={() => deleteCategory(cat.id, cat.name)}
                              className="text-slate-400 hover:text-red-600 transition p-1 cursor-pointer"
                              title="Delete Category"
                            >
                              <Trash2 size={12} />
                            </button>
                          </td>
                        </tr>
                      );})}
                    </tbody>
                  </table>
                </div>

                {/* Categories Form */}
                <form onSubmit={handleAddCategory} className="p-5 border rounded-xl bg-slate-50/50 space-y-4">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">Add Taxonomy Category</h3>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Category Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CCTV IP Cameras"
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    Add Category
                  </button>
                </form>
              </>
            ) : (
              <>
                {/* Brands Table */}
                <div className="lg:col-span-2 overflow-x-auto rounded-xl border">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b font-bold text-slate-400 uppercase">
                        <th className="p-3">Brand Label</th>
                        <th className="p-3">Slug Filter</th>
                        <th className="p-3">Tax Description</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y font-semibold text-slate-700">
                      {brandsList.map(b => (
                        <tr key={b.id} className="hover:bg-slate-50/50">
                          <td className="p-3 font-bold text-slate-900">{b.name}</td>
                          <td className="p-3 font-mono text-slate-400 text-[10px]">{b.slug}</td>
                          <td className="p-3 text-slate-500 max-w-xs truncate">{b.desc}</td>
                          <td className="p-3">
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {b.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => deleteBrand(b.id, b.name)}
                              className="text-slate-400 hover:text-red-600 transition p-1 cursor-pointer"
                              title="Delete Brand"
                            >
                              <Trash2 size={12} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Brands Form */}
                <form onSubmit={handleAddBrand} className="p-5 border rounded-xl bg-slate-50/50 space-y-4">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">Register Brand Partner</h3>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Brand Display Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CP PLUS"
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none"
                      value={newBrandName}
                      onChange={(e) => setNewBrandName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Tagline / Description</label>
                    <input
                      type="text"
                      placeholder="World-class security cameras"
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none"
                      value={newBrandDesc}
                      onChange={(e) => setNewBrandDesc(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    Register Brand
                  </button>
                </form>
              </>
            )}

          </div>
        </div>
      )}

      {/* 3. DISCOUNT COUPONS */}
      {activeTab === 'coupons' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="border-b pb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Gift size={16} className="text-red-600" />
              Store Discount Coupons Console
            </h2>
            <p className="text-xs text-slate-400 mt-1">Formulate promotional discount voucher rules, track redemption frequencies, and test code validity.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* Table */}
            <div className="lg:col-span-2 overflow-x-auto rounded-xl border">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b font-bold text-slate-400 uppercase">
                    <th className="p-3">Coupon Code</th>
                    <th className="p-3">Discount Value</th>
                    <th className="p-3 text-center">Min Order Required</th>
                    <th className="p-3 text-right">Redemptions</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-semibold text-slate-700">
                  {couponsList.map(c => (
                    <tr key={c.id} className="hover:bg-slate-50/50">
                      <td className="p-3">
                        <span className="font-mono font-black text-xs text-red-700 bg-red-50 border border-red-100 rounded px-1.5 py-0.5">{c.code}</span>
                        <div className="mt-2">{c.status} | {c.expiryDate ? "Expires " + c.expiryDate : "No expiry"}</div>
                      </td>
                      <td className="p-3">
                        {c.discountAmount}{c.discountType === 'percentage' ? '%' : ' ₹'} off
                      </td>
                      <td className="p-3 text-center font-mono">₹{Math.max(MIN_ORDER, c.minPurchase || 0).toLocaleString('en-IN')}</td>
                      <td className="p-3 text-right font-mono text-slate-400">
                        {c.usageCount || 0} / {c.maxUsage ?? 'Unlimited'}
                      </td>
                      <td className="p-3 text-right">
                        <button type="button" className="p-2 text-blue-700" onClick={() => {
                          fillCoupon(c);
                          document.getElementById('coupon-editor').scrollIntoView({ block: 'center' });
                        }}>Edit</button>
                        <button type="button" className="p-2 text-red-700" onClick={() => {
                          setCouponsList(prev => prev.map(row => row.id === c.id
                            ? { ...row, status: row.status === 'Active' ? 'Inactive' : 'Active' } : row));
                          setTestResult('');
                        }}>{c.status === 'Active' ? 'Disable' : 'Enable'}</button>
                        <button
                          onClick={() => { deleteCoupon(c.id, c.code); if (editingCoupon === c.id) fillCoupon(); }}
                          className="text-slate-400 hover:text-red-600 transition p-1 cursor-pointer"
                          title="Delete Coupon"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Coupon Test validation widget */}
              <div className="p-4 bg-slate-50 border-t flex flex-col sm:flex-row items-center gap-3 justify-between">
                <div className="flex items-center gap-2 text-[11px] font-bold text-slate-600">
                  <Sliders size={14} className="text-slate-400" />
                  <span>Sandbox Coupon Validation Tool:</span>
                </div>
                <div className="flex gap-1.5 w-full sm:w-auto shrink-0">
                  <input
                    type="text"
                    className="rounded-lg border px-2.5 py-1 text-xs font-mono font-bold bg-white focus:outline-none focus:border-red-500 uppercase w-32"
                    placeholder="e.g. ITSAATHI10"
                    value={testCouponInput}
                    onChange={(e) => setTestCouponInput(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={handleTestCoupon}
                    className="bg-slate-900 hover:bg-slate-800 text-white rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer"
                  >
                    Verify
                  </button>
                </div>
              </div>
              {testResult && (
                <div className="p-3 bg-red-50/50 border-t border-dashed text-xs text-red-800 font-bold flex items-center gap-1.5">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{testResult}</span>
                </div>
              )}
            </div>

            {/* Form */}
            <form id="coupon-editor" onSubmit={handleAddCoupon} className="p-5 border rounded-xl bg-slate-50/50 space-y-4">
              <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">Configure Voucher Code</h3>
              
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Voucher String Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SECURITY15"
                  className="w-full text-xs font-mono font-black rounded-lg border px-3 py-2 bg-white focus:outline-none focus:border-red-500 uppercase"
                  maxLength={128} value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Discount Deduction</label>
                  <input
                    type="number"
                    required
                    className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none focus:border-red-500"
                    min="0.01" step="0.01" max={newCouponType === 'percentage' ? 100 : undefined}
                    value={newCouponAmount}
                    onChange={(e) => setNewCouponAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Discount Type</label>
                  <select
                    className="w-full text-xs font-bold rounded-lg border px-3 py-2 bg-white focus:outline-none"
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value)}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Value (₹)</option>
                  </select>
                </div>
              </div>

              <label className="block text-xs font-bold">Minimum order value :- (₹)
                <input className="mt-1 w-full rounded-lg border p-2" type="number" required min={MIN_ORDER} step="0.01" value={couponMinimum} onChange={e => setCouponMinimum(e.target.value)} />
              </label>
              <label className="block text-xs font-bold">Maximum uses across all customers
                <input className="mt-1 w-full rounded-lg border p-2" type="number" min="1" placeholder="Unlimited" value={couponLimit} onChange={e => setCouponLimit(e.target.value)} />
              </label>
              <label className="block text-xs font-bold">Valid through (IST, optional)
                <input className="mt-1 w-full rounded-lg border p-2" type="date" value={couponExpiry} onChange={e => setCouponExpiry(e.target.value)} />
              </label>
              {editingCoupon !== null && <button type="button" onClick={() => fillCoupon()}>Cancel edit</button>}
              <button
                type="submit"
                className="w-full py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                {editingCoupon !== null ? 'Save Changes' : 'Create Coupon'}
              </button>
            </form>

          </div>
        </div>
      )}

      {/* 4. CASHBACK CONFIGURATIONS */}
      {activeTab === 'cashbacks' && (
        <div className="space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Gift size={16} className="text-red-600" />
              Customer Cashback & Rewards Configurator
            </h2>
            <p className="text-xs text-slate-400 mt-1">Set the fixed reward per delivered order, review wallet activity, and securely credit or debit customer balances.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* General Rules */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Fixed per-order reward */}
              <div className="rounded-xl border p-5 bg-slate-50">
                <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                  Fixed cashback per delivered order
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  Set a fixed amount. The reward is locked when an order is placed and credited once after its status becomes Delivered.
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <label className="flex-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    Reward amount (₹)
                    <input
                      type="number"
                      min="0"
                      max="1000000"
                      step="1"
                      inputMode="decimal"
                      value={cashbackAmount}
                      onChange={(event) => setCashbackAmount(event.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-black text-slate-900 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleSaveCashbackAmount}
                    className="self-end rounded-lg bg-red-600 px-5 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-red-700 sm:min-w-32"
                  >
                    Save reward
                  </button>
                </div>
              </div>

              {canManageCashback && editingBalance && <CashbackEditor customer={editingBalance}
                close={() => setEditingBalance(null)}
                saved={updated => {
                  setCustomers(prev => prev.map(c => c._id === updated._id ? {...c, cashbackBalance: updated.cashbackBalance} : c));
                  setEditingBalance(null);
                  refreshTransactions();
                  window.dispatchEvent(new Event('itsaathi-refresh-records'));
                  showToast('Cashback balance corrected.');
                  logAction('Admin', 'Edit', 'Marketing', 'Corrected cashback for ' + updated._id + ' from INR ' + editingBalance.cashbackBalance + ' to INR ' + updated.cashbackBalance);
                }}/>}
              <div className="rounded-xl border overflow-x-auto">
                <div className="p-4 bg-slate-50 border-b">
                  <h4 className="font-bold text-slate-800 text-xs uppercase">Customer cashback balances</h4>
                  <input type="search" aria-label="Find cashback customer" placeholder="Search name, email or phone" className="mt-3 w-full rounded-lg border bg-white p-2 text-xs" value={balanceSearch} onChange={e=>setBalanceSearch(e.target.value)}/>
                </div>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/50 border-b font-bold text-slate-400 uppercase">
                      <th className="p-3">Customer Reference</th>
                      <th className="p-3">Primary Phone</th>
                      <th className="p-3 text-right">Available Cashback Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y font-semibold text-slate-700">
                    {customers.filter(c => [c.name,c.email,c.phone].some(v=>String(v || '').toLowerCase().includes(balanceSearch.trim().toLowerCase()))).map(customer => (
                      <tr key={customer._id}>
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{customer.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{customer.email}</div>
                        </td>
                        <td className="p-3 text-slate-500 font-mono">{customer.phone || '—'}</td>
                        <td className="p-3 text-right font-black text-emerald-600 text-xs">₹{Number(customer.cashbackBalance || 0).toLocaleString('en-IN')} Available
                          {canManageCashback && <button type="button" onClick={()=>setEditingBalance(customer)} className="ml-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-red-700 hover:bg-red-50">Edit</button>}</td>
                      </tr>
                    ))}
                    {!customers.length && (
                      <tr>
                        <td colSpan="3" className="p-4 text-center text-slate-400">No customer records are available.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="overflow-hidden rounded-xl border">
                <div className="border-b bg-slate-50 p-4">
                  <h4 className="text-xs font-bold uppercase text-slate-800">Recent wallet activity</h4>
                  <p className="mt-1 text-[11px] text-slate-500">Reward credits, customer redemptions, and manual adjustments.</p>
                </div>
                {cashbackTransactionsError ? (
                  <p role="alert" className="p-4 text-xs font-semibold text-red-600">{cashbackTransactionsError}</p>
                ) : isLoadingCashbackTransactions && !cashbackTransactions.length ? (
                  <p className="p-4 text-xs font-semibold text-slate-500">Loading wallet activity…</p>
                ) : cashbackTransactions.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[620px] text-left text-xs">
                      <thead className="bg-white text-[10px] font-bold uppercase text-slate-400">
                        <tr>
                          <th className="p-3">Customer</th>
                          <th className="p-3">Activity</th>
                          <th className="p-3">Reference</th>
                          <th className="p-3">Date</th>
                          <th className="p-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-slate-700">
                        {cashbackTransactions.map((transaction) => (
                          <tr key={transaction.id}>
                            <td className="p-3">
                              <div className="font-bold text-slate-900">{transaction.customerName}</div>
                              <div className="text-[10px] text-slate-400">{transaction.customerEmail}</div>
                            </td>
                            <td className="p-3 font-semibold">{transaction.description}</td>
                            <td className="p-3 font-mono text-slate-500">{transaction.orderId || 'Manual'}</td>
                            <td className="p-3 text-slate-500">{new Date(transaction.createdAt).toLocaleDateString('en-IN')}</td>
                            <td className={`p-3 text-right font-black ${transaction.type === 'credit' ? 'text-emerald-600' : 'text-red-600'}`}>
                              {transaction.type === 'credit' ? '+' : '−'}₹{Number(transaction.amount || 0).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="p-4 text-xs text-slate-500">No wallet transactions have been recorded yet.</p>
                )}
              </div>

            </div>

            {/* Manual wallet adjustment form */}
            <form onSubmit={handleAdjustCashback} className="p-5 border rounded-xl bg-slate-50/50 space-y-4">
              <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">Manual wallet adjustment</h3>
              
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Target Customer ID / Email</label>
                <input
                  type="text"
                  required
                  placeholder="Customer ID or email"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none"
                  value={adjustCashbackUserId}
                  onChange={(e) => setAdjustCashbackUserId(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Amount (₹) · positive to credit, negative to debit</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none"
                  value={adjustCashbackAmount}
                  onChange={(e) => setAdjustCashbackAmount(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                Apply wallet adjustment
              </button>
            </form>

          </div>
        </div>
      )}

      {/* 5. Storefront banners, posts, FAQs, and reviews */}
      {(activeTab === 'banners' || activeTab === 'faq' || activeTab === 'blog' || activeTab === 'testimonials') && (
        <div className="space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              {activeTab === 'banners' ? <Globe size={16} className="text-red-600" /> : <FileText size={16} className="text-red-600" />}
              {activeTab === 'banners' ? 'Storefront Banner Manager' : activeTab === 'blog' ? 'Published Posts & Blog CMS' : `Store CMS & Testimonials Moderation (${activeTab.toUpperCase()})`}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {activeTab === 'banners'
                ? 'Add, edit, publish, reorder, or remove image banners shown throughout the storefront.'
                : activeTab === 'blog'
                  ? 'Create, edit, publish, and manage articles shown on the storefront.'
                  : 'Author marketing blog articles, curate collapsible FAQ accordions, and approve/reject user product reviews.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

            {activeTab === 'banners' && (
              <>
                <div className="lg:col-span-2 space-y-4">
                  {bannersList.length ? bannersList
                    .slice()
                    .sort((a, b) => Number(a.priority || 0) - Number(b.priority || 0))
                    .map((banner) => (
                      <article key={banner.id} className="overflow-hidden rounded-xl border bg-white shadow-sm">
                        {banner.image && <img src={banner.image} alt={banner.title} className="h-40 w-full object-cover bg-slate-100" />}
                        <div className="flex items-start justify-between gap-4 p-4">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-sm text-slate-900">{banner.title}</h3>
                              <span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${String(banner.status).toLowerCase() === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                {banner.status || 'Active'}
                              </span>
                              <span className="text-[10px] text-slate-400">Priority {banner.priority || 0}</span>
                            </div>
                            {banner.description && <p className="mt-1 text-xs text-slate-500">{banner.description}</p>}
                            {banner.link && <p className="mt-1 truncate text-[10px] text-blue-600">{banner.link}</p>}
                          </div>
                          <div className="flex shrink-0 gap-1">
                            <button type="button" onClick={() => editBanner(banner)} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700" aria-label={`Edit ${banner.title}`}>
                              <Pencil size={14} />
                            </button>
                            <button type="button" onClick={() => deleteBanner(banner.id, banner.title)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${banner.title}`}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))
                    : <div className="rounded-xl border border-dashed p-8 text-center text-sm text-slate-500">No banners created yet.</div>}
                </div>

                <form onSubmit={handleSaveBanner} className="space-y-4 rounded-xl border bg-slate-50/60 p-5">
                  <h3 className="font-bold text-xs uppercase tracking-wide text-slate-800">{editingBannerId ? 'Update Banner' : 'Add New Banner'}</h3>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Banner Title</span>
                    <input required maxLength={160} value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} className="w-full rounded-lg border bg-white px-3 py-2 text-xs" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Description</span>
                    <textarea rows={3} maxLength={500} value={bannerForm.description} onChange={(e) => setBannerForm({ ...bannerForm, description: e.target.value })} className="w-full rounded-lg border bg-white px-3 py-2 text-xs" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Image URL</span>
                    <input type="url" required value={bannerForm.image} onChange={(e) => setBannerForm({ ...bannerForm, image: e.target.value })} placeholder="https://..." className="w-full rounded-lg border bg-white px-3 py-2 text-xs" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Button Link</span>
                    <input value={bannerForm.link} onChange={(e) => setBannerForm({ ...bannerForm, link: e.target.value })} placeholder="/shop or https://..." className="w-full rounded-lg border bg-white px-3 py-2 text-xs" />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Display Order</span>
                      <input type="number" min="0" value={bannerForm.priority} onChange={(e) => setBannerForm({ ...bannerForm, priority: e.target.value })} className="w-full rounded-lg border bg-white px-3 py-2 text-xs" />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Status</span>
                      <select value={bannerForm.status} onChange={(e) => setBannerForm({ ...bannerForm, status: e.target.value })} className="w-full rounded-lg border bg-white px-3 py-2 text-xs">
                        <option>Active</option>
                        <option>Inactive</option>
                      </select>
                    </label>
                  </div>
                  <button type="submit" className="w-full rounded-lg bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700">
                    {editingBannerId ? 'Save Banner Changes' : 'Add Banner'}
                  </button>
                  {editingBannerId && (
                    <button type="button" onClick={() => { setEditingBannerId(null); setBannerForm({ title: '', description: '', image: '', link: '/shop', priority: 1, status: 'Active' }); }} className="w-full rounded-lg border bg-white py-2 text-xs font-bold text-slate-600">
                      Cancel Edit
                    </button>
                  )}
                </form>
              </>
            )}
            
            {/* FAQ Submodule */}
            {activeTab === 'faq' && (
              <>
                {/* FAQs Table Accordion preview */}
                <div className="lg:col-span-2 space-y-4">
                  {faqsList.map(faq => (
                    <div key={faq.id} className="rounded-xl border p-4 bg-slate-50/50 relative group">
                      <div className="font-black text-slate-900 text-xs flex justify-between items-start gap-4 pr-6">
                        <span>Q: {faq.question}</span>
                        <span className="text-[9px] text-slate-400 uppercase font-mono tracking-wider">#{faq.id}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-2 leading-relaxed italic">A: {faq.answer}</p>
                      <button
                        onClick={() => deleteFaq(faq.id)}
                        className="absolute top-3 right-3 text-slate-300 hover:text-red-600 transition p-1 cursor-pointer"
                        title="Delete FAQ"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>

                {/* FAQ Form */}
                <form onSubmit={handleAddFaq} className="p-5 border rounded-xl bg-slate-50/50 space-y-4">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">Create FAQ Accordion Card</h3>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Question title string</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Adaptor warranty coverage"
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none"
                      value={newFaqQuestion}
                      onChange={(e) => setNewFaqQuestion(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Detailed answer text</label>
                    <textarea
                      required
                      rows="3"
                      placeholder="e.g. Yes, our professional adaptive lines..."
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none resize-none"
                      value={newFaqAnswer}
                      onChange={(e) => setNewFaqAnswer(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    Confirm Card Creation
                  </button>
                </form>
              </>
            )}

            {/* Blog CMS Submodule */}
            {activeTab === 'blog' && (
              <>
                {/* Blogs list */}
                <div className="lg:col-span-2 space-y-4">
                  {blogsList.length ? blogsList.map(b => (
                    <article key={b.id} className="rounded-xl border bg-white p-4 shadow-sm">
                      <div className="flex gap-4">
                        {b.image && (
                          <img src={b.image} alt={b.title} className="h-20 w-28 rounded-lg border bg-slate-100 object-cover" />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap justify-between gap-2 text-[10px] font-bold text-slate-400">
                            <span>By {b.author || 'IT SAATHI'} | {b.date || 'No date'}</span>
                            <span className={String(b.status || 'Published').toLowerCase() === 'draft' ? 'text-amber-600' : 'text-emerald-600'}>
                              {b.status || 'Published'}
                            </span>
                          </div>
                          <h4 className="text-xs font-bold leading-snug text-slate-900">{b.title}</h4>
                          <p className="line-clamp-2 text-[11px] text-slate-500">{b.summary}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex justify-end gap-2 border-t pt-3">
                        <button type="button" onClick={() => editBlog(b)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[10px] font-bold text-blue-700 hover:bg-blue-50">
                          <Pencil size={12} /> Edit
                        </button>
                        <button type="button" onClick={() => deleteBlog(b.id, b.title)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[10px] font-bold text-red-600 hover:bg-red-50">
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </article>
                  )) : <div className="rounded-xl border border-dashed p-8 text-center text-sm text-slate-500">No posts created yet.</div>}
                </div>

                {/* Blog editor Form */}
                <form onSubmit={handleSaveBlog} className="p-5 border rounded-xl bg-slate-50/50 space-y-4">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">{editingBlogId ? 'Edit Blog Post' : 'Create Blog Post'}</h3>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Article Headline Title</label>
                    <input
                      type="text"
                      required
                      placeholder="Choosing the compatible IP Camera"
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none"
                      value={newBlogTitle}
                      onChange={(e) => setNewBlogTitle(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Article Synopsis Summary</label>
                    <textarea
                      required
                      rows="4"
                      placeholder="Provide quick key paragraphs..."
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white focus:outline-none resize-none"
                      value={newBlogSummary}
                      onChange={(e) => setNewBlogSummary(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Full Article Content</label>
                    <textarea
                      required
                      rows={7}
                      placeholder="Write the complete post..."
                      className="w-full resize-y rounded-lg border bg-white px-3 py-2 text-xs font-semibold focus:outline-none"
                      value={newBlogContent}
                      onChange={(e) => setNewBlogContent(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Cover Image URL</label>
                    <input
                      type="url"
                      value={newBlogImage}
                      onChange={(e) => setNewBlogImage(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg border bg-white px-3 py-2 text-xs font-semibold focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Author</span>
                      <input required value={newBlogAuthor} onChange={(e) => setNewBlogAuthor(e.target.value)} className="w-full rounded-lg border bg-white px-3 py-2 text-xs" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Post Status</span>
                      <select value={newBlogStatus} onChange={(e) => setNewBlogStatus(e.target.value)} className="w-full rounded-lg border bg-white px-3 py-2 text-xs">
                        <option>Published</option>
                        <option>Draft</option>
                      </select>
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    {editingBlogId ? 'Save Post Changes' : newBlogStatus === 'Published' ? 'Publish Article' : 'Save Draft'}
                  </button>
                  {editingBlogId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBlogId(null);
                        setNewBlogTitle('');
                        setNewBlogSummary('');
                        setNewBlogContent('');
                        setNewBlogImage('');
                        setNewBlogAuthor('Adarsh Jain');
                        setNewBlogStatus('Published');
                      }}
                      className="w-full rounded-lg border bg-white py-2 text-xs font-bold text-slate-600"
                    >
                      Cancel Edit
                    </button>
                  )}
                </form>
              </>
            )}

            {/* Testimonials Moderation */}
            {activeTab === 'testimonials' && (
              <div className="lg:col-span-3 overflow-x-auto rounded-xl border">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b font-bold text-slate-400 uppercase">
                      <th className="p-3">Reviewer Details</th>
                      <th className="p-3">Rated Device</th>
                      <th className="p-3">Feedback Review Message</th>
                      <th className="p-3">Moderate State</th>
                      <th className="p-3 text-right">Moderator Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y font-semibold text-slate-700">
                    {testimonialsList.map(t => (
                      <tr key={t.id} className="hover:bg-slate-50/50">
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{t.reviewer}</div>
                          <div className="text-[10px] font-bold text-amber-500 mt-0.5">{'★'.repeat(t.rating)}</div>
                        </td>
                        <td className="p-3 font-bold text-slate-500">{t.product}</td>
                        <td className="p-3 text-slate-600 max-w-sm font-medium leading-relaxed italic">"{t.review}"</td>
                        <td className="p-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                            t.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {t.status}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-1 shrink-0">
                          {t.status !== 'Approved' && (
                            <button
                              onClick={() => moderateReview(t.id, 'Approved')}
                              className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] rounded cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            onClick={() => moderateReview(t.id, 'Spam')}
                            className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-[10px] rounded cursor-pointer"
                          >
                            Spam
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </div>
        </div>
      )}

      {/* 6. B2B SUPPLIERS AND LOGISTICS */}
      {(activeTab === 'suppliers' || activeTab === 'logistics') && (
        <div className="space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Truck size={16} className="text-red-600" />
              Procurement & Freight Management ({activeTab.toUpperCase()})
            </h2>
            <p className="text-xs text-slate-400 mt-1">Configure localized logistics delivery matrices and track outstanding trade dues of partner manufacturing units.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {activeTab === 'suppliers' ? (
              <>
                {/* Table */}
                <div className="lg:col-span-2 overflow-x-auto rounded-xl border">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b font-bold text-slate-400 uppercase">
                        <th className="p-3">Procurement Unit</th>
                        <th className="p-3">Primary Phone</th>
                        <th className="p-3">Office Location</th>
                        <th className="p-3 text-right">Outstanding Trade Dues</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y font-semibold text-slate-700">
                      {suppliersList.map(s => (
                        <tr key={s.id} className="hover:bg-slate-50/50">
                          <td className="p-3 font-bold text-slate-900">{s.name}</td>
                          <td className="p-3 text-slate-500 font-mono">{s.phone}</td>
                          <td className="p-3 text-slate-400">{s.address}</td>
                          <td className="p-3 text-right font-black text-red-700 font-mono">
                            ₹{s.balance.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => deleteSupplier(s.id, s.name)}
                              className="text-slate-400 hover:text-red-600 transition p-1 cursor-pointer"
                              title="Delete Supplier"
                            >
                              <Trash2 size={12} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Form */}
                <form onSubmit={handleAddSupplier} className="p-5 border rounded-xl bg-slate-50/50 space-y-4">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">Register Procurement Supplier</h3>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Supplier Firm Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Hikvision India Corp"
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white"
                      value={newSupplierName}
                      onChange={(e) => setNewSupplierName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Primary Mobile Number</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. +91 99887 76655"
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white"
                      value={newSupplierPhone}
                      onChange={(e) => setNewSupplierPhone(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Opening outstanding Balance (₹)</label>
                    <input
                      type="number"
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-white"
                      value={newSupplierBal}
                      onChange={(e) => setNewSupplierBal(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    Configure Supplier
                  </button>
                </form>
              </>
            ) : (
              <div className="lg:col-span-3 space-y-4">
                <div className="overflow-x-auto rounded-xl border">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b font-bold text-slate-400 uppercase">
                        <th className="p-3">Freight Carrier Name</th>
                        <th className="p-3 text-center">Consignment Shipping Fee</th>
                        <th className="p-3">Estimated Transit time</th>
                        <th className="p-3 text-right">Channel Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y font-semibold text-slate-700">
                      {logisticsZones.map(l => (
                        <tr key={l.id}>
                          <td className="p-3 font-bold text-slate-900">{l.partner}</td>
                          <td className="p-3 text-center font-mono font-black text-red-700">₹{l.rate}</td>
                          <td className="p-3 text-slate-500 italic">{l.estDays}</td>
                          <td className="p-3 text-right">
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {l.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* 7. CUSTOMER ENQUIRIES */}
      {activeTab === 'enquiry' && (
        <div className="space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Mail size={16} className="text-red-600" />
              Store Public Contact Enquiries Registry
            </h2>
            <p className="text-xs text-slate-400 mt-1">Review callback requests and public messages submitted via website forms.</p>
          </div>

          <div className="overflow-x-auto rounded-xl border">
            {enquiries.length === 0 ? (
              <div className="py-20 text-center text-slate-400 font-bold text-xs">
                No active contact enquiries listed yet.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b font-bold text-slate-400 uppercase">
                    <th className="p-3">Submitter Details</th>
                    <th className="p-3">Requirement / Inquiry Type</th>
                    <th className="p-3">Public Message Text</th>
                    <th className="p-3">Callback</th>
                    <th className="p-3">Tracking State</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-semibold text-slate-700">
                  {enquiries.map(enq => (
                    <tr key={enq._id} className="hover:bg-slate-50/50">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{enq.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{enq.email}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{enq.phone}</div>
                      </td>
                      <td className="p-3">
                        <span className="inline-block px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-bold uppercase text-slate-600">
                          {enq.inquiryType || 'General Inquiry'}
                        </span>
                        <div className="text-[10px] text-slate-500 font-bold mt-1">Req: {enq.productRequirement || 'N/A'}</div>
                      </td>
                      <td className="p-3 text-slate-600 max-w-xs leading-relaxed italic">"{enq.message}"</td>
                      <td className="p-3">
                        {enq.needCallback ? (
                          <span className="text-red-600 font-bold">Yes, Call Back</span>
                        ) : (
                          <span className="text-slate-400">No</span>
                        )}
                      </td>
                      <td className="p-3">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          enq.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}>
                          {enq.status || 'New'}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1.5 shrink-0">
                        {enq.status !== 'Resolved' && (
                          <button
                            onClick={() => resolveEnquiry(enq._id, enq.name, enq.email)}
                            className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] rounded cursor-pointer"
                          >
                            Resolve
                          </button>
                        )}
                        <button
                          onClick={() => deleteEnquiryObj(enq._id)}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Delete Enquiry Record"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* 8. GENERAL STORE CONFIGURATIONS */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Settings size={16} className="text-red-600" />
              General Storefront Settings Console
            </h2>
            <p className="text-xs text-slate-400 mt-1">Configure general metadata parameters, system safety stock reorder thresholds, and support contacts.</p>
          </div>

          <form onSubmit={handleSaveStoreConfig} className="max-w-5xl space-y-5">
            <div>
              <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Business Identity</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Enterprise Store Label</label>
                <input
                  type="text"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                  value={storeSettings.storeName || ''}
                  onChange={(e) => setStoreSettings(prev => ({ ...prev, storeName: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">GST included in product prices (%)</label>
                <input
                  type="number"
                  min="0.01"
                  max="100"
                  step="0.01"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                  value={storeSettings.gstRate === '' ? '' : Number(storeSettings.gstRate) === 0 ? storeGstRate(0) : storeSettings.gstRate ?? 18}
                  onChange={(e) => setStoreSettings(prev => ({ ...prev, gstRate: e.target.value === '' ? '' : Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Business GSTIN</label>
                <input
                  type="text"
                  maxLength={15}
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50 uppercase"
                  value={storeSettings.storeGstin || ''}
                  onChange={(e) => setStoreSettings(prev => ({ ...prev, storeGstin: e.target.value.toUpperCase().replace(/\s/g, '') }))}
                  placeholder="15-digit GSTIN"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Currency Symbol</label>
                <input
                  type="text"
                  maxLength={6}
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                  value={storeSettings.currencySymbol ?? '₹'}
                  onChange={(e) => setStoreSettings(prev => ({ ...prev, currencySymbol: e.target.value }))}
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Registered Business Address</label>
                <textarea
                  rows={2}
                  className="w-full resize-none text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                  value={storeSettings.storeAddress || ''}
                  onChange={(e) => setStoreSettings(prev => ({ ...prev, storeAddress: e.target.value }))}
                  placeholder="Business address shown on invoices and contact page"
                />
              </div>
              </div>
            </div>

            {canManageSettings && (
              <FounderPhotoSettings
                imageUrl={storeSettings.founderPhotoUrl || ''}
                setStoreSettings={setStoreSettings}
                showToast={showToast}
              />
            )}

            <div>
              <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Support & Contact</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Customer Support Telephone</label>
                <input
                  type="text"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                  value={storeSettings.storePhone || ''}
                  onChange={(e) => setStoreSettings(prev => ({ ...prev, storePhone: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Administrative Support Email</label>
                <input
                  type="email"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                  value={storeSettings.storeEmail || ''}
                  onChange={(e) => setStoreSettings(prev => ({ ...prev, storeEmail: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">WhatsApp Number</label>
                <input
                  type="text"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                  value={storeSettings.whatsappNumber || ''}
                  onChange={(e) => setStoreSettings(prev => ({ ...prev, whatsappNumber: e.target.value }))}
                  placeholder="+91 80060 33345"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Support Working Hours</label>
                <input
                  type="text"
                  className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                  value={storeSettings.supportHours || ''}
                  onChange={(e) => setStoreSettings(prev => ({ ...prev, supportHours: e.target.value }))}
                />
              </div>
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Ordering & Inventory</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Global Low-Stock Warning Threshold</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                    value={storeSettings.lowStockLimit ?? 10}
                    onChange={(e) => setStoreSettings(prev => ({ ...prev, lowStockLimit: Number(e.target.value) }))}
                  />
                  <p className="text-[10px] text-slate-400">Generate alert tags below this physical quantity.</p>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Free Shipping Minimum (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                    value={storeSettings.freeShippingMinimum ?? 0}
                    onChange={(e) => setStoreSettings(prev => ({ ...prev, freeShippingMinimum: Number(e.target.value) }))}
                  />
                  <p className="text-[10px] text-slate-400">Set 0 if free-shipping threshold is not applicable.</p>
                </div>
                {[
                  ['codEnabled', 'Cash on Delivery', 'Allow COD at checkout'],
                  ['snowfallEnabled', 'New Year Snowfall', 'Show snowfall every 26 seconds on all customer website and app pages during the New Year theme.'],
                  ['showOutOfStock', 'Show Out-of-Stock Products', 'Keep sold-out items visible in the storefront'],
                  ['maintenanceMode', 'Maintenance Mode', 'Mark the storefront as temporarily unavailable'],
                ].map(([key, title, description]) => (
                  <label key={key} className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
                    <span>
                      <span className="block text-xs font-bold text-slate-700">{title}</span>
                      <span className="block text-[10px] text-slate-400">{description}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={storeSettings[key] ?? (key !== 'maintenanceMode')}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, [key]: e.target.checked }))}
                      className="h-4 w-4 accent-red-600"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-700">Website Announcement & SEO</h3>
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Store Announcement</label>
                  <input
                    type="text"
                    maxLength={160}
                    className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                    value={storeSettings.announcementText || ''}
                    onChange={(e) => setStoreSettings(prev => ({ ...prev, announcementText: e.target.value }))}
                    placeholder="Example: Free delivery on bulk orders above ₹25,000"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">SEO Page Title</label>
                    <input
                      type="text"
                      maxLength={70}
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                      value={storeSettings.metaTitle || ''}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, metaTitle: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Facebook Page URL</label>
                    <input
                      type="url"
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                      value={storeSettings.facebookUrl || ''}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, facebookUrl: e.target.value }))}
                      placeholder="https://facebook.com/..."
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">SEO Meta Description</label>
                    <textarea
                      rows={2}
                      maxLength={160}
                      className="w-full resize-none text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                      value={storeSettings.metaDescription || ''}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, metaDescription: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">YouTube Channel URL</label>
                    <input
                      type="url"
                      className="w-full text-xs font-semibold rounded-lg border px-3 py-2 bg-slate-50"
                      value={storeSettings.youtubeUrl || ''}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, youtubeUrl: e.target.value }))}
                      placeholder="https://youtube.com/@..."
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
            >
              Save Configurations
            </button>
          </form>
        </div>
      )}

      {/* 9. APP STORE INTEGRATIONS */}
      {activeTab === 'app_store' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="border-b pb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Globe size={16} className="text-red-600" />
              Administrative Apps Integration Directory
            </h2>
            <p className="text-xs text-slate-400 mt-1">Connect logistics and business services used by IT SAATHI.</p>
          </div>

          <div id="shipmozo-settings"><ShipmozoIntegration showToast={showToast} onConnectionChange={setShipmozoConnected} /></div>
          <AiSensyIntegration showToast={showToast} />
          <InstagramIntegration storeSettings={storeSettings} setStoreSettings={setStoreSettings} showToast={showToast} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {appsList.map(app => (
              <div key={app.id} className="rounded-xl border p-4 hover:shadow-sm transition flex gap-4 bg-white">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600 shrink-0 border">
                  <Globe size={18} />
                </div>
                <div className="space-y-1 flex-1">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-bold text-slate-900 text-xs leading-none">{app.id === 'APP03' ? 'Shipmozo Delivery' : app.name}</h4>
                    {app.id === 'APP03' ? (
                      <button type="button" title="Open Shipmozo settings" onClick={() => document.getElementById('shipmozo-settings')?.scrollIntoView({ behavior: 'smooth' })}
                        className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${shipmozoConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {shipmozoConnected === null ? 'Check connection' : shipmozoConnected ? 'Connected' : 'Not connected'}
                      </button>
                    ) : <button
                      onClick={() => toggleAppIntegration(app.id)}
                      className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        app.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {app.status === 'Active' ? 'Active' : 'Disabled'}
                    </button>}
                  </div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider inline-block">{app.category}</span>
                  <p className="text-slate-500 text-[11px] leading-relaxed">{app.id === 'APP03' ? 'Book shipments, print labels and sync courier tracking with Shipmozo.' : app.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 10. SYSTEM ACTIVITY LOGS */}
      {activeTab === 'logs' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="border-b pb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Activity size={16} className="text-red-600" />
              Security Compliance & Action Audit Trail
            </h2>
            <p className="text-xs text-slate-400 mt-1">Review diagnostic logs recording staff operations and configurations adjustments.</p>
          </div>

          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b font-bold text-slate-400 uppercase">
                  <th className="p-3">Log Docket</th>
                  <th className="p-3">Staff Operator</th>
                  <th className="p-3">Target Module</th>
                  <th className="p-3">Action Details</th>
                  <th className="p-3 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono font-bold text-slate-500">
                {systemLogs.map(l => (
                  <tr key={l.id} className="hover:bg-slate-50/50">
                    <td className="p-3 text-slate-400">{l.id}</td>
                    <td className="p-3 font-sans text-slate-800 font-bold">{l.user}</td>
                    <td className="p-3 font-sans"><span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{l.module}</span></td>
                    <td className="p-3 font-sans text-slate-600 font-medium">{l.details}</td>
                    <td className="p-3 text-right text-[10px]">
                      {new Date(l.date).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}

function CashbackEditor({customer, close, saved}) {
  const dialog = React.useRef(null)
  const expectedBalance = Number(customer.cashbackBalance || 0)
  const [value,setValue] = useState(String(expectedBalance))
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  const newBalance = Number(value)
  const valid = /^\d{1,10}(\.\d{1,2})?$/.test(value) && newBalance !== expectedBalance
  const money = n => n.toLocaleString('en-IN',{style:'currency', currency:'INR'})
  async function submit(event) {
    event.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    setError('')
    try {
      const response = await apiFetch('/api/wallet/admin/customers/'+encodeURIComponent(customer._id)+'/adjust', {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({expectedBalance,newBalance})
      })
      const result = await response.json()
      if (!response.ok || !result.success || !result.user) throw new Error(result.message || 'Unable to save balance.')
      saved(result.user)
    } catch (err) {
      setError(err.message)
      setBusy(false)
      window.dispatchEvent(new Event('itsaathi-refresh-records'))
    }
  }
  return <dialog ref={dialog} aria-labelledby="cashback-title" onCancel={e=>{e.preventDefault(); if(!busy) close()}}
    className="m-auto w-[92%] max-w-sm rounded-2xl bg-white p-6 text-sm text-slate-900 shadow-xl backdrop:bg-slate-950/50">
    <form onSubmit={submit} className="space-y-4">
      <h2 id="cashback-title" className="text-lg font-black">Edit cashback balance</h2>
      <div className="break-words"><strong>{customer.name}</strong><p>{customer.email}</p></div>
      <div className="flex justify-between rounded-xl bg-slate-50 p-3">Current balance <strong>{money(expectedBalance)}</strong></div>
      <label className="block font-bold">Correct balance (INR)
        <input required inputMode="decimal" disabled={busy} value={value} onFocus={e=>e.target.select()} onChange={e=>setValue(e.target.value)}
          className="mt-2 block w-full rounded-lg border p-3 text-base"/>
      </label>
      <p className="text-xs text-slate-600" aria-live="polite">{valid ? (newBalance < expectedBalance ? 'Deduct ' : 'Add ') + money(Math.abs(newBalance-expectedBalance)) + ' to set the balance to ' + money(newBalance) + '.' : 'Enter the final balance, including zero, with up to two decimal places.'}</p>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="flex justify-end gap-3">
        <button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button disabled={!valid || busy} className="rounded-lg bg-red-600 px-4 py-2 font-bold text-white disabled:opacity-50">{busy ? 'Saving...' : 'Confirm correction'}</button>
      </div>
    </form>
  </dialog>
}
