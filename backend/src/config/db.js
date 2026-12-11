import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import { randomBytes } from 'crypto';

let pool;

const findDatabaseRoot = () => {
  let directory = process.cwd();
  while (directory !== path.dirname(directory)) {
    if (fs.existsSync(path.join(directory, 'backend', 'src', 'server.js'))) return directory;
    directory = path.dirname(directory);
  }
  return process.cwd();
};

const databaseRoot = findDatabaseRoot();

const timestamp = (value) => {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime())
    ? new Date()
    : date.toISOString().slice(0, 19).replace('T', ' ');
};

const jsonValue = (value, fallback) => JSON.stringify(value === undefined ? fallback : value);

const ensureColumns = async (tableName, columns) => {
  const [rows] = await pool.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [tableName]
  );
  const existing = new Set(rows.map((row) => row.COLUMN_NAME));
  for (const [name, definition] of Object.entries(columns)) {
    if (existing.has(name)) continue;
    await pool.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${name}\` ${definition}`);
  }
};

const legacyRows = (filePath, key) => {
  if (!fs.existsSync(filePath)) return [];
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return Array.isArray(data[key]) ? data[key] : [];
};

const migrateLegacyData = async () => {
  const connection = await pool.getConnection();
  try {
    const [existing] = await connection.execute(
      'SELECT name FROM app_migrations WHERE name = ?',
      ['legacy_json_to_mysql_v1']
    );
    if (existing.length) return;

    await connection.beginTransaction();
    const localDbPaths = [
      path.join(databaseRoot, 'uploads', 'local_db.json'),
      path.join(databaseRoot, 'backend', 'uploads', 'local_db.json'),
    ];

    for (const filePath of localDbPaths) {
      for (const user of legacyRows(filePath, 'users')) {
        if (!user.email || !user.password) {
          throw new Error(`Cannot migrate incomplete legacy user from ${filePath}`);
        }
        await connection.execute(
          `INSERT IGNORE INTO users
            (id, name, email, password, phone, role, companyName, gstin, status,
             cashbackBalance, usedCashback, orderCount, totalSpent, referralCount, lastActive,
             isBlocked, forcePasswordChange, addresses, resetPasswordToken,
             resetPasswordExpire, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            user._id || randomBytes(12).toString('hex'),
            user.name || 'Customer',
            String(user.email).toLowerCase(),
            user.password,
            user.phone || null,
            user.role || 'customer',
            user.companyName || '',
            user.gstin || '',
            user.status || 'Active',
            Number(user.cashbackBalance) || 0,
            Number(user.usedCashback) || 0,
            Number(user.orderCount) || 0,
            Number(user.totalSpent) || 0,
            Number(user.referralCount) || 0,
            timestamp(user.lastActive),
            Boolean(user.isBlocked) || [
              'suspended',
              'blocked',
              'pendingapproval',
              'pending approval',
              'inactive',
              'disabled',
            ].includes(String(user.status || '').toLowerCase()),
            Boolean(user.forcePasswordChange),
            jsonValue(user.addresses, []),
            user.resetPasswordToken || null,
            user.resetPasswordExpire ? timestamp(user.resetPasswordExpire) : null,
            timestamp(user.createdAt),
            timestamp(user.updatedAt),
          ]
        );
      }

      for (const image of legacyRows(filePath, 'productimages')) {
        if (!image.productSlug || !image.imageUrl) continue;
        await connection.execute(
          `INSERT IGNORE INTO product_images (id, productSlug, imageUrl, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?)`,
          [
            image._id || randomBytes(12).toString('hex'),
            image.productSlug,
            image.imageUrl,
            timestamp(image.createdAt),
            timestamp(image.updatedAt),
          ]
        );
      }

      for (const order of legacyRows(filePath, 'orders')) {
        if (!order.orderId) continue;
        await connection.execute(
          `INSERT IGNORE INTO orders
            (id, orderId, customerName, customerEmail, customerPhone, shippingAddress, shippingPincode,
             items, totalAmount, status, paymentMethod, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            order._id || randomBytes(12).toString('hex'),
            order.orderId,
            order.customerName || '',
            order.customerEmail || '',
            order.customerPhone || '',
            order.shippingAddress || '',
            order.shippingPincode || '',
            jsonValue(order.items, []),
            Number(order.totalAmount) || 0,
            order.status || 'Pending',
            order.paymentMethod || 'COD',
            timestamp(order.createdAt),
            timestamp(order.updatedAt),
          ]
        );
      }

      for (const enquiry of legacyRows(filePath, 'enquiries')) {
        if (!enquiry.enquiryId) continue;
        await connection.execute(
          `INSERT IGNORE INTO enquiries
            (id, enquiryId, name, email, phone, city, subject, inquiryType, message,
             needCallback, bulkPricing, status, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            enquiry._id || randomBytes(12).toString('hex'),
            enquiry.enquiryId,
            enquiry.name || '',
            enquiry.email || '',
            enquiry.phone || '',
            enquiry.city || '',
            enquiry.subject || 'General Inquiry',
            enquiry.inquiryType || 'Product Inquiry',
            enquiry.message || '',
            Boolean(enquiry.needCallback),
            Boolean(enquiry.bulkPricing),
            enquiry.status || 'New',
            timestamp(enquiry.createdAt),
            timestamp(enquiry.updatedAt),
          ]
        );
      }
    }

    const legacyStatePaths = [
      path.join(databaseRoot, 'backend', 'uploads', 'admin_state.json'),
      path.join(databaseRoot, 'uploads', 'admin_state.json'),
    ];
    for (const filePath of legacyStatePaths) {
      if (!fs.existsSync(filePath)) continue;
      const state = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      await connection.execute(
        'INSERT IGNORE INTO admin_state (id, state) VALUES (1, ?)',
        [JSON.stringify(state)]
      );
      break;
    }

    await connection.execute(
      'INSERT IGNORE INTO app_migrations (name) VALUES (?)',
      ['legacy_json_to_mysql_v1']
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const getPool = () => {
  if (!pool) throw new Error('MySQL connection has not been initialized');
  return pool;
};

export const query = (sql, parameters = []) => getPool().execute(sql, parameters);

export const closeDB = async () => {
  if (!pool) return;
  const activePool = pool;
  pool = undefined;
  await activePool.end();
};

const initializeSchema = async () => {
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(254) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      phone VARCHAR(64) NULL,
      role VARCHAR(32) NOT NULL DEFAULT 'customer',
      companyName VARCHAR(255) NOT NULL DEFAULT '',
      panNumber VARCHAR(10) NOT NULL DEFAULT '',
      gstin VARCHAR(32) NOT NULL DEFAULT '',
      dateOfBirth DATE NULL,
      referralCode VARCHAR(64) NOT NULL DEFAULT '',
      status VARCHAR(32) NOT NULL DEFAULT 'Active',
      cashbackBalance DECIMAL(12, 2) NOT NULL DEFAULT 0,
      usedCashback DECIMAL(12, 2) NOT NULL DEFAULT 0,
      orderCount INT NOT NULL DEFAULT 0,
      totalSpent DECIMAL(12, 2) NOT NULL DEFAULT 0,
      referralCount INT NOT NULL DEFAULT 0,
      lastActive DATETIME NULL,
      isBlocked BOOLEAN NOT NULL DEFAULT FALSE,
      forcePasswordChange BOOLEAN NOT NULL DEFAULT FALSE,
      addresses JSON NOT NULL,
      resetPasswordToken VARCHAR(128) NULL,
      resetPasswordExpire DATETIME NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS product_images (
      id VARCHAR(64) PRIMARY KEY,
      productSlug VARCHAR(255) NOT NULL UNIQUE,
      imageUrl TEXT NOT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS products (
      id VARCHAR(191) PRIMARY KEY,
      name VARCHAR(255) NOT NULL DEFAULT '',
      sku VARCHAR(191) NOT NULL DEFAULT '',
      category VARCHAR(255) NOT NULL DEFAULT '',
      price DECIMAL(12, 2) NOT NULL DEFAULT 0,
      old_price DECIMAL(12, 2) NULL,
      purchaseRate DECIMAL(12, 2) NULL,
      supplierMargin DECIMAL(8, 2) NOT NULL DEFAULT 0,
      retailPercentage DECIMAL(8, 2) NOT NULL DEFAULT 0,
      salePrice DECIMAL(12, 2) NULL,
      retailPrice DECIMAL(12, 2) NULL,
      minSaleQty INT UNSIGNED NOT NULL DEFAULT 1,
      stockAlertQty INT UNSIGNED NOT NULL DEFAULT 10,
      cashbackPercentage DECIMAL(8, 2) NOT NULL DEFAULT 0,
      boxSize DECIMAL(10, 2) NOT NULL DEFAULT 1,
      preOrderStatus BOOLEAN NOT NULL DEFAULT FALSE,
      preOrderDays INT UNSIGNED NOT NULL DEFAULT 0,
      badge VARCHAR(100) NULL,
      section VARCHAR(100) NULL,
      short_description TEXT NULL,
      description LONGTEXT NULL,
      specs JSON NULL,
      image TEXT NULL,
      stock INT UNSIGNED NOT NULL DEFAULT 0,
      isActive BOOLEAN NOT NULL DEFAULT TRUE,
      seoTitle VARCHAR(255) NULL,
      seoDescription TEXT NULL,
      seoKeywords TEXT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX products_sku (sku)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS orders (
      id VARCHAR(64) PRIMARY KEY,
      orderId VARCHAR(64) NOT NULL UNIQUE,
      customerName VARCHAR(255) NOT NULL,
      customerEmail VARCHAR(254) NOT NULL,
      customerPhone VARCHAR(64) NOT NULL,
      alternatePhone VARCHAR(32) NULL,
      shippingAddress TEXT NOT NULL,
      nearestLandmark VARCHAR(255) NULL,
      shippingArea VARCHAR(255) NULL,
      shippingState VARCHAR(100) NULL,
      shippingPincode VARCHAR(6) NOT NULL DEFAULT '',
      items JSON NOT NULL,
      totalAmount DECIMAL(12, 2) NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'Pending',
      paymentMethod VARCHAR(32) NOT NULL DEFAULT 'COD',
      couponApplied VARCHAR(128) NULL,
      trackingNumber VARCHAR(128) NULL,
      privateNote TEXT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX orders_customer_email_created_at (customerEmail, createdAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS enquiries (
      id VARCHAR(64) PRIMARY KEY,
      enquiryId VARCHAR(64) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(254) NOT NULL,
      phone VARCHAR(64) NOT NULL,
      city VARCHAR(255) NOT NULL DEFAULT '',
      subject VARCHAR(255) NOT NULL DEFAULT 'General Inquiry',
      inquiryType VARCHAR(100) NOT NULL DEFAULT 'Product Inquiry',
      message TEXT NOT NULL,
      needCallback BOOLEAN NOT NULL DEFAULT FALSE,
      bulkPricing BOOLEAN NOT NULL DEFAULT FALSE,
      status VARCHAR(32) NOT NULL DEFAULT 'New',
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS admin_state (
      id TINYINT PRIMARY KEY,
      state JSON NOT NULL,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS saved_invoices (
      id VARCHAR(64) PRIMARY KEY,
      invoiceNumber VARCHAR(128) NOT NULL UNIQUE,
      status VARCHAR(16) NOT NULL DEFAULT 'saved',
      data JSON NOT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS integration_credentials (
      provider VARCHAR(64) PRIMARY KEY,
      credentialCiphertext LONGTEXT NOT NULL,
      credentialIv VARCHAR(64) NOT NULL,
      credentialAuthTag VARCHAR(64) NOT NULL,
      settings JSON NOT NULL,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS app_migrations (
      name VARCHAR(100) PRIMARY KEY,
      completedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  ];

  for (const statement of statements) {
    await pool.query(statement);
  }

  // Keep upgrades additive so existing customer, order, and catalog data is preserved.
  await ensureColumns('orders', {
    alternatePhone: 'VARCHAR(32) NULL',
    nearestLandmark: 'VARCHAR(255) NULL',
    shippingArea: 'VARCHAR(255) NULL',
    shippingState: 'VARCHAR(100) NULL',
    shippingPincode: "VARCHAR(6) NOT NULL DEFAULT ''",
    couponApplied: 'VARCHAR(128) NULL',
    trackingNumber: 'VARCHAR(128) NULL',
    privateNote: 'TEXT NULL',
    shipmozoOrderId: 'VARCHAR(128) NULL',
    shipmozoReferenceId: 'VARCHAR(128) NULL',
    shipmozoCourier: 'VARCHAR(128) NULL',
    shipmozoStatus: 'VARCHAR(128) NULL',
    shipmozoPackage: 'JSON NULL',
    whatsappOptIn: 'BOOLEAN NOT NULL DEFAULT FALSE',
    whatsappLastMessageId: 'VARCHAR(128) NULL',
    whatsappLastSentAt: 'DATETIME NULL',
  });
  await ensureColumns('users', {
    usedCashback: 'DECIMAL(12, 2) NOT NULL DEFAULT 0',
    panNumber: "VARCHAR(10) NOT NULL DEFAULT ''",
    dateOfBirth: 'DATE NULL',
    referralCode: "VARCHAR(64) NOT NULL DEFAULT ''",
  });
  await ensureColumns('saved_invoices', {
    status: "VARCHAR(16) NOT NULL DEFAULT 'saved'",
  });
  await ensureColumns('products', {
    name: "VARCHAR(255) NOT NULL DEFAULT ''",
    sku: "VARCHAR(191) NOT NULL DEFAULT ''",
    category: "VARCHAR(255) NOT NULL DEFAULT ''",
    price: 'DECIMAL(12, 2) NOT NULL DEFAULT 0',
    old_price: 'DECIMAL(12, 2) NULL',
    purchaseRate: 'DECIMAL(12, 2) NULL',
    supplierMargin: 'DECIMAL(8, 2) NOT NULL DEFAULT 0',
    retailPercentage: 'DECIMAL(8, 2) NOT NULL DEFAULT 0',
    salePrice: 'DECIMAL(12, 2) NULL',
    retailPrice: 'DECIMAL(12, 2) NULL',
    minSaleQty: 'INT UNSIGNED NOT NULL DEFAULT 1',
    stockAlertQty: 'INT UNSIGNED NOT NULL DEFAULT 10',
    cashbackPercentage: 'DECIMAL(8, 2) NOT NULL DEFAULT 0',
    boxSize: 'DECIMAL(10, 2) NOT NULL DEFAULT 1',
    preOrderStatus: 'BOOLEAN NOT NULL DEFAULT FALSE',
    preOrderDays: 'INT UNSIGNED NOT NULL DEFAULT 0',
    badge: 'VARCHAR(100) NULL',
    section: 'VARCHAR(100) NULL',
    short_description: 'TEXT NULL',
    description: 'LONGTEXT NULL',
    specs: 'JSON NULL',
    image: 'TEXT NULL',
    stock: 'INT UNSIGNED NOT NULL DEFAULT 0',
    isActive: 'BOOLEAN NOT NULL DEFAULT TRUE',
    seoTitle: 'VARCHAR(255) NULL',
    seoDescription: 'TEXT NULL',
    seoKeywords: 'TEXT NULL',
    createdAt: 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP',
    updatedAt: 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
  });

  const [productColumns] = await pool.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products'`
  );
  const productColumnNames = new Set(productColumns.map((row) => row.COLUMN_NAME));
  if (!productColumnNames.has('id')) {
    await pool.query('ALTER TABLE products ADD COLUMN id VARCHAR(191) NULL');
    const sourceId = ['product_id', 'productId'].find((name) => productColumnNames.has(name));
    if (sourceId) {
      await pool.query(`UPDATE products SET id = CAST(\`${sourceId}\` AS CHAR) WHERE id IS NULL`);
    }
    await pool.query(`UPDATE products SET id = UUID() WHERE id IS NULL OR id = ''`);
    await pool.query('ALTER TABLE products MODIFY id VARCHAR(191) NOT NULL');
  }

  await pool.query(`UPDATE products SET id = UUID() WHERE id IS NULL OR id = ''`);
  const [duplicateProductIds] = await pool.query(
    `SELECT id FROM products GROUP BY id HAVING COUNT(*) > 1`
  );
  for (const duplicate of duplicateProductIds) {
    await pool.query(
      `UPDATE products SET id = UUID() WHERE id <=> ?`,
      [duplicate.id]
    );
  }
  const [productIndexes] = await pool.execute(
    `SELECT INDEX_NAME, NON_UNIQUE, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS columnsInIndex
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products'
     GROUP BY INDEX_NAME, NON_UNIQUE`
  );
  const idIsUnique = productIndexes.some((index) => (
    Number(index.NON_UNIQUE) === 0 && index.columnsInIndex === 'id'
  ));
  if (!idIsUnique) {
    await pool.query('ALTER TABLE products ADD UNIQUE INDEX products_id_unique (id)');
  }

  const legacyColumnMappings = [
    ['name', 'product_name'],
    ['sku', 'sku_code'],
    ['old_price', 'oldPrice'],
    ['short_description', 'shortDescription'],
    ['image', 'image_url'],
  ];
  for (const [target, source] of legacyColumnMappings) {
    if (productColumnNames.has(target) && productColumnNames.has(source)) {
      await pool.query(
        `UPDATE products SET \`${target}\` = \`${source}\`
         WHERE (\`${target}\` IS NULL OR \`${target}\` = '') AND \`${source}\` IS NOT NULL`
      );
    }
  }
};

const connectDB = async () => {
  const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME } = process.env;
  const DB_PORT = Number(process.env.DB_PORT || 3306);
  if (
    !DB_HOST ||
    !DB_USER ||
    !DB_PASSWORD ||
    !DB_NAME ||
    !Number.isInteger(DB_PORT) ||
    DB_PORT < 1 ||
    DB_PORT > 65535
  ) {
    throw new Error('MySQL configuration is incomplete. Set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME.');
  }

  pool = mysql.createPool({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    decimalNumbers: true,
  });

  try {
    await pool.query('SELECT 1');
    await initializeSchema();
    await migrateLegacyData();
    console.log(`MySQL Connected: ${DB_HOST}:${DB_PORT}/${DB_NAME}`);
  } catch (error) {
    await closeDB();
    throw error;
  }
};

export default connectDB;
