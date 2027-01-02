import { storeGstRate } from '../../../shared/invoiceTax.mjs'
import express from 'express';
import multer from 'multer';
import path from 'path';
import { getPool, query } from '../config/db.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireAdminPermission } from '../middleware/adminMiddleware.js';
import { uploadCloudinaryImage } from '../services/cloudinaryImageService.js';

const router = express.Router();
const acceptedImageTypes = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
]);
const founderPhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (acceptedImageTypes.get(extension) === file.mimetype) return callback(null, true);
    callback(new Error('Choose a JPG, PNG, or WebP image.'));
  },
}).single('image');

const parseFounderPhotoUpload = (req, res, next) => {
  founderPhotoUpload(req, res, (error) => {
    if (!error) return next();
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    return res.status(status).json({ success: false, message: error.message });
  });
};

const isSupportedImage = (buffer) => (
  (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) ||
  buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ||
  (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP')
);

const saveFounderPhotoUrl = async (imageUrl) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT state FROM admin_state WHERE id = 1 FOR UPDATE');
    const storedState = rows[0]?.state;
    const current = typeof storedState === 'string' ? JSON.parse(storedState) : storedState || {};
    const storeSettings = current.storeSettings && typeof current.storeSettings === 'object' &&
      !Array.isArray(current.storeSettings) ? current.storeSettings : {};
    const next = {
      ...current,
      storeSettings: { ...storeSettings, founderPhotoUrl: imageUrl },
    };
    await connection.execute(
      'INSERT INTO admin_state (id, state) VALUES (1, ?) ON DUPLICATE KEY UPDATE state = VALUES(state)',
      [JSON.stringify(next)]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

router.post('/founder-photo', protect, requireAdminPermission('settings', 'manage'), parseFounderPhotoUpload, async (req, res) => {
  if (!req.file || !isSupportedImage(req.file.buffer)) {
    return res.status(400).json({ success: false, message: 'Choose a valid JPG, PNG, or WebP image.' });
  }

  try {
    const imageUrl = await uploadCloudinaryImage(req.file, {
      folder: 'itsaathi/about',
      publicId: 'founder-photo',
    });
    await saveFounderPhotoUrl(imageUrl);
    return res.status(200).json({ success: true, imageUrl });
  } catch (error) {
    console.error('Unable to update About page founder photo:', error.message);
    const configurationError = error.code === 'CLOUDINARY_NOT_CONFIGURED';
    return res.status(configurationError ? 503 : 500).json({
      success: false,
      message: configurationError
        ? 'Founder photo uploads are not configured on the server.'
        : 'Unable to save the founder photo.',
    });
  }
});

router.get('/content', async (req, res) => {
  try {
    const [rows] = await query('SELECT state FROM admin_state WHERE id = 1 LIMIT 1');
    const storedState = rows.length
      ? typeof rows[0].state === 'string' ? JSON.parse(rows[0].state) : rows[0].state
      : {};
    const state = storedState && typeof storedState === 'object' ? storedState : {};
    const activeItems = (items) => (Array.isArray(items) ? items : []).filter((item) => (
      item && typeof item === 'object' &&
      (!item.status || String(item.status).toLowerCase() === 'active')
    ));
    const publishedPosts = (items) => (Array.isArray(items) ? items : []).filter((item) => (
      item && typeof item === 'object' &&
      (!item.status || ['active', 'published'].includes(String(item.status).toLowerCase()))
    ));
    const validInstagramUrl = (value) => {
      try {
        const url = new URL(String(value || ''));
        return ['instagram.com', 'www.instagram.com'].includes(url.hostname.toLowerCase())
          ? `https://www.instagram.com${url.pathname.replace(/\/+$/, '')}`
          : '';
      } catch {
        return '';
      }
    };
    const storeSettings = state.storeSettings && typeof state.storeSettings === 'object' &&
      !Array.isArray(state.storeSettings) ? state.storeSettings : {};
    const founderPhotoUrl = (() => {
      try {
        const url = new URL(String(storeSettings.founderPhotoUrl || ''));
        return url.protocol === 'https:' ? url.toString() : '';
      } catch {
        return '';
      }
    })();

    return res.status(200).json({
      success: true,
      content: {
        banners: activeItems(state.banners),
        blogs: publishedPosts(state.blogs),
        brands: activeItems(state.brands),
        categories: activeItems(state.categories),
        faqs: activeItems(state.faqs),
        testimonials: (Array.isArray(state.testimonials) ? state.testimonials : []).filter(
          (item) => item && typeof item === 'object' && String(item.status || '').toLowerCase() === 'approved'
        ),
        instagram: {
          profileUrl: validInstagramUrl(storeSettings.instagramProfileUrl),
          postUrls: (Array.isArray(storeSettings.instagramPostUrls) ? storeSettings.instagramPostUrls : [])
            .map(validInstagramUrl)
            .filter((url) => url && /\/(p|reel|tv)\//i.test(new URL(url).pathname)),
        },
        settings: {
          storeName: String(storeSettings.storeName || 'IT SAATHI'),
          gstRate: storeGstRate(storeSettings.gstRate),
          storePhone: String(storeSettings.storePhone || ''),
          storeEmail: String(storeSettings.storeEmail || ''),
          whatsappNumber: String(storeSettings.whatsappNumber || storeSettings.storePhone || ''),
          supportHours: String(storeSettings.supportHours || ''),
          storeAddress: String(storeSettings.storeAddress || ''),
          storeGstin: String(storeSettings.storeGstin || ''),
          founderPhotoUrl,
          currencySymbol: String(storeSettings.currencySymbol || '₹'),
          freeShippingMinimum: Number(storeSettings.freeShippingMinimum ?? 0),
          codEnabled: storeSettings.codEnabled !== false,
          snowfallEnabled: storeSettings.snowfallEnabled !== false,
          showOutOfStock: storeSettings.showOutOfStock !== false,
          maintenanceMode: Boolean(storeSettings.maintenanceMode),
          announcementText: String(storeSettings.announcementText || ''),
          metaTitle: String(storeSettings.metaTitle || ''),
          metaDescription: String(storeSettings.metaDescription || ''),
          facebookUrl: String(storeSettings.facebookUrl || ''),
          youtubeUrl: String(storeSettings.youtubeUrl || ''),
        },
      },
    });
  } catch (error) {
    console.error('Unable to load public store content:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to load store content',
    });
  }
});

export default router;
