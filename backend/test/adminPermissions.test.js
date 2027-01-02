import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getEffectiveAdminPermissions,
  hasAdminPermission,
  normalizeAdminPermissions,
} from '../src/utils/adminPermissions.js';

test('manage permission includes view but view-only does not allow changes', () => {
  const permissions = normalizeAdminPermissions({
    products: { view: true, manage: false },
    orders: { view: false, manage: true },
  });

  assert.equal(permissions.products.view, true);
  assert.equal(hasAdminPermission({ role: 'staff', permissions }, 'products', 'view'), true);
  assert.equal(hasAdminPermission({ role: 'staff', permissions }, 'products', 'manage'), false);
  assert.equal(hasAdminPermission({ role: 'staff', permissions }, 'orders', 'view'), true);
  assert.equal(hasAdminPermission({ role: 'staff', permissions }, 'orders', 'manage'), true);
});

test('full data access grants its declared scope without granting staff administration', () => {
  const user = {
    role: 'manager',
    permissions: normalizeAdminPermissions({
      data_management: { view: true, manage: false },
    }),
  };

  assert.equal(hasAdminPermission(user, 'payments', 'view'), true);
  assert.equal(hasAdminPermission(user, 'payments', 'manage'), false);
  assert.equal(hasAdminPermission(user, 'staff', 'view'), false);
});

test('legacy accounts retain existing module access while staff administration stays protected', () => {
  const permissions = getEffectiveAdminPermissions({ role: 'staff', permissions: null });
  assert.equal(permissions.products.manage, true);
  assert.equal(hasAdminPermission({ role: 'staff', permissions: null }, 'staff', 'view'), false);
  assert.equal(hasAdminPermission({ role: 'admin', permissions: {} }, 'staff', 'manage'), true);
});

test('permission payloads reject unknown modules and malformed access levels', () => {
  assert.equal(normalizeAdminPermissions({ root: { manage: true } }), null);
  assert.equal(normalizeAdminPermissions({ products: { view: 'yes' } }), null);
});

test('sub-admin needs assigned access and cannot administer staff', () => {
  const user = { role: 'sub-admin', permissions: null };
  assert.equal(hasAdminPermission(user, 'orders'), false);
  user.permissions = { orders: { view: true }, products: { manage: true } };
  assert.equal(hasAdminPermission(user, 'orders'), true);
  assert.equal(hasAdminPermission(user, 'orders', 'manage'), false);
  assert.equal(hasAdminPermission(user, 'products', 'manage'), true);
  assert.equal(hasAdminPermission(user, 'settings'), false);
  user.permissions = { data_management: { manage: true }, staff: { manage: true } };
  assert.equal(hasAdminPermission(user, 'staff'), false);
});
