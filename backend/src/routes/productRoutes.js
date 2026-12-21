import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v2 as cloudinary } from 'cloudinary';
import ProductImage from '../models/ProductImage.js';
import { getPool, query, withCatalogWriteLock } from '../config/db.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireAdminPermission } from '../middleware/adminMiddleware.js';
import { toStorefrontProduct } from '../utils/storefrontProduct.js';

const initialProducts = [];

const legacyProductMarkers = [
  '25 pin m/m cable',
  'adaptor 12 volt 1.5amp',
  'hikvision 2mp hd dome surveillance camera',
  'tp-link ac1200 dual band gigabit wi-fi router',
  'd-link cat6 utp copper solid lan cable',
  'scanner cable heavy',
  'usb to vga 3.0',
];

const catalogFilePath = path.resolve(process.cwd(), 'uploads', 'itsaathi_products.json');

const isLegacySeedCatalog = (products) => {
  if (!Array.isArray(products) || products.length === 0) return false;
  return products.some((product) => {
    const name = String(product?.name || '').toLowerCase();
    return legacyProductMarkers.some((marker) => name.includes(marker));
  });
};

const readFileCatalog = () => {
  try {
    if (fs.existsSync(catalogFilePath)) {
      const raw = fs.readFileSync(catalogFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      const products = Array.isArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.products)
          ? parsed.products
          : [];

      if (isLegacySeedCatalog(products)) {
        fs.writeFileSync(catalogFilePath, JSON.stringify([], null, 2), 'utf8');
        return initialProducts;
      }

      return products.map(normalizeDatabaseProduct);
    }
  } catch (error) {
    console.warn('Unable to read shared product catalog:', error.message);
  }
  return initialProducts;
};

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

const isCustomerVisible = (product) => (
  isProductActive(product) || Number(product?.stock) <= 0
);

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

  return readFileCatalog();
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
           badge, section, short_description, description, specs, image, stock, isActive,
           seoTitle, seoDescription, seoKeywords)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
           section = VALUES(section),
           short_description = VALUES(short_description),
           description = VALUES(description),
           specs = VALUES(specs),
           image = IF(?, COALESCE(NULLIF(TRIM(VALUES(image)), ''), products.image), products.image),
           stock = IF(?, VALUES(stock), products.stock),
           isActive = IF(?, VALUES(isActive), products.isActive),
           seoTitle = IF(?, VALUES(seoTitle), products.seoTitle),
           seoDescription = IF(?, VALUES(seoDescription), products.seoDescription),
           seoKeywords = IF(?, VALUES(seoKeywords), products.seoKeywords)`,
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
          product.section || null,
          product.short ?? product.short_description ?? '',
          product.description || '',
          JSON.stringify(parseSpecs(product.specs)),
          product.image ?? null,
          stock,
          product.isActive === undefined ? 1 : (product.isActive ? 1 : 0),
          product.seoTitle ?? product.seo_title ?? null,
          product.seoDescription ?? product.seo_description ?? null,
          product.seoKeywords ?? product.seo_keywords ?? null,
          Object.prototype.hasOwnProperty.call(product, 'image') ? 1 : 0,
          stockProvided ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, 'isActive') ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, 'seoTitle') || Object.prototype.hasOwnProperty.call(product, 'seo_title') ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, 'seoDescription') || Object.prototype.hasOwnProperty.call(product, 'seo_description') ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, 'seoKeywords') || Object.prototype.hasOwnProperty.call(product, 'seo_keywords') ? 1 : 0,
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
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif|svg/;
  const mimetype = allowedTypes.test(file.mimetype);
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());

  if (mimetype && extname) {
    return cb(null, true);
  }
  cb(new Error('Only image files (jpg, jpeg, png, webp, gif, svg) are allowed!'));
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter,
});

const uploadProductImage = (file, productSlug) => {
  const config = {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  };
  if (Object.values(config).some((value) => !value || /^your_/i.test(value))) {
    const error = new Error('Set real CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET values in the server environment.');
    error.code = 'CLOUDINARY_NOT_CONFIGURED';
    throw error;
  }

  cloudinary.config(config);
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      {
        folder: 'itsaathi/products',
        public_id: productSlug,
        overwrite: true,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url) return reject(new Error('Cloudinary did not return an image URL'));
        resolve(result.secure_url);
      }
    ).end(file.buffer);
  });
};

// Helper to get image mappings
const getImageMap = async () => {
  const mappings = await ProductImage.find({});
  const responseMap = {};
  mappings.forEach((mapping) => {
    responseMap[mapping.productSlug] = mapping.imageUrl;
  });
  return responseMap;
};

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
    const liveProducts = await readSharedCatalog();
    const featured = liveProducts
      .filter(isCustomerVisible)
      .filter((p) => p.section === 'featured' || p.badge === 'Popular' || p.badge === 'Best Seller')
      .slice(0, 12)
      .map((p) => ({
        ...toStorefrontProduct(p, req.authType === 'customer'),
        image: imageMap[p.slug] || p.image || null,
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

    if (!productSlug) {
      return res.status(400).json({
        success: false,
        message: 'Product slug is required',
      });
    }

    if (imageUrl === '' && !req.file) {
      await ProductImage.deleteByProductSlug(productSlug);
      return res.status(200).json({
        success: true,
        message: 'Product image mapping removed successfully',
      });
    }

    const finalImageUrl = req.file
      ? await uploadProductImage(req.file, productSlug)
      : imageUrl;

    if (!finalImageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Either an uploaded image file or a valid imageUrl is required',
      });
    }

    // Upsert the image URL for the product slug
    const updatedMapping = await ProductImage.upsertByProductSlug(productSlug, finalImageUrl);

    res.status(200).json({
      success: true,
      message: 'Product image associated successfully',
      data: updatedMapping,
    });
  } catch (error) {
    const configurationError = error.code === 'CLOUDINARY_NOT_CONFIGURED';
    res.status(configurationError ? 503 : 500).json({
      success: false,
      message: configurationError
        ? 'Product image uploads are not configured'
        : 'Failed to associate product image',
      error: error.message,
      code: error.code,
    });
  }
});

// GET /api/products - Get all products with filtering, search, and pagination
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
    const liveProducts = await readSharedCatalog();

    let filtered = liveProducts.filter(isCustomerVisible);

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
      const q = search.toLowerCase().trim();
      filtered = filtered.filter(
        (p) =>
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          ((p.categories || [p.category]).some((name) => String(name).toLowerCase().includes(q))) ||
          (p.description && p.description.toLowerCase().includes(q))
      );
    }

    const total = filtered.length;
    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const startIndex = (parsedPage - 1) * parsedLimit;
    const paginated = filtered.slice(startIndex, startIndex + parsedLimit).map((p) => ({
      ...toStorefrontProduct(p, req.authType === 'customer'),
      image: imageMap[p.slug] || p.image || null,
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
      image: imageMap[product.slug] || product.image || null,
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

    const liveProducts = await readSharedCatalog();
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
    if (!isCustomerVisible(product)) {
      return res.status(404).json({
        success: false,
        message: 'Product is unavailable',
      });
    }

    res.status(200).json({
      success: true,
      product: {
        ...toStorefrontProduct(product, req.authType === 'customer'),
        image: imageMap[product.slug] || product.image || null,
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
