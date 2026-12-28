import express from 'express';
import fs from 'fs';
import path from 'path';
import { getPool, query, syncCategoryCatalog, withCatalogWriteLock } from '../config/db.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOrManager } from '../middleware/adminMiddleware.js';
import { hasAdminPermission } from '../utils/adminPermissions.js';

const router = express.Router();
const findProjectRoot = () => {
  let directory = process.cwd();
  while (directory !== path.dirname(directory)) {
    if (fs.existsSync(path.join(directory, 'backend', 'src', 'server.js'))) return directory;
    directory = path.dirname(directory);
  }
  return process.cwd();
};
const stateFilePath = path.join(findProjectRoot(), 'backend', 'uploads', 'admin_state.json');

const defaultState = {
  products: [],
  customers: [],
  staff: [],
  categories: [],
  brands: [],
  coupons: [],
  banners: [],
  blogs: [],
  faqs: [],
  testimonials: [],
  suppliers: [],
  logisticsZones: [],
  apps: [],
  systemLogs: [],
  orders: [],
  enquiries: [],
  storeSettings: {},
};

const stateFieldModules = {
  products: ['products'],
  customers: ['customers'],
  staff: ['data_management'],
  categories: ['categories'],
  brands: ['brands'],
  coupons: ['coupons'],
  banners: ['banners'],
  blogs: ['blog'],
  faqs: ['faq'],
  testimonials: ['testimonials'],
  suppliers: ['suppliers'],
  logisticsZones: ['suppliers'],
  apps: ['app_store'],
  systemLogs: ['logs'],
  orders: ['orders'],
  enquiries: ['enquiry'],
};
const cashbackSettingsFields = new Set(['cashbackPerDeliveredOrder', 'globalCashbackPercent']);

const stateForUser = (state, user) => {
  if (String(user?.role || '').toLowerCase() === 'admin' ||
      hasAdminPermission(user, 'data_management', 'view')) return state;

  const visibleState = {};
  for (const [field, modules] of Object.entries(stateFieldModules)) {
    if (modules.some((moduleId) => hasAdminPermission(user, moduleId, 'view'))) {
      visibleState[field] = state[field];
    }
  }
  if (hasAdminPermission(user, 'settings', 'view')) {
    visibleState.storeSettings = state.storeSettings;
  } else if (hasAdminPermission(user, 'cashbacks', 'view')) {
    visibleState.storeSettings = Object.fromEntries(
      Object.entries(state.storeSettings || {}).filter(([key]) => cashbackSettingsFields.has(key))
    );
  }
  if (state.updatedAt) visibleState.updatedAt = state.updatedAt;
  return visibleState;
};

const sessionUserForClient = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  permissions: user.permissions ?? null,
});

const ensureStateFile = () => {
  const directory = path.dirname(stateFilePath);
  fs.mkdirSync(directory, { recursive: true });
  if (!fs.existsSync(stateFilePath)) {
    fs.writeFileSync(stateFilePath, JSON.stringify(defaultState, null, 2), 'utf8');
  }
};

const readState = () => {
  try {
    ensureStateFile();
    const parsed = JSON.parse(fs.readFileSync(stateFilePath, 'utf8'));
    return { ...defaultState, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
  } catch (error) {
    console.warn('Unable to read admin state file:', error.message);
    return defaultState;
  }
};

const writeState = (nextState) => {
  ensureStateFile();
  const temporaryPath = `${stateFilePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temporaryPath, JSON.stringify(nextState, null, 2), 'utf8');
  fs.renameSync(temporaryPath, stateFilePath);
};

router.use(protect, adminOrManager);

router.get('/', async (req, res) => {
  try {
    const [rows] = await query('SELECT state FROM admin_state WHERE id = 1 LIMIT 1');
    if (rows.length) {
      const state = typeof rows[0].state === 'string'
        ? JSON.parse(rows[0].state)
        : rows[0].state;
      return res.status(200).json({
        success: true,
        state: stateForUser(state, req.user),
        user: sessionUserForClient(req.user),
      });
    }

    const state = readState();
    await query('INSERT IGNORE INTO admin_state (id, state) VALUES (1, ?)', [JSON.stringify(state)]);
    return res.status(200).json({
      success: true,
      state: stateForUser(state, req.user),
      user: sessionUserForClient(req.user),
    });
  } catch (error) {
    console.error('Unable to load admin state:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load admin state' });
  }
});

router.put('/', async (req, res) => {
  const incomingState = req.body?.state;
  if (!incomingState || typeof incomingState !== 'object' || Array.isArray(incomingState)) {
    return res.status(400).json({ success: false, message: 'A valid admin state object is required' });
  }

  try {
    const incomingFields = Object.keys(incomingState).filter((field) => field !== 'updatedAt');
    if (!incomingFields.length || incomingFields.some((field) => (
      !Object.prototype.hasOwnProperty.call(defaultState, field)
    ))) {
      return res.status(400).json({ success: false, message: 'Provide one or more valid admin state modules.' });
    }
    for (const field of incomingFields) {
      const modules = stateFieldModules[field] || (field === 'storeSettings' ? ['settings', 'cashbacks'] : []);
      const canManageField = modules.some((moduleId) => hasAdminPermission(req.user, moduleId, 'manage'));
      if (!canManageField) {
        return res.status(403).json({
          success: false,
          message: `Access denied. Manage permission is required for ${field}.`,
          code: 'ADMIN_PERMISSION_REQUIRED',
          module: field,
          permission: 'manage',
        });
      }
    }

    if (incomingState.storeSettings !== undefined &&
        (!incomingState.storeSettings || typeof incomingState.storeSettings !== 'object' || Array.isArray(incomingState.storeSettings))) {
      return res.status(400).json({ success: false, message: 'storeSettings must be an object.' });
    }
    if (!hasAdminPermission(req.user, 'settings', 'manage') &&
        hasAdminPermission(req.user, 'cashbacks', 'manage') &&
        incomingState.storeSettings && typeof incomingState.storeSettings === 'object') {
      const invalidSetting = Object.keys(incomingState.storeSettings).find((key) => !cashbackSettingsFields.has(key));
      if (invalidSetting) {
        return res.status(403).json({
          success: false,
          message: 'Cashback managers can only change cashback settings.',
          code: 'ADMIN_PERMISSION_REQUIRED',
          module: 'cashbacks',
          permission: 'manage',
        });
      }
    }
    if (incomingFields.some(field => field !== 'storeSettings' && !Array.isArray(incomingState[field]))) {
      return res.status(400).json({ success: false, message: 'Expected a list for each content module.' });
    }

    // Read the latest document under a row lock. Two admins editing different
    // modules must not overwrite each other's changes.
    const save = async () => {
      const connection = await getPool().getConnection();
      try {
        await connection.beginTransaction();
        const [rows] = await connection.query('SELECT state FROM admin_state WHERE id = 1 FOR UPDATE');
        const stored = rows[0]?.state;
        const current = typeof stored === 'string' ? JSON.parse(stored) : stored || readState();
        const next = { ...defaultState, ...current, ...incomingState, updatedAt: new Date().toISOString() };
        if (Array.isArray(incomingState.coupons)) {
          const counts = new Map((current.coupons || []).map(c => [c.id, c.usageCount]));
          next.coupons = incomingState.coupons.map(c => ({ ...c, usageCount: counts.get(c.id) ?? 0 }));
        }
        if (incomingState.storeSettings) {
          next.storeSettings = { ...current.storeSettings, ...incomingState.storeSettings };
        }
        if (incomingFields.includes('categories')) {
          await syncCategoryCatalog(next.categories, connection);
        }
        await connection.execute(
          'INSERT INTO admin_state (id, state) VALUES (1, ?) ON DUPLICATE KEY UPDATE state = VALUES(state)',
          [JSON.stringify(next)]
        );
        await connection.commit();
        return next;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    };
    const nextState = incomingFields.includes('categories') ? await withCatalogWriteLock(save) : await save();

    try {
      writeState(nextState);
    } catch (error) {
      console.warn('Unable to update admin state snapshot:', error.message);
    }
    return res.status(200).json({ success: true, state: stateForUser(nextState, req.user) });
  } catch (error) {
    console.error('Unable to save admin state:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to save admin state',
      code: error.code || 'ADMIN_STATE_SAVE_FAILED',
    });
  }
});

export default router;
