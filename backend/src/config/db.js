import { createDatabaseMonitor } from './databaseMonitor.js';
import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import { randomBytes } from 'crypto';

let pool;
let catalogWriteQueue = Promise.resolve();

export const withCatalogWriteLock = async (operation) => {
  const previousWrite = catalogWriteQueue;
  let releaseWrite;
  catalogWriteQueue = new Promise((resolve) => { releaseWrite = resolve; });
  await previousWrite;

  let lockConnection;
  let databaseLockAcquired = false;
  try {
    lockConnection = await getPool().getConnection();
    const [lockRows] = await lockConnection.query(
      'SELECT GET_LOCK(?, 60) AS acquired',
      ['itsaathi_catalog_write']
    );
    if (Number(lockRows[0]?.acquired) !== 1) {
      const error = new Error('Timed out waiting for another catalog update');
      error.code = 'CATALOG_WRITE_LOCK_TIMEOUT';
      throw error;
    }
    databaseLockAcquired = true;

    for (let attempt = 0; ; attempt += 1) {
      try {
        return await operation();
      } catch (error) {
        const isDeadlock = error.code === 'ER_LOCK_DEADLOCK' || error.errno === 1213;
        if (!isDeadlock || attempt >= 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 50 * (attempt + 1)));
      }
    }
  } finally {
    try {
      if (lockConnection) {
        try {
          if (databaseLockAcquired) {
            await lockConnection.query('SELECT RELEASE_LOCK(?)', ['itsaathi_catalog_write']);
          }
        } finally {
          lockConnection.release();
        }
      }
    } finally {
      releaseWrite();
    }
  }
};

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

export const query = async (sql, parameters = []) => {
  try {
    return await getPool().execute(sql, parameters);
  } catch (error) {
    database.report(error);
    throw error;
  }
};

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
    `CREATE TABLE IF NOT EXISTS admin_users (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(254) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      phone VARCHAR(64) NULL,
      role VARCHAR(32) NOT NULL DEFAULT 'staff',
      permissions JSON NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'Active',
      isBlocked BOOLEAN NOT NULL DEFAULT FALSE,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX admin_users_phone (phone)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS password_recoveries (
      id CHAR(36) PRIMARY KEY,
      userId VARCHAR(64) NOT NULL,
      method VARCHAR(16) NOT NULL,
      binding CHAR(64) NOT NULL,
      secretHash CHAR(64) NULL,
      state VARCHAR(16) NOT NULL,
      attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
      createdMs BIGINT NOT NULL,
      expiresMs BIGINT NOT NULL,
      verifiedMs BIGINT NULL,
      usedMs BIGINT NULL,
      INDEX recovery_user_time (userId, createdMs),
      INDEX recovery_expiry (expiresMs)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS customer_otp_activity (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(320) NOT NULL,
      lastFour CHAR(4) NOT NULL,
      purpose VARCHAR(16) NOT NULL,
      channel VARCHAR(24) NOT NULL,
      status VARCHAR(16) NOT NULL,
      resent BOOLEAN NOT NULL,
      createdMs BIGINT NOT NULL,
      INDEX otp_activity_time (createdMs)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS otp_challenges (
      id VARCHAR(36) PRIMARY KEY,
      mobile VARCHAR(16) NOT NULL,
      purpose VARCHAR(32) NOT NULL,
      payload JSON NOT NULL,
      expiresAtMs BIGINT NOT NULL,
      resendCount INT NOT NULL DEFAULT 0,
      lastResentAtMs BIGINT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX otp_challenges_expiry (expiresAtMs)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    // Independent of catalog sync: a NULL photo records an explicit admin removal.
    `CREATE TABLE IF NOT EXISTS product_photo_files (
      productId VARCHAR(191) PRIMARY KEY,
      revision CHAR(32) NOT NULL UNIQUE,
      mediaType VARCHAR(40) NULL,
      photo MEDIUMBLOB NULL,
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
      bulkPricing JSON NULL,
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
    `CREATE TABLE IF NOT EXISTS categories (
      id VARCHAR(191) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'Active',
      displayOrder INT NOT NULL DEFAULT 0,
      INDEX categories_name (name)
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
      processingFee DECIMAL(12, 2) NOT NULL DEFAULT 0,
      gstRate DECIMAL(5, 2) NULL,
      payableAmount DECIMAL(12, 2) NULL,
      walletUsed DECIMAL(12, 2) NOT NULL DEFAULT 0,
      cashbackReward DECIMAL(12, 2) NOT NULL DEFAULT 0,
      status VARCHAR(32) NOT NULL DEFAULT 'Pending',
      paymentMethod VARCHAR(32) NOT NULL DEFAULT 'COD',
      couponApplied VARCHAR(128) NULL,
      trackingNumber VARCHAR(128) NULL,
      privateNote TEXT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX orders_customer_email_created_at (customerEmail, createdAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS customer_messages (
      customerId VARCHAR(64) PRIMARY KEY,
      message VARCHAR(500) NOT NULL,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (customerId) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS order_bills (
      orderKey VARCHAR(64) PRIMARY KEY,
      ownerEmail VARCHAR(254) NOT NULL,
      billName VARCHAR(120) NOT NULL,
      mediaType VARCHAR(32) NOT NULL,
      fileData MEDIUMBLOB NOT NULL,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (orderKey) REFERENCES orders(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS payment_transactions (
      id VARCHAR(64) PRIMARY KEY,
      razorpayOrderId VARCHAR(64) NOT NULL UNIQUE,
      razorpayPaymentId VARCHAR(64) NULL UNIQUE,
      orderId VARCHAR(64) NULL,
      customerName VARCHAR(255) NOT NULL,
      customerEmail VARCHAR(254) NOT NULL,
      amount DECIMAL(12, 2) NOT NULL,
      currency VARCHAR(8) NOT NULL DEFAULT 'INR',
      status VARCHAR(32) NOT NULL DEFAULT 'created',
      errorCode VARCHAR(128) NULL,
      errorDescription TEXT NULL,
      checkoutData JSON NOT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX payment_transactions_status_created (status, createdAt),
      INDEX payment_transactions_customer_created (customerEmail, createdAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS payment_events (
      id VARCHAR(64) PRIMARY KEY,
      transactionId VARCHAR(64) NULL,
      providerEventId VARCHAR(128) NULL UNIQUE,
      eventType VARCHAR(64) NOT NULL,
      source VARCHAR(32) NOT NULL,
      details JSON NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX payment_events_transaction_created (transactionId, createdAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS payment_gateway_settings (
      id TINYINT PRIMARY KEY,
      enabled BOOLEAN NOT NULL DEFAULT FALSE,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS wallet_transactions (
      id VARCHAR(64) PRIMARY KEY,
      userId VARCHAR(64) NOT NULL,
      orderId VARCHAR(64) NULL,
      type VARCHAR(16) NOT NULL,
      amount DECIMAL(12, 2) NOT NULL,
      description VARCHAR(255) NOT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX wallet_user_created_at (userId, createdAt),
      UNIQUE KEY wallet_order_type (orderId, type)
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
    `CREATE TABLE IF NOT EXISTS stock_requirements (
      id VARCHAR(64) PRIMARY KEY,
      productId VARCHAR(191) NOT NULL,
      productName VARCHAR(255) NOT NULL,
      productSku VARCHAR(191) NOT NULL DEFAULT '',
      productSlug VARCHAR(255) NOT NULL DEFAULT '',
      customerName VARCHAR(255) NOT NULL,
      customerEmail VARCHAR(254) NOT NULL,
      customerPhone VARCHAR(32) NOT NULL,
      quantity INT UNSIGNED NOT NULL DEFAULT 1,
      notes TEXT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'New',
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX stock_requirements_status_created (status, createdAt),
      INDEX stock_requirements_product (productId)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS admin_state (
      id TINYINT PRIMARY KEY,
      state JSON NOT NULL,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    `CREATE TABLE IF NOT EXISTS order_pdf_numbers (
      serial INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      sourceId VARCHAR(160) NOT NULL UNIQUE,
      orderDate DATE NOT NULL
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
    `CREATE TABLE IF NOT EXISTS apk_downloads (
      browserId CHAR(36) CHARACTER SET ascii NOT NULL,
      downloadDay DATE NOT NULL,
      downloads INT UNSIGNED NOT NULL DEFAULT 1,
      PRIMARY KEY (browserId, downloadDay)
    ) ENGINE=InnoDB`,
    `CREATE TABLE IF NOT EXISTS app_migrations (
      name VARCHAR(100) PRIMARY KEY,
      completedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  ];

  for (const statement of statements) {
    await pool.query(statement);
  }

  await pool.query('INSERT IGNORE INTO payment_gateway_settings (id, enabled) VALUES (1, FALSE)');

  // Keep upgrades additive so existing customer, order, and catalog data is preserved.
  await ensureColumns('orders', {
    companyName: 'VARCHAR(255) NULL',
    billingAddress: 'TEXT NULL',
    processingFee: 'DECIMAL(12, 2) NOT NULL DEFAULT 0',
    gstRate: 'DECIMAL(5, 2) NULL',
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
    shipmozoEvent: 'JSON NULL',
    whatsappOptIn: 'BOOLEAN NOT NULL DEFAULT FALSE',
    whatsappLastMessageId: 'VARCHAR(128) NULL',
    whatsappLastSentAt: 'DATETIME NULL',
    payableAmount: 'DECIMAL(12, 2) NULL',
    walletUsed: 'DECIMAL(12, 2) NOT NULL DEFAULT 0',
    cashbackReward: 'DECIMAL(12, 2) NOT NULL DEFAULT 0',
    paymentStatus: "VARCHAR(32) NOT NULL DEFAULT 'Unpaid'",
    razorpayOrderId: 'VARCHAR(64) NULL',
    razorpayPaymentId: 'VARCHAR(64) NULL',
    paymentAttemptId: 'VARCHAR(64) NULL',
  });
  await pool.query(
    'CREATE UNIQUE INDEX orders_payment_attempt_id ON orders (paymentAttemptId)'
  ).catch((error) => {
    if (error.code !== 'ER_DUP_KEYNAME') throw error;
  });
  await pool.query('UPDATE orders SET payableAmount = totalAmount WHERE payableAmount IS NULL');
  await ensureColumns('users', {
    sessionVersion: 'INT UNSIGNED NOT NULL DEFAULT 0',
    usedCashback: 'DECIMAL(12, 2) NOT NULL DEFAULT 0',
    panNumber: "VARCHAR(10) NOT NULL DEFAULT ''",
    dateOfBirth: 'DATE NULL',
    referralCode: "VARCHAR(64) NOT NULL DEFAULT ''",
  });
  await ensureColumns('admin_users', {
    permissions: 'JSON NULL',
  });
  await ensureColumns('stock_requirements', {
    id: 'VARCHAR(64) NULL',
    productId: "VARCHAR(191) NOT NULL DEFAULT ''",
    productName: "VARCHAR(255) NOT NULL DEFAULT ''",
    productSku: "VARCHAR(191) NOT NULL DEFAULT ''",
    productSlug: "VARCHAR(255) NOT NULL DEFAULT ''",
    customerName: "VARCHAR(255) NOT NULL DEFAULT ''",
    customerEmail: "VARCHAR(254) NOT NULL DEFAULT ''",
    customerPhone: "VARCHAR(32) NOT NULL DEFAULT ''",
    quantity: 'INT UNSIGNED NOT NULL DEFAULT 1',
    notes: 'TEXT NULL',
    status: "VARCHAR(32) NOT NULL DEFAULT 'New'",
    createdAt: 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP',
    updatedAt: 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
  });
  const [stockRequirementIdColumns] = await pool.execute(
    `SELECT COLUMN_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'stock_requirements' AND COLUMN_NAME = 'id'`
  );
  const stockRequirementId = stockRequirementIdColumns[0];
  if (!stockRequirementId) {
    throw new Error('The stock_requirements table is missing its id column after schema repair.');
  }
  if (stockRequirementId.IS_NULLABLE === 'YES' || stockRequirementId.COLUMN_TYPE.toLowerCase() !== 'varchar(64)') {
    await pool.query(
      "UPDATE stock_requirements SET id = UUID() WHERE id IS NULL OR id = ''"
    );
    await pool.query('ALTER TABLE stock_requirements MODIFY COLUMN id VARCHAR(64) NOT NULL');
  }
  await ensureColumns('saved_invoices', {
    status: "VARCHAR(16) NOT NULL DEFAULT 'saved'",
  });
  await ensureColumns('customer_otp_activity', {
    failureReason: 'VARCHAR(255) NULL',
    expiresAtMs: 'BIGINT NULL',
    verifiedMs: 'BIGINT NULL',
    providerMessageId: 'VARCHAR(255) NULL',
  });
  await ensureColumns('otp_challenges', {
    activityId: 'BIGINT UNSIGNED NULL UNIQUE',
    email: 'VARCHAR(254) NULL',
    otpHash: 'VARCHAR(255) NULL',
    resendCount: 'INT NOT NULL DEFAULT 0',
    lastResentAtMs: 'BIGINT NULL',
  });
  await ensureColumns('products', {
    savedPromoBadge: 'VARCHAR(100) NULL',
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
    bulkPricing: 'JSON NULL',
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

  await pool.query(`CREATE TABLE IF NOT EXISTS product_categories (
    productId VARCHAR(191) NOT NULL,
    categoryId VARCHAR(191) NOT NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (productId, categoryId),
    INDEX product_categories_category (categoryId),
    CONSTRAINT fk_product_categories_product FOREIGN KEY (productId) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_product_categories_category FOREIGN KEY (categoryId) REFERENCES categories(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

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

const migrateProductCategories = async () => {
  const [stateRows] = await pool.execute('SELECT state FROM admin_state WHERE id = 1 LIMIT 1');
  let stateCategories = [];
  if (stateRows.length) {
    const state = typeof stateRows[0].state === 'string' ? JSON.parse(stateRows[0].state) : stateRows[0].state;
    stateCategories = Array.isArray(state?.categories) ? state.categories : [];
  }
  for (const category of stateCategories) {
    const id = String(category?.id || '').trim();
    const name = String(category?.name || '').trim();
    if (!id || !name) continue;
    await pool.execute(
      `INSERT INTO categories (id, name, status, displayOrder) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), status = VALUES(status), displayOrder = VALUES(displayOrder)`,
      [id, name, category.status || 'Active', Number(category.displayOrder) || 0]
    );
  }

  const [products] = await pool.execute("SELECT id, category FROM products WHERE TRIM(category) <> ''");
  for (const product of products) {
    const name = String(product.category).trim();
    const [matches] = await pool.execute('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) LIMIT 1', [name]);
    let categoryId = matches[0]?.id;
    if (!categoryId) {
      categoryId = `LEGACY-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 180) || 'category'}`;
      await pool.execute('INSERT IGNORE INTO categories (id, name, status) VALUES (?, ?, \'Active\')', [categoryId, name]);
    }
    await pool.execute('INSERT IGNORE INTO product_categories (productId, categoryId) VALUES (?, ?)', [product.id, categoryId]);
  }
};

const migrateAdminUsers = async () => {
  await pool.query(
    `INSERT INTO admin_users (id, name, email, password, phone, role, status, isBlocked, createdAt, updatedAt)
     SELECT id, name, email, password, phone, LOWER(role), status, isBlocked, createdAt, updatedAt
     FROM users WHERE LOWER(role) IN ('admin', 'manager', 'staff')
     ON DUPLICATE KEY UPDATE name = VALUES(name), password = VALUES(password), phone = VALUES(phone),
       role = VALUES(role), status = VALUES(status), isBlocked = VALUES(isBlocked)`
  );
  await pool.query(
    `DELETE users FROM users INNER JOIN admin_users ON admin_users.email = users.email
     WHERE LOWER(users.role) IN ('admin', 'manager', 'staff')`
  );
};

export const syncCategoryCatalog = async (categories, connection) => {
  if (!Array.isArray(categories)) throw new Error('Categories must be an array');
  const incomingIds = [];
  for (const category of categories) {
    const id = String(category?.id || '').trim();
    const name = String(category?.name || '').trim();
    if (!id || !name) continue;
    incomingIds.push(id);
    const [existing] = await connection.execute('SELECT name FROM categories WHERE id = ? LIMIT 1', [id]);
    const oldName = String(existing[0]?.name || '').trim();
    if (oldName && oldName.toLowerCase() !== name.toLowerCase()) {
      await connection.execute('UPDATE products SET category = ? WHERE category = ?', [name, oldName]);
    }
    await connection.execute(
      `INSERT INTO categories (id, name, status, displayOrder) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), status = VALUES(status), displayOrder = VALUES(displayOrder)`,
      [id, name, category.status || 'Active', Number(category.displayOrder) || 0]
    );
  }
  const canonicalByName = new Map();
  for (const category of categories) {
    const id = String(category?.id || '').trim();
    const name = String(category?.name || '').trim();
    const key = name.toLowerCase();
    if (id && key && !canonicalByName.has(key)) canonicalByName.set(key, id);
  }
  const [storedCategories] = await connection.execute('SELECT id, name FROM categories');
  for (const stored of storedCategories) {
    const canonicalId = canonicalByName.get(String(stored.name || '').trim().toLowerCase());
    if (!canonicalId || canonicalId === stored.id) continue;
    await connection.execute(
      `INSERT IGNORE INTO product_categories (productId, categoryId)
       SELECT productId, ? FROM product_categories WHERE categoryId = ?`,
      [canonicalId, stored.id]
    );
    await connection.execute('DELETE FROM product_categories WHERE categoryId = ?', [stored.id]);
  }
  if (incomingIds.length) {
    await connection.execute(
      `UPDATE categories c SET status = 'Inactive'
       WHERE c.id NOT IN (${incomingIds.map(() => '?').join(',')})
         AND NOT EXISTS (SELECT 1 FROM product_categories pc WHERE pc.categoryId = c.id)`,
      incomingIds
    );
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
    ...(process.env.DB_SERVER_PUBLIC_KEY_PATH
      ? { serverPublicKey: fs.readFileSync(process.env.DB_SERVER_PUBLIC_KEY_PATH, 'utf8') }
      : {}),
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 4,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    queueLimit: 0,
    charset: 'utf8mb4',
    decimalNumbers: true,
  });

  try {
    await pool.query('SELECT 1');
    await initializeSchema();
    await migrateLegacyData();
    await pool.query(
      `INSERT INTO wallet_transactions (id, userId, orderId, type, amount, description, createdAt)
       SELECT UUID(), u.id, NULL, 'credit', u.cashbackBalance, 'Opening wallet balance', COALESCE(u.updatedAt, CURRENT_TIMESTAMP)
       FROM users u
       WHERE u.cashbackBalance > 0
         AND NOT EXISTS (
           SELECT 1 FROM wallet_transactions wt WHERE wt.userId = u.id
         )`
    );
    await migrateAdminUsers();
    await migrateProductCategories();
    console.log(`MySQL Connected: ${DB_HOST}:${DB_PORT}/${DB_NAME}`);
  } catch (error) {
    await closeDB();
    throw error;
  }
};

// Only initialize the schema when there is no initialized pool. A dropped
// connection in a running pool needs a probe, never a replay of the write.
export const database = createDatabaseMonitor(async () => {
  if (pool) await pool.query('SELECT 1');
  else await connectDB();
});

export default connectDB;
