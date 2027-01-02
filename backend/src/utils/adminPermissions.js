export const ADMIN_PERMISSION_IDS = [
  'dashboard',
  'products',
  'categories',
  'brands',
  'stock_requirements',
  'orders',
  'invoices',
  'payments',
  'enquiry',
  'customers',
  'cashbacks',
  'coupons',
  'faq',
  'banners',
  'blog',
  'testimonials',
  'suppliers',
  'app_store',
  'settings',
  'logs',
  'data_management',
  'staff',
];

const emptyPermissions = () => Object.fromEntries(
  ADMIN_PERMISSION_IDS.map((id) => [id, { view: false, manage: false }])
);

export const normalizeAdminPermissions = (permissions) => {
  let source = permissions;
  if (typeof source === 'string') {
    try {
      source = JSON.parse(source);
    } catch {
      return null;
    }
  }
  if (!source || typeof source !== 'object' || Array.isArray(source)) return null;
  if (Object.keys(source).some((key) => !ADMIN_PERMISSION_IDS.includes(key))) return null;

  const normalized = emptyPermissions();
  for (const id of ADMIN_PERMISSION_IDS) {
    const permission = source[id];
    if (permission === undefined) continue;
    if (!permission || typeof permission !== 'object' || Array.isArray(permission) ||
      Object.keys(permission).some((key) => !['view', 'manage'].includes(key)) ||
      (permission.view !== undefined && typeof permission.view !== 'boolean') ||
      (permission.manage !== undefined && typeof permission.manage !== 'boolean')) {
      return null;
    }
    normalized[id] = {
      view: permission.view === true || permission.manage === true,
      manage: permission.manage === true,
    };
  }
  return normalized;
};

export const getEffectiveAdminPermissions = (user) => {
  if (String(user?.role || '').toLowerCase() === 'admin') {
    return Object.fromEntries(ADMIN_PERMISSION_IDS.map((id) => [id, { view: true, manage: true }]));
  }
  if (user?.permissions == null) {
    if (String(user?.role || '').toLowerCase() === 'sub-admin') return emptyPermissions();
    const legacy = emptyPermissions();
    for (const id of ADMIN_PERMISSION_IDS) {
      if (id !== 'staff') legacy[id] = { view: true, manage: true };
    }
    return legacy;
  }
  return normalizeAdminPermissions(user.permissions) || emptyPermissions();
};

export const hasAdminPermission = (user, moduleId, level = 'view') => {
  if (String(user?.role || '').toLowerCase() === 'admin') return true;
  if (moduleId === 'staff') return false;
  const permissions = getEffectiveAdminPermissions(user);
  if (permissions[moduleId]?.[level]) return true;
  return moduleId !== 'data_management' && Boolean(permissions.data_management?.[level]);
};
