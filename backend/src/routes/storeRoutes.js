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
