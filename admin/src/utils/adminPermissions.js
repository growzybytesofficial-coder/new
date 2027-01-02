export const ADMIN_PERMISSION_GROUPS = [
  {
    label: 'Overview',
    modules: [{ id: 'dashboard', label: 'Dashboard' }],
  },
  {
    label: 'Catalog & Inventory',
    modules: [
      { id: 'products', label: 'Products & pricing' },
      { id: 'categories', label: 'Categories' },
      { id: 'brands', label: 'Brands' },
      { id: 'stock_requirements', label: 'Out-of-stock requests' },
    ],
  },
  {
    label: 'Sales & Finance',
    modules: [
      { id: 'orders', label: 'Orders & shipping' },
      { id: 'invoices', label: 'Tax invoices' },
      { id: 'payments', label: 'Payment activity' },
      { id: 'enquiry', label: 'Customer inquiries' },
    ],
  },
  {
    label: 'Customers & Marketing',
    modules: [
      { id: 'customers', label: 'Customer accounts' },
      { id: 'cashbacks', label: 'Cashback & wallets' },
      { id: 'coupons', label: 'Coupons' },
    ],
  },
  {
    label: 'Website Content',
    modules: [
      { id: 'faq', label: 'FAQs' },
      { id: 'banners', label: 'Banners' },
      { id: 'blog', label: 'Blogs' },
      { id: 'testimonials', label: 'Reviews' },
    ],
  },
  {
    label: 'Business & Configuration',
    modules: [
      { id: 'suppliers', label: 'Suppliers & logistics' },
      { id: 'app_store', label: 'Integration apps' },
      { id: 'settings', label: 'Storefront settings' },
      { id: 'logs', label: 'System action logs' },
    ],
  },
  {
    label: 'Sensitive Operations',
    modules: [
      { id: 'data_management', label: 'Full backup, restore & data hub' },
      { id: 'staff', label: 'Staff accounts (administrator only)', adminOnly: true },
    ],
  },
];

export const ADMIN_PERMISSION_IDS = ADMIN_PERMISSION_GROUPS.flatMap((group) => group.modules.map(({ id }) => id));

export const createEmptyAdminPermissions = () => Object.fromEntries(
  ADMIN_PERMISSION_IDS.map((id) => [id, { view: false, manage: false }])
);

export const normalizeAdminPermissions = (permissions) => {
  const normalized = createEmptyAdminPermissions();
  if (!permissions || typeof permissions !== 'object' || Array.isArray(permissions)) return normalized;

  for (const id of ADMIN_PERMISSION_IDS) {
    const permission = permissions[id];
    if (permission && typeof permission === 'object' && !Array.isArray(permission)) {
      normalized[id] = {
        view: permission.view === true || permission.manage === true,
        manage: permission.manage === true,
      };
    } else if (permission === true) {
      normalized[id] = { view: true, manage: true };
    }
  }
  return normalized;
};

export const resolveAdminPermissions = (user) => {
  if (String(user?.role || '').toLowerCase() === 'admin') {
    return Object.fromEntries(ADMIN_PERMISSION_IDS.map((id) => [id, { view: true, manage: true }]));
  }
  if (user?.permissions == null) {
    if (String(user?.role || '').toLowerCase() === 'sub-admin') return createEmptyAdminPermissions();
    const legacy = createEmptyAdminPermissions();
    for (const id of ADMIN_PERMISSION_IDS) {
      if (id !== 'staff') legacy[id] = { view: true, manage: true };
    }
    return legacy;
  }
  return normalizeAdminPermissions(user.permissions);
};

export const hasAdminPermission = (user, moduleId, level = 'view') => {
  if (String(user?.role || '').toLowerCase() === 'admin') return true;
  if (moduleId === 'staff') return false;
  const permissions = resolveAdminPermissions(user);
  const permission = permissions[moduleId];
  if (permission?.[level]) return true;
  if (moduleId !== 'data_management' && permissions.data_management?.[level]) return true;
  return false;
};
