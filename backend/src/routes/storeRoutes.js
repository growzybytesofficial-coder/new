import express from 'express';
import { query } from '../config/db.js';

const router = express.Router();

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
    const storeSettings = state.storeSettings && typeof state.storeSettings === 'object' ? state.storeSettings : {};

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
          gstRate: Number(storeSettings.gstRate ?? 18),
          storePhone: String(storeSettings.storePhone || ''),
          storeEmail: String(storeSettings.storeEmail || ''),
          whatsappNumber: String(storeSettings.whatsappNumber || storeSettings.storePhone || ''),
          supportHours: String(storeSettings.supportHours || ''),
          storeAddress: String(storeSettings.storeAddress || ''),
          storeGstin: String(storeSettings.storeGstin || ''),
          currencySymbol: String(storeSettings.currencySymbol || '₹'),
          freeShippingMinimum: Number(storeSettings.freeShippingMinimum ?? 0),
          codEnabled: storeSettings.codEnabled !== false,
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
