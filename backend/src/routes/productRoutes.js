import { hasOutOfStockBadge } from '../../../shared/cartStock.mjs';
import { matchesProduct, normalizeProductSearch } from '../../../shared/productSearch.mjs';
import { productPatch, productValue } from '../../../shared/bulkProduct.mjs';
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import ProductImage, { savePhoto } from '../models/ProductImage.js';
import { getPool, query, withCatalogWriteLock } from '../config/db.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireAdminPermission } from '../middleware/adminMiddleware.js';
import { toStorefrontProduct } from '../utils/storefrontProduct.js';
import { normalizeBulkPricing } from '../utils/productPricing.js';

const catalogFilePath = path.resolve(process.cwd(), 'uploads', 'itsaathi_products.json');

const parseSpecs = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return [];

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    return value.split(/[;\r\n]+/).map((item) => item.trim()).filter(Boolean);
  }

  return [];
};

const normalizeDatabaseProduct = (row) => {
  const id = row.id ?? row.product_id ?? row.productId;
  const name = String(row.name ?? row.product_name ?? '');
  const slug = row.slug || `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${id}`;
  const oldPrice = row.oldPrice ?? row.old_price ?? row.oldprice;

  return {
    ...row,
    id,
    slug,
    name,
    sku: row.sku ?? row.sku_code ?? '',
    category: row.category ?? '',
    price: Number(row.price) || 0,
    oldPrice: oldPrice == null || oldPrice === '' ? null : Number(oldPrice) || null,
    mrp: row.mrp == null || row.mrp === '' ? (oldPrice == null || oldPrice === '' ? null : Number(oldPrice) || null) : Number(row.mrp),
    purchaseRate: row.purchaseRate == null || row.purchaseRate === '' ? null : Number(row.purchaseRate),
    supplierMargin: Number(row.supplierMargin) || 0,
    retailPercentage: Number(row.retailPercentage) || 0,
    salePrice: row.salePrice == null || row.salePrice === '' ? null : Number(row.salePrice),
    retailPrice: row.retailPrice == null || row.retailPrice === '' ? null : Number(row.retailPrice),
    minSaleQty: Math.max(1, Number(row.minSaleQty) || 1),
    stockAlertQty: Math.max(0, Number(row.stockAlertQty) || 0),
    cashbackPercentage: Number(row.cashbackPercentage) || 0,
    bulkPricing: normalizeBulkPricing(row.bulkPricing),
    boxSize: Math.max(1, Number(row.boxSize) || 1),
    preOrderStatus: row.preOrderStatus === true || [1, '1', 'true', 'yes', 'Yes'].includes(row.preOrderStatus),
    preOrderDays: Math.max(0, Number(row.preOrderDays) || 0),
    short: row.short ?? row.short_description ?? row.shortDescription ?? '',
    description: row.description ?? row.full_description ?? '',
    specs: parseSpecs(row.specs),
    image: row.image ?? row.image_url ?? null,
    stock: Number.isInteger(Number(row.stock)) && Number(row.stock) >= 0 ? Number(row.stock) : 0,
    isActive: row.isActive === undefined
      ? true
      : ![false, 0, '0', 'false'].includes(typeof row.isActive === 'string' ? row.isActive.toLowerCase() : row.isActive),
    seoTitle: row.seoTitle ?? row.seo_title ?? '',
    seoDescription: row.seoDescription ?? row.seo_description ?? '',
    seoKeywords: row.seoKeywords ?? row.seo_keywords ?? '',
  };
};

const isProductActive = (product) => ![false, 0, '0', 'false'].includes(
  typeof product?.isActive === 'string' ? product.isActive.toLowerCase() : product?.isActive
);

const readStorefrontCatalog = async () => {
  const [rows] = await query('SELECT state FROM admin_state WHERE id = 1');
  const state = typeof rows[0]?.state === 'string' ? JSON.parse(rows[0].state) : rows[0]?.state;
  const showOutOfStock = state?.storeSettings?.showOutOfStock !== false;
  return (await readSharedCatalog()).filter(product =>
    isProductActive(product) && (showOutOfStock || hasOutOfStockBadge(product) || Number(product.stock) > 0)
  );
};

const readSharedCatalog = async () => {
  const [rows] = await query('SELECT * FROM products ORDER BY id');
  if (rows.length) {
    const [assignments] = await query(
      `SELECT pc.productId, c.id, c.name FROM product_categories pc
       JOIN categories c ON c.id = pc.categoryId ORDER BY c.displayOrder, c.name`
    );
    const byProduct = new Map();
    for (const assignment of assignments) {
      const items = byProduct.get(String(assignment.productId)) || [];
      items.push({ id: assignment.id, name: assignment.name });
      byProduct.set(String(assignment.productId), items);
    }
    return rows.map((row) => {
      const product = normalizeDatabaseProduct(row);
      const assigned = byProduct.get(String(product.id)) || [];
      return {
        ...product,
        categoryIds: assigned.map((category) => category.id),
        categories: assigned.length ? assigned.map((category) => category.name) : (product.category ? [product.category] : []),
        category: assigned[0]?.name || product.category || '',
      };
    });
  }

  return [];
};

export const getOrderableProducts = async () => (
  (await readSharedCatalog()).filter(isProductActive)
);

export const findSharedProductById = async (id) => (
  (await readSharedCatalog()).find((product) => String(product.id) === String(id)) || null
);

const writeSharedCatalog = (products) => {
  if (!Array.isArray(products)) return false;
  try {
    fs.writeFileSync(catalogFilePath, JSON.stringify(products, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.warn('Unable to write shared product catalog:', error.message);
    return false;
  }
};

const syncDatabaseCatalog = async (products) => {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();
    for (const product of products) {
      const price = Number(product.price);
      const retailPercentage = product.retailPercentage === undefined || product.retailPercentage === null
        ? 0
        : Number(product.retailPercentage);
      if (!Number.isFinite(price) || price < 0) {
        throw new Error(`Product ${product.id} has an invalid price`);
      }
      if (!Number.isFinite(retailPercentage) || retailPercentage < -99.99 || retailPercentage > 999999.99) {
        const error = new Error(`Product ${product.id} has an invalid retail percentage`);
        error.statusCode = 400;
        throw error;
      }
      const stockProvided = Object.prototype.hasOwnProperty.call(product, 'stock');
      const stock = stockProvided ? Number(product.stock) : 0;
      if (stockProvided && (!Number.isInteger(stock) || stock < 0)) {
        throw new Error(`Product ${product.id} has an invalid stock value`);
      }
      const hasBulkPricing = Object.prototype.hasOwnProperty.call(product, 'bulkPricing');
      const bulkPricing = hasBulkPricing ? normalizeBulkPricing(product.bulkPricing) : null;

      const hasCategoryIds = Object.prototype.hasOwnProperty.call(product, 'categoryIds');
      let categoryIds = [];
      let primaryCategory = String(product.category || '');
      if (hasCategoryIds) {
        if (!Array.isArray(product.categoryIds) || product.categoryIds.some((id) => typeof id !== 'string' || !id.trim())) {
          const error = new Error(`Product ${product.id} has invalid category IDs`);
          error.statusCode = 400;
          throw error;
        }
        categoryIds = [...new Set(product.categoryIds.map((id) => id.trim()))];
        if (!categoryIds.length) primaryCategory = '';
        if (categoryIds.length) {
          const [categoryRows] = await connection.execute(
            `SELECT id, name FROM categories WHERE id IN (${categoryIds.map(() => '?').join(',')})`,
            categoryIds
          );
          if (categoryRows.length !== categoryIds.length) {
            const error = new Error(`Product ${product.id} includes an unknown category`);
            error.statusCode = 400;
            throw error;
          }
          const categoryById = new Map(categoryRows.map((category) => [category.id, category]));
          const seenCategoryNames = new Set();
          categoryIds = categoryIds.filter((id) => {
            const key = categoryById.get(id)?.name.trim().toLowerCase();
            if (!key || seenCategoryNames.has(key)) return false;
            seenCategoryNames.add(key);
            return true;
          });
          primaryCategory = categoryById.get(categoryIds[0])?.name || primaryCategory;
        }
      }

      await connection.execute(
        `INSERT INTO products
          (id, name, sku, category, price, old_price, purchaseRate,
           supplierMargin, retailPercentage, salePrice, retailPrice, minSaleQty,
           stockAlertQty, cashbackPercentage, boxSize, preOrderStatus, preOrderDays,
           badge, savedPromoBadge, section, short_description, description, specs, image, stock, isActive,
           seoTitle, seoDescription, seoKeywords, bulkPricing)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           sku = VALUES(sku),
           category = VALUES(category),
           price = VALUES(price),
           old_price = VALUES(old_price),
           purchaseRate = VALUES(purchaseRate),
           supplierMargin = VALUES(supplierMargin),
           retailPercentage = VALUES(retailPercentage),
           salePrice = VALUES(salePrice),
           retailPrice = VALUES(retailPrice),
           minSaleQty = VALUES(minSaleQty),
           stockAlertQty = VALUES(stockAlertQty),
           cashbackPercentage = VALUES(cashbackPercentage),
           boxSize = VALUES(boxSize),
           preOrderStatus = VALUES(preOrderStatus),
           preOrderDays = VALUES(preOrderDays),
           badge = VALUES(badge),
           savedPromoBadge = VALUES(savedPromoBadge),
           section = VALUES(section),
           short_description = VALUES(short_description),
           description = VALUES(description),
           specs = VALUES(specs),
           image = IF(?, COALESCE(NULLIF(TRIM(VALUES(image)), ''), products.image), products.image),
           stock = IF(?, VALUES(stock), products.stock),
           isActive = IF(?, VALUES(isActive), products.isActive),
           seoTitle = IF(?, VALUES(seoTitle), products.seoTitle),
           seoDescription = IF(?, VALUES(seoDescription), products.seoDescription),
           seoKeywords = IF(?, VALUES(seoKeywords), products.seoKeywords),
           bulkPricing = IF(?, VALUES(bulkPricing), products.bulkPricing)`,
        [
          product.id,
          String(product.name || ''),
          String(product.sku || ''),
          primaryCategory,
          price,
          product.oldPrice ?? product.old_price ?? null,
          product.purchaseRate ?? null,
          Number(product.supplierMargin) || 0,
          retailPercentage,
          product.salePrice ?? null,
          product.retailPrice ?? null,
          Math.max(1, Number(product.minSaleQty) || 1),
          Math.max(0, Number(product.stockAlertQty) || 0),
          Number(product.cashbackPercentage) || 0,
          Math.max(1, Number(product.boxSize) || 1),
          product.preOrderStatus ? 1 : 0,
          Math.max(0, Number(product.preOrderDays) || 0),
          product.badge || null,
          product.savedPromoBadge || null,
          product.section || null,
          product.short ?? product.short_description ?? '',
          product.description || '',
          JSON.stringify(parseSpecs(product.specs)),
          product.image?.startsWith?.('/api/products/photo/') ? product.catalogImage ?? null : product.image ?? null,
          stock,
          product.isActive === undefined ? 1 : (product.isActive ? 1 : 0),
          product.seoTitle ?? product.seo_title ?? null,
          product.seoDescription ?? product.seo_description ?? null,
          product.seoKeywords ?? product.seo_keywords ?? null,
          bulkPricing === null ? null : JSON.stringify(bulkPricing),
          Object.prototype.hasOwnProperty.call(product, 'image') && !product.image?.startsWith?.('/api/products/photo/') ? 1 : 0,
          stockProvided ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, 'isActive') ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, 'seoTitle') || Object.prototype.hasOwnProperty.call(product, 'seo_title') ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, 'seoDescription') || Object.prototype.hasOwnProperty.call(product, 'seo_description') ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, 'seoKeywords') || Object.prototype.hasOwnProperty.call(product, 'seo_keywords') ? 1 : 0,
          hasBulkPricing ? 1 : 0,
        ]
      );

      if (hasCategoryIds) {
        await connection.execute('DELETE FROM product_categories WHERE productId = ?', [String(product.id)]);
        for (const categoryId of categoryIds) {
          await connection.execute('INSERT INTO product_categories (productId, categoryId) VALUES (?, ?)', [String(product.id), categoryId]);
        }
      }
    }

    const productIds = products.map((product) => String(product.id));
    if (productIds.length) {
      await connection.execute(
        `DELETE FROM products WHERE id NOT IN (${productIds.map(() => '?').join(', ')})`,
        productIds
      );
    } else {
      await connection.execute('DELETE FROM products');
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const router = express.Router();

const optionalProtect = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return protect(req, res, next);
};

// Filter to only allow image uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

// Helper to get image mappings
const getImageMap = async () => {
  const mappings = await ProductImage.find({});
  const responseMap = Object.create(null);
  mappings.forEach((mapping) => {
    responseMap[mapping.productSlug] = mapping.imageUrl;
  });
  // Legacy names changed on rename. Keep only the newest legacy link per stable ID.
  const legacy = new Map();
  for (const { productSlug, imageUrl } of mappings) {
    const id = productSlug.match(/-(prod-\d+)$/i)?.[1];
    if (id && !legacy.has(id)) legacy.set(id, imageUrl);
  }
  const [photos] = await query(
    `SELECT p.id, p.name, f.revision, f.mediaType FROM products p
     LEFT JOIN product_photo_files f ON BINARY p.id = BINARY f.productId`
  );
  for (const photo of photos) {
    const { slug } = normalizeDatabaseProduct(photo);
    if (!photo.revision) {
      if (!(slug in responseMap) && legacy.has(photo.id)) responseMap[slug] = legacy.get(photo.id);
      continue;
    }
    responseMap[slug] = photo.mediaType ? '/api/products/photo/' + photo.revision : null;
  }
  return responseMap;
};

function photoFields(product, map) {
  const mapped = map[product.slug];
  if (mapped === null) return { image: null, catalogImage: null, imageRemoved: true };
  return {
    image: mapped || product.image || null,
    catalogImage: mapped && mapped !== product.image ? product.image : null,
  };
}

router.get('/photo/:revision', async (req, res, next) => {
  try {
    if (!/^[a-f0-9]{32}$/.test(req.params.revision)) return res.sendStatus(404);
    const [rows] = await query('SELECT mediaType, photo FROM product_photo_files WHERE revision = ? LIMIT 1', [req.params.revision]);
    if (!rows[0]?.photo) return res.sendStatus(404);
    res.set({ 'Content-Type': rows[0].mediaType, 'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff' });
    return res.send(rows[0].photo);
  } catch (error) { next(error); }
});

// GET /api/products/images - Get all product-to-image mappings
router.get('/images', async (req, res) => {
  try {
    const responseMap = await getImageMap();
    res.status(200).json({
      success: true,
      images: responseMap,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve product images',
      error: error.message,
    });
  }
});

// GET /api/products/categories - Get unique list of product categories
router.get('/categories', async (req, res) => {
  try {
    const [rows] = await query("SELECT MIN(id) AS id, name, status, MIN(displayOrder) AS displayOrder FROM categories WHERE status = 'Active' GROUP BY LOWER(TRIM(name)), name, status ORDER BY MIN(displayOrder), name");
    const categories = ['All', ...rows.map((category) => category.name)];
    res.status(200).json({
      success: true,
      categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve categories',
      error: error.message,
    });
  }
});

// GET /api/products/featured - Get featured / popular products
router.get('/featured', optionalProtect, async (req, res) => {
  try {
    const imageMap = await getImageMap();
    const liveProducts = await readStorefrontCatalog();
    const featured = liveProducts
      .filter((p) => p.section === 'featured' || p.badge === 'Popular' || p.badge === 'Best Seller')
      .slice(0, 12)
      .map((p) => ({
        ...toStorefrontProduct(p, req.authType === 'customer'),
        ...photoFields(p, imageMap),
      }));

    res.status(200).json({
      success: true,
      count: featured.length,
      products: featured,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve featured products',
      error: error.message,
    });
  }
});

// POST /api/products/image - Upload/Insert a product image
router.post('/image', protect, requireAdminPermission('products', 'manage'), upload.single('image'), async (req, res) => {
  try {
    const { productSlug, imageUrl } = req.body;

    if (typeof productSlug !== 'string' || !productSlug.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Product slug is required',
      });
    }

    // Legacy JSON imports can seed links, but never overwrite an uploaded file or deletion.
    if (req.body.restore === true && typeof imageUrl === 'string' && /^https?:\/\//i.test(imageUrl)) {
      await query('INSERT IGNORE INTO product_images (id, productSlug, imageUrl) VALUES (UUID(), ?, ?)', [productSlug, imageUrl]);
      return res.json({ success: true });
    }
    const products = await readSharedCatalog();
    const product = products.find(p => req.body.productId != null
      ? String(p.id) === String(req.body.productId) : p.slug === productSlug);
    if (!product) return res.status(404).json({ message: 'Refresh products and try again.' });
    const remove = req.body.remove === true && !req.file;
    if (!remove) {
      const data = req.file?.buffer;
      const type = data && (
        data.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'image/jpeg' :
        data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'image/png' :
        data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP' ? 'image/webp' :
        ['GIF87a', 'GIF89a'].includes(data.toString('ascii', 0, 6)) ? 'image/gif' : null);
      if (!type || data.length < 32) return res.status(400).json({ message: 'Choose a valid JPG, PNG, WebP or GIF file.' });
      req.file.mimetype = type;
    }
    const url = await savePhoto(product.id, remove ? null : req.file);
    return res.json({ success: true, data: { productSlug: product.slug, imageUrl: url } });
  } catch (error) {
    console.error('Product photo write failed:', error.code);
    return res.status(500).json({ success: false, message: 'Photo could not be saved. Please retry.' });
  }
});

// Bulk edits lock the selected rows and verify the preview before committing.
router.post('/bulk', protect, requireAdminPermission('products', 'manage'), async (req, res) => {
  const { edits, change } = req.body || {};
  if (!change || !Array.isArray(edits) || !edits.length || edits.some(e => !e || typeof e.id !== 'string' || !e.id)
    || new Set(edits.map(e => e.id)).size !== edits.length) {
    return res.status(400).json({ success: false, message: 'Select distinct products.' });
  }
  try {
    const updates = await withCatalogWriteLock(async () => {
      const db = await getPool().getConnection();
      try {
        await db.beginTransaction();
        const patches = [];
        for (const edit of edits) {
          const [[raw]] = await db.execute('SELECT * FROM products WHERE id = ? FOR UPDATE', [edit.id]);
          const conflict = () => Object.assign(new Error('Catalog changed. Refresh products and review again.'), { statusCode: 409 });
          if (!raw || raw.id !== edit.id) throw conflict();
          const row = normalizeDatabaseProduct(raw);
          if (change.key === 'category') {
            const [links] = await db.execute('SELECT categoryId FROM product_categories WHERE productId = ?', [edit.id]);
            row.categoryIds = links.map(link => link.categoryId).sort();
          }
          let patch;
          try { patch = productPatch(row, change); }
          catch (error) { throw Object.assign(error, { statusCode: 400 }); }
          if (JSON.stringify(productValue(row, change.key)) !== JSON.stringify(edit.before)
            || JSON.stringify(patch) !== JSON.stringify(edit.after)) throw conflict();

          if (change.key === 'category') {
            const [[category]] = await db.execute('SELECT id, name FROM categories WHERE id = ?', [change.value]);
            if (!category) throw conflict();
            await db.execute('DELETE FROM product_categories WHERE productId = ?', [edit.id]);
            await db.execute('INSERT INTO product_categories (productId, categoryId) VALUES (?, ?)', [edit.id, category.id]);
            await db.execute('UPDATE products SET category = ? WHERE id = ?', [category.name, edit.id]);
            patch = { category: category.name, categories: [category.name], categoryIds: [category.id] };
          } else {
            // Only server-generated field names can enter this statement.
            const keys = Object.keys(patch).filter(key => key !== 'mrp');
            const columns = keys.map(key => (key === 'oldPrice' ? 'old_price' : key) + ' = ?');
            await db.execute('UPDATE products SET ' + columns.join(', ') + ' WHERE id = ?', [...keys.map(key => key === 'bulkPricing' ? JSON.stringify(patch[key]) : patch[key]), edit.id]);
          }
          patches.push({ id: edit.id, ...patch });
        }
        await db.commit();
        return patches;
      } catch (error) {
        await db.rollback();
        throw error;
      } finally {
        db.release();
      }
    });
    return res.json({ success: true, updates });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, message: error.statusCode ? error.message : 'Unable to save product changes.' });
  }
});

router.post('/sync', protect, requireAdminPermission('products', 'manage'), async (req, res) => {
  try {
    const { products: incomingProducts } = req.body || {};
    // Existing catalog entries may have a zero price while awaiting pricing.
    // Keep those records syncable, but do not allow new zero-priced products.
    const [zeroPriceRows] = await query('SELECT id FROM products WHERE price = 0');
    const existingZeroPriceIds = new Set(zeroPriceRows.map((row) => String(row.id)));
    if (!Array.isArray(incomingProducts) || incomingProducts.some((product) => {
      const price = Number(product?.price);
      const stockInput = product?.stock;
      const stock = stockInput === undefined ? null : Number(stockInput);
      const validId = (typeof product?.id === 'string' && product.id.trim() !== '') ||
        (typeof product?.id === 'number' && Number.isFinite(product.id));
      const stockHasValidType = stockInput === undefined ||
        typeof stockInput === 'number' ||
        (typeof stockInput === 'string' && stockInput.trim() !== '');
      return !product || typeof product !== 'object' || Array.isArray(product) ||
        !validId || !String(product.name || '').trim() ||
        !Number.isFinite(price) || price < 0 ||
        (price === 0 && !existingZeroPriceIds.has(String(product.id))) ||
        !stockHasValidType ||
        (stock !== null && (!Number.isInteger(stock) || stock < 0)) ||
        (product.isActive !== undefined && typeof product.isActive !== 'boolean') ||
        ['seoTitle', 'seoDescription', 'seoKeywords'].some((field) => (
          product[field] !== undefined && typeof product[field] !== 'string'
        ));
    })) {
      return res.status(400).json({
        success: false,
        message: 'Products require an ID, a name, a non-negative price (zero is allowed only for existing products), non-negative integer stock, boolean isActive, and string SEO fields',
      });
    }

    await withCatalogWriteLock(() => syncDatabaseCatalog(incomingProducts));
    const syncedProducts = await readSharedCatalog();
    if (!writeSharedCatalog(syncedProducts)) {
      console.warn('Product catalog synced to MySQL but its JSON snapshot could not be updated');
    }

    res.status(200).json({
      success: true,
      message: 'Product catalog synced successfully',
      count: incomingProducts.length,
      products: syncedProducts,
    });
  } catch (error) {
    console.error('Unable to sync product catalog:', error.message);
    res.status(error.statusCode || 500).json({ success: false, message: error.statusCode ? error.message : 'Failed to sync products', error: error.message });
  }
});

// Update one product against a fresh database snapshot so an old browser catalog
// cannot erase other product changes while saving this edit.
router.put('/:id', protect, requireAdminPermission('products', 'manage'), async (req, res) => {
  try {
    const product = req.body?.product;
    const productId = String(req.params.id);
    if (!product || typeof product !== 'object' || Array.isArray(product) || String(product.id) !== productId) {
      return res.status(400).json({ success: false, message: 'A matching product record is required.' });
    }

    const [existingRows] = await query('SELECT id, price FROM products WHERE id = ? LIMIT 1', [productId]);
    if (!existingRows.length) return res.status(404).json({ success: false, message: 'Product was not found in the database.' });

    const price = Number(product.price);
    const stock = product.stock === undefined ? null : Number(product.stock);
    if (!String(product.name || '').trim() || !Number.isFinite(price) || price < 0 ||
        (price === 0 && Number(existingRows[0].price) !== 0) ||
        (stock !== null && (!Number.isInteger(stock) || stock < 0)) ||
        (product.isActive !== undefined && typeof product.isActive !== 'boolean') ||
        ['seoTitle', 'seoDescription', 'seoKeywords'].some((field) => product[field] !== undefined && typeof product[field] !== 'string')) {
      return res.status(400).json({ success: false, message: 'Product fields contain an invalid price, stock, status, or SEO value.' });
    }

    let savedProduct;
    await withCatalogWriteLock(async () => {
      const currentProducts = await readSharedCatalog();
      const currentIndex = currentProducts.findIndex((item) => String(item.id) === productId);
      if (currentIndex === -1) return;
      const nextProducts = currentProducts.map((item, index) => index === currentIndex ? product : item);
      await syncDatabaseCatalog(nextProducts);
      const syncedProducts = await readSharedCatalog();
      writeSharedCatalog(syncedProducts);
      savedProduct = syncedProducts.find((item) => String(item.id) === productId);
    });

    if (!savedProduct) return res.status(404).json({ success: false, message: 'Product was not found in the database.' });
    return res.status(200).json({ success: true, product: savedProduct });
  } catch (error) {
    console.error(`Unable to save product ${req.params.id}:`, error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to save product changes.',
      error: error.message,
    });
  }
});

router.get('/', optionalProtect, async (req, res) => {
  try {
    const { search, category, section, badge, limit = 50, page = 1 } = req.query;
    const imageMap = await getImageMap();
    const liveProducts = await readStorefrontCatalog();
    res.set('Cache-Control', 'private, no-store');

    let filtered = liveProducts;

    if (category && category.toLowerCase() !== 'all') {
      const targetCat = category.toLowerCase();
      filtered = filtered.filter((p) => (p.categories || [p.category]).some((name) => String(name).toLowerCase() === targetCat));
    }

    if (section) {
      filtered = filtered.filter((p) => p.section === section);
    }

    if (badge) {
      filtered = filtered.filter((p) => p.badge && p.badge.toLowerCase() === badge.toLowerCase());
    }

    if (search) {
      const q = normalizeProductSearch(search);
      filtered = filtered.filter(p => matchesProduct(p, q) || normalizeProductSearch(p.description).includes(q));
    }

    const total = filtered.length;
    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const startIndex = (parsedPage - 1) * parsedLimit;
    const paginated = filtered.slice(startIndex, startIndex + parsedLimit).map((p) => ({
      ...toStorefrontProduct(p, req.authType === 'customer'),
      ...photoFields(p, imageMap),
    }));

    res.status(200).json({
      success: true,
      count: paginated.length,
      total,
      page: parsedPage,
      pages: Math.ceil(total / parsedLimit),
      products: paginated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve products',
      error: error.message,
    });
  }
});

// Admin catalog access includes inactive products for management and hydration.
router.get('/admin', protect, requireAdminPermission('products', 'view'), async (req, res) => {
  try {
    const imageMap = await getImageMap();
    const products = (await readSharedCatalog()).map((product) => ({
      ...product,
      ...photoFields(product, imageMap),
    }));
    return res.status(200).json({ success: true, count: products.length, products });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve admin products',
      error: error.message,
    });
  }
});

// GET /api/products/:idOrSlug - Get single product by ID or Slug
router.get('/:idOrSlug', optionalProtect, async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const imageMap = await getImageMap();

    const liveProducts = await readStorefrontCatalog();
    const product = liveProducts.find(
      (p) =>
        String(p.id) === String(idOrSlug) ||
        p.slug === idOrSlug ||
        (p.sku && p.sku.toLowerCase() === idOrSlug.toLowerCase())
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }
    res.status(200).json({
      success: true,
      product: {
        ...toStorefrontProduct(product, req.authType === 'customer'),
        ...photoFields(product, imageMap),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve product',
      error: error.message,
    });
  }
});

export default router;
