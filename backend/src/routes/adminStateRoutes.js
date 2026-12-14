import express from 'express';
import fs from 'fs';
import path from 'path';
import { query, syncCategoryCatalog, withCatalogWriteLock } from '../config/db.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOrManager } from '../middleware/adminMiddleware.js';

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
      try {
        writeState(state);
      } catch (error) {
        console.warn('Unable to update admin state snapshot:', error.message);
      }
      return res.status(200).json({ success: true, state });
    }

    const state = readState();
    await query('INSERT INTO admin_state (id, state) VALUES (1, ?)', [JSON.stringify(state)]);
    return res.status(200).json({ success: true, state });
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
    const nextState = { ...defaultState, ...incomingState, updatedAt: new Date().toISOString() };
    if (Array.isArray(nextState.categories)) {
      await withCatalogWriteLock(() => syncCategoryCatalog(nextState.categories));
    }
    await query(
      `INSERT INTO admin_state (id, state) VALUES (1, ?)
       ON DUPLICATE KEY UPDATE state = VALUES(state)`,
      [JSON.stringify(nextState)]
    );

    try {
      writeState(nextState);
    } catch (error) {
      console.warn('Unable to update admin state snapshot:', error.message);
    }
    return res.status(200).json({ success: true, state: nextState });
  } catch (error) {
    console.error('Unable to write admin state file:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to save admin state',
      code: error.code || 'ADMIN_STATE_SAVE_FAILED',
    });
  }
});

export default router;
