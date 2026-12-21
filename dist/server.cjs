var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// backend/src/services/emailService.js
var emailService_exports = {};
__export(emailService_exports, {
  sendEmail: () => sendEmail
});
var import_nodemailer, getTransporter, sendEmail;
var init_emailService = __esm({
  "backend/src/services/emailService.js"() {
    import_nodemailer = __toESM(require("nodemailer"), 1);
    getTransporter = () => {
      if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        return import_nodemailer.default.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || "587", 10),
          secure: parseInt(process.env.SMTP_PORT, 10) === 465,
          // true for 465, false for others
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });
      }
      console.log("\u26A0\uFE0F SMTP Credentials are not configured. Emails will be logged to console.");
      return null;
    };
    sendEmail = async ({ to, subject, text, html }) => {
      if (process.env.EMAIL_ENABLED !== "true") {
        console.log("Email system is inactive. No email was sent.");
        return { disabled: true, message: "Email system is currently inactive." };
      }
      const transporter = getTransporter();
      const mailOptions = {
        from: process.env.MAIL_FROM || '"IT SAATHI" <Support@itsaathi.com>',
        to,
        subject,
        text,
        html
      };
      if (!transporter) {
        console.log("\n=========================================");
        console.log(`\u2709\uFE0F EMAIL LOGGED (No SMTP Configured):`);
        console.log(`To: ${to}`);
        console.log(`Subject: ${subject}`);
        console.log(`Body (Text): ${text}`);
        console.log("=========================================\n");
        return { messageId: "console-log-id" };
      }
      try {
        const info = await transporter.sendMail(mailOptions);
        console.log(`Email sent successfully: ${info.messageId}`);
        return info;
      } catch (error) {
        console.error(`Error sending email: ${error.message}`);
        return { error: error.message };
      }
    };
  }
});

// server-env.js
process.env.NODE_ENV = "production";

// backend/src/server.js
var import_dotenv = __toESM(require("dotenv"), 1);
var import_http = __toESM(require("http"), 1);
var import_net = __toESM(require("net"), 1);
var import_path5 = __toESM(require("path"), 1);
var import_fs5 = __toESM(require("fs"), 1);

// backend/src/config/db.js
var import_fs = __toESM(require("fs"), 1);
var import_path = __toESM(require("path"), 1);
var import_promise = __toESM(require("mysql2/promise"), 1);
var import_crypto = require("crypto");
var pool;
var catalogWriteQueue = Promise.resolve();
var withCatalogWriteLock = async (operation) => {
  const previousWrite = catalogWriteQueue;
  let releaseWrite;
  catalogWriteQueue = new Promise((resolve) => {
    releaseWrite = resolve;
  });
  await previousWrite;
  let lockConnection;
  let databaseLockAcquired = false;
  try {
    lockConnection = await getPool().getConnection();
    const [lockRows] = await lockConnection.query(
      "SELECT GET_LOCK(?, 60) AS acquired",
      ["itsaathi_catalog_write"]
    );
    if (Number(lockRows[0]?.acquired) !== 1) {
      const error = new Error("Timed out waiting for another catalog update");
      error.code = "CATALOG_WRITE_LOCK_TIMEOUT";
      throw error;
    }
    databaseLockAcquired = true;
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await operation();
      } catch (error) {
        const isDeadlock = error.code === "ER_LOCK_DEADLOCK" || error.errno === 1213;
        if (!isDeadlock || attempt >= 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 50 * (attempt + 1)));
      }
    }
  } finally {
    try {
      if (lockConnection) {
        try {
          if (databaseLockAcquired) {
            await lockConnection.query("SELECT RELEASE_LOCK(?)", ["itsaathi_catalog_write"]);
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
var findDatabaseRoot = () => {
  let directory = process.cwd();
  while (directory !== import_path.default.dirname(directory)) {
    if (import_fs.default.existsSync(import_path.default.join(directory, "backend", "src", "server.js"))) return directory;
    directory = import_path.default.dirname(directory);
  }
  return process.cwd();
};
var databaseRoot = findDatabaseRoot();
var timestamp = (value) => {
  const date = value ? new Date(value) : /* @__PURE__ */ new Date();
  return Number.isNaN(date.getTime()) ? /* @__PURE__ */ new Date() : date.toISOString().slice(0, 19).replace("T", " ");
};
var jsonValue = (value, fallback) => JSON.stringify(value === void 0 ? fallback : value);
var ensureColumns = async (tableName, columns) => {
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
var legacyRows = (filePath, key) => {
  if (!import_fs.default.existsSync(filePath)) return [];
  const data = JSON.parse(import_fs.default.readFileSync(filePath, "utf8"));
  return Array.isArray(data[key]) ? data[key] : [];
};
var migrateLegacyData = async () => {
  const connection = await pool.getConnection();
  try {
    const [existing] = await connection.execute(
      "SELECT name FROM app_migrations WHERE name = ?",
      ["legacy_json_to_mysql_v1"]
    );
    if (existing.length) return;
    await connection.beginTransaction();
    const localDbPaths = [
      import_path.default.join(databaseRoot, "uploads", "local_db.json"),
      import_path.default.join(databaseRoot, "backend", "uploads", "local_db.json")
    ];
    for (const filePath of localDbPaths) {
      for (const user of legacyRows(filePath, "users")) {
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
            user._id || (0, import_crypto.randomBytes)(12).toString("hex"),
            user.name || "Customer",
            String(user.email).toLowerCase(),
            user.password,
            user.phone || null,
            user.role || "customer",
            user.companyName || "",
            user.gstin || "",
            user.status || "Active",
            Number(user.cashbackBalance) || 0,
            Number(user.usedCashback) || 0,
            Number(user.orderCount) || 0,
            Number(user.totalSpent) || 0,
            Number(user.referralCount) || 0,
            timestamp(user.lastActive),
            Boolean(user.isBlocked) || [
              "suspended",
              "blocked",
              "pendingapproval",
              "pending approval",
              "inactive",
              "disabled"
            ].includes(String(user.status || "").toLowerCase()),
            Boolean(user.forcePasswordChange),
            jsonValue(user.addresses, []),
            user.resetPasswordToken || null,
            user.resetPasswordExpire ? timestamp(user.resetPasswordExpire) : null,
            timestamp(user.createdAt),
            timestamp(user.updatedAt)
          ]
        );
      }
      for (const image of legacyRows(filePath, "productimages")) {
        if (!image.productSlug || !image.imageUrl) continue;
        await connection.execute(
          `INSERT IGNORE INTO product_images (id, productSlug, imageUrl, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?)`,
          [
            image._id || (0, import_crypto.randomBytes)(12).toString("hex"),
            image.productSlug,
            image.imageUrl,
            timestamp(image.createdAt),
            timestamp(image.updatedAt)
          ]
        );
      }
      for (const order of legacyRows(filePath, "orders")) {
        if (!order.orderId) continue;
        await connection.execute(
          `INSERT IGNORE INTO orders
            (id, orderId, customerName, customerEmail, customerPhone, shippingAddress, shippingPincode,
             items, totalAmount, status, paymentMethod, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            order._id || (0, import_crypto.randomBytes)(12).toString("hex"),
            order.orderId,
            order.customerName || "",
            order.customerEmail || "",
            order.customerPhone || "",
            order.shippingAddress || "",
            order.shippingPincode || "",
            jsonValue(order.items, []),
            Number(order.totalAmount) || 0,
            order.status || "Pending",
            order.paymentMethod || "COD",
            timestamp(order.createdAt),
            timestamp(order.updatedAt)
          ]
        );
      }
      for (const enquiry of legacyRows(filePath, "enquiries")) {
        if (!enquiry.enquiryId) continue;
        await connection.execute(
          `INSERT IGNORE INTO enquiries
            (id, enquiryId, name, email, phone, city, subject, inquiryType, message,
             needCallback, bulkPricing, status, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            enquiry._id || (0, import_crypto.randomBytes)(12).toString("hex"),
            enquiry.enquiryId,
            enquiry.name || "",
            enquiry.email || "",
            enquiry.phone || "",
            enquiry.city || "",
            enquiry.subject || "General Inquiry",
            enquiry.inquiryType || "Product Inquiry",
            enquiry.message || "",
            Boolean(enquiry.needCallback),
            Boolean(enquiry.bulkPricing),
            enquiry.status || "New",
            timestamp(enquiry.createdAt),
            timestamp(enquiry.updatedAt)
          ]
        );
      }
    }
    const legacyStatePaths = [
      import_path.default.join(databaseRoot, "backend", "uploads", "admin_state.json"),
      import_path.default.join(databaseRoot, "uploads", "admin_state.json")
    ];
    for (const filePath of legacyStatePaths) {
      if (!import_fs.default.existsSync(filePath)) continue;
      const state = JSON.parse(import_fs.default.readFileSync(filePath, "utf8"));
      await connection.execute(
        "INSERT IGNORE INTO admin_state (id, state) VALUES (1, ?)",
        [JSON.stringify(state)]
      );
      break;
    }
    await connection.execute(
      "INSERT IGNORE INTO app_migrations (name) VALUES (?)",
      ["legacy_json_to_mysql_v1"]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
var getPool = () => {
  if (!pool) throw new Error("MySQL connection has not been initialized");
  return pool;
};
var query = (sql, parameters = []) => getPool().execute(sql, parameters);
var closeDB = async () => {
  if (!pool) return;
  const activePool = pool;
  pool = void 0;
  await activePool.end();
};
var initializeSchema = async () => {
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
      status VARCHAR(32) NOT NULL DEFAULT 'Active',
      isBlocked BOOLEAN NOT NULL DEFAULT FALSE,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX admin_users_phone (phone)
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  ];
  for (const statement of statements) {
    await pool.query(statement);
  }
  await pool.query("INSERT IGNORE INTO payment_gateway_settings (id, enabled) VALUES (1, FALSE)");
  await ensureColumns("orders", {
    gstRate: "DECIMAL(5, 2) NULL",
    alternatePhone: "VARCHAR(32) NULL",
    nearestLandmark: "VARCHAR(255) NULL",
    shippingArea: "VARCHAR(255) NULL",
    shippingState: "VARCHAR(100) NULL",
    shippingPincode: "VARCHAR(6) NOT NULL DEFAULT ''",
    couponApplied: "VARCHAR(128) NULL",
    trackingNumber: "VARCHAR(128) NULL",
    privateNote: "TEXT NULL",
    shipmozoOrderId: "VARCHAR(128) NULL",
    shipmozoReferenceId: "VARCHAR(128) NULL",
    shipmozoCourier: "VARCHAR(128) NULL",
    shipmozoStatus: "VARCHAR(128) NULL",
    shipmozoPackage: "JSON NULL",
    whatsappOptIn: "BOOLEAN NOT NULL DEFAULT FALSE",
    whatsappLastMessageId: "VARCHAR(128) NULL",
    whatsappLastSentAt: "DATETIME NULL",
    payableAmount: "DECIMAL(12, 2) NULL",
    walletUsed: "DECIMAL(12, 2) NOT NULL DEFAULT 0",
    cashbackReward: "DECIMAL(12, 2) NOT NULL DEFAULT 0",
    paymentStatus: "VARCHAR(32) NOT NULL DEFAULT 'Unpaid'",
    razorpayOrderId: "VARCHAR(64) NULL",
    razorpayPaymentId: "VARCHAR(64) NULL",
    paymentAttemptId: "VARCHAR(64) NULL"
  });
  await pool.query(
    "CREATE UNIQUE INDEX orders_payment_attempt_id ON orders (paymentAttemptId)"
  ).catch((error) => {
    if (error.code !== "ER_DUP_KEYNAME") throw error;
  });
  await pool.query("UPDATE orders SET payableAmount = totalAmount WHERE payableAmount IS NULL");
  await ensureColumns("users", {
    usedCashback: "DECIMAL(12, 2) NOT NULL DEFAULT 0",
    panNumber: "VARCHAR(10) NOT NULL DEFAULT ''",
    dateOfBirth: "DATE NULL",
    referralCode: "VARCHAR(64) NOT NULL DEFAULT ''"
  });
  await ensureColumns("stock_requirements", {
    id: "VARCHAR(64) NULL",
    productId: "VARCHAR(191) NOT NULL DEFAULT ''",
    productName: "VARCHAR(255) NOT NULL DEFAULT ''",
    productSku: "VARCHAR(191) NOT NULL DEFAULT ''",
    productSlug: "VARCHAR(255) NOT NULL DEFAULT ''",
    customerName: "VARCHAR(255) NOT NULL DEFAULT ''",
    customerEmail: "VARCHAR(254) NOT NULL DEFAULT ''",
    customerPhone: "VARCHAR(32) NOT NULL DEFAULT ''",
    quantity: "INT UNSIGNED NOT NULL DEFAULT 1",
    notes: "TEXT NULL",
    status: "VARCHAR(32) NOT NULL DEFAULT 'New'",
    createdAt: "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP",
    updatedAt: "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"
  });
  const [stockRequirementIdColumns] = await pool.execute(
    `SELECT COLUMN_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'stock_requirements' AND COLUMN_NAME = 'id'`
  );
  const stockRequirementId = stockRequirementIdColumns[0];
  if (!stockRequirementId) {
    throw new Error("The stock_requirements table is missing its id column after schema repair.");
  }
  if (stockRequirementId.IS_NULLABLE === "YES" || stockRequirementId.COLUMN_TYPE.toLowerCase() !== "varchar(64)") {
    await pool.query(
      "UPDATE stock_requirements SET id = UUID() WHERE id IS NULL OR id = ''"
    );
    await pool.query("ALTER TABLE stock_requirements MODIFY COLUMN id VARCHAR(64) NOT NULL");
  }
  await ensureColumns("saved_invoices", {
    status: "VARCHAR(16) NOT NULL DEFAULT 'saved'"
  });
  await ensureColumns("otp_challenges", {
    email: "VARCHAR(254) NULL",
    otpHash: "VARCHAR(255) NULL",
    resendCount: "INT NOT NULL DEFAULT 0",
    lastResentAtMs: "BIGINT NULL"
  });
  await ensureColumns("products", {
    name: "VARCHAR(255) NOT NULL DEFAULT ''",
    sku: "VARCHAR(191) NOT NULL DEFAULT ''",
    category: "VARCHAR(255) NOT NULL DEFAULT ''",
    price: "DECIMAL(12, 2) NOT NULL DEFAULT 0",
    old_price: "DECIMAL(12, 2) NULL",
    purchaseRate: "DECIMAL(12, 2) NULL",
    supplierMargin: "DECIMAL(8, 2) NOT NULL DEFAULT 0",
    retailPercentage: "DECIMAL(8, 2) NOT NULL DEFAULT 0",
    salePrice: "DECIMAL(12, 2) NULL",
    retailPrice: "DECIMAL(12, 2) NULL",
    minSaleQty: "INT UNSIGNED NOT NULL DEFAULT 1",
    stockAlertQty: "INT UNSIGNED NOT NULL DEFAULT 10",
    cashbackPercentage: "DECIMAL(8, 2) NOT NULL DEFAULT 0",
    boxSize: "DECIMAL(10, 2) NOT NULL DEFAULT 1",
    preOrderStatus: "BOOLEAN NOT NULL DEFAULT FALSE",
    preOrderDays: "INT UNSIGNED NOT NULL DEFAULT 0",
    badge: "VARCHAR(100) NULL",
    section: "VARCHAR(100) NULL",
    short_description: "TEXT NULL",
    description: "LONGTEXT NULL",
    specs: "JSON NULL",
    image: "TEXT NULL",
    stock: "INT UNSIGNED NOT NULL DEFAULT 0",
    isActive: "BOOLEAN NOT NULL DEFAULT TRUE",
    seoTitle: "VARCHAR(255) NULL",
    seoDescription: "TEXT NULL",
    seoKeywords: "TEXT NULL",
    createdAt: "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP",
    updatedAt: "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"
  });
  const [productColumns] = await pool.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products'`
  );
  const productColumnNames = new Set(productColumns.map((row) => row.COLUMN_NAME));
  if (!productColumnNames.has("id")) {
    await pool.query("ALTER TABLE products ADD COLUMN id VARCHAR(191) NULL");
    const sourceId = ["product_id", "productId"].find((name) => productColumnNames.has(name));
    if (sourceId) {
      await pool.query(`UPDATE products SET id = CAST(\`${sourceId}\` AS CHAR) WHERE id IS NULL`);
    }
    await pool.query(`UPDATE products SET id = UUID() WHERE id IS NULL OR id = ''`);
    await pool.query("ALTER TABLE products MODIFY id VARCHAR(191) NOT NULL");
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
  const idIsUnique = productIndexes.some((index) => Number(index.NON_UNIQUE) === 0 && index.columnsInIndex === "id");
  if (!idIsUnique) {
    await pool.query("ALTER TABLE products ADD UNIQUE INDEX products_id_unique (id)");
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
    ["name", "product_name"],
    ["sku", "sku_code"],
    ["old_price", "oldPrice"],
    ["short_description", "shortDescription"],
    ["image", "image_url"]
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
var migrateProductCategories = async () => {
  const [stateRows] = await pool.execute("SELECT state FROM admin_state WHERE id = 1 LIMIT 1");
  let stateCategories = [];
  if (stateRows.length) {
    const state = typeof stateRows[0].state === "string" ? JSON.parse(stateRows[0].state) : stateRows[0].state;
    stateCategories = Array.isArray(state?.categories) ? state.categories : [];
  }
  for (const category of stateCategories) {
    const id = String(category?.id || "").trim();
    const name = String(category?.name || "").trim();
    if (!id || !name) continue;
    await pool.execute(
      `INSERT INTO categories (id, name, status, displayOrder) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), status = VALUES(status), displayOrder = VALUES(displayOrder)`,
      [id, name, category.status || "Active", Number(category.displayOrder) || 0]
    );
  }
  const [products] = await pool.execute("SELECT id, category FROM products WHERE TRIM(category) <> ''");
  for (const product of products) {
    const name = String(product.category).trim();
    const [matches] = await pool.execute("SELECT id FROM categories WHERE LOWER(name) = LOWER(?) LIMIT 1", [name]);
    let categoryId = matches[0]?.id;
    if (!categoryId) {
      categoryId = `LEGACY-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 180) || "category"}`;
      await pool.execute("INSERT IGNORE INTO categories (id, name, status) VALUES (?, ?, 'Active')", [categoryId, name]);
    }
    await pool.execute("INSERT IGNORE INTO product_categories (productId, categoryId) VALUES (?, ?)", [product.id, categoryId]);
  }
};
var migrateAdminUsers = async () => {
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
var syncCategoryCatalog = async (categories) => {
  if (!Array.isArray(categories)) throw new Error("Categories must be an array");
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const incomingIds = [];
    for (const category of categories) {
      const id = String(category?.id || "").trim();
      const name = String(category?.name || "").trim();
      if (!id || !name) continue;
      incomingIds.push(id);
      const [existing] = await connection.execute("SELECT name FROM categories WHERE id = ? LIMIT 1", [id]);
      const oldName = String(existing[0]?.name || "").trim();
      if (oldName && oldName.toLowerCase() !== name.toLowerCase()) {
        await connection.execute("UPDATE products SET category = ? WHERE category = ?", [name, oldName]);
      }
      await connection.execute(
        `INSERT INTO categories (id, name, status, displayOrder) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), status = VALUES(status), displayOrder = VALUES(displayOrder)`,
        [id, name, category.status || "Active", Number(category.displayOrder) || 0]
      );
    }
    const canonicalByName = /* @__PURE__ */ new Map();
    for (const category of categories) {
      const id = String(category?.id || "").trim();
      const name = String(category?.name || "").trim();
      const key = name.toLowerCase();
      if (id && key && !canonicalByName.has(key)) canonicalByName.set(key, id);
    }
    const [storedCategories] = await connection.execute("SELECT id, name FROM categories");
    for (const stored of storedCategories) {
      const canonicalId = canonicalByName.get(String(stored.name || "").trim().toLowerCase());
      if (!canonicalId || canonicalId === stored.id) continue;
      await connection.execute(
        `INSERT IGNORE INTO product_categories (productId, categoryId)
         SELECT productId, ? FROM product_categories WHERE categoryId = ?`,
        [canonicalId, stored.id]
      );
      await connection.execute("DELETE FROM product_categories WHERE categoryId = ?", [stored.id]);
    }
    if (incomingIds.length) {
      await connection.execute(
        `UPDATE categories c SET status = 'Inactive'
         WHERE c.id NOT IN (${incomingIds.map(() => "?").join(",")})
           AND NOT EXISTS (SELECT 1 FROM product_categories pc WHERE pc.categoryId = c.id)`,
        incomingIds
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
var connectDB = async () => {
  const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME } = process.env;
  const DB_PORT = Number(process.env.DB_PORT || 3306);
  if (!DB_HOST || !DB_USER || !DB_PASSWORD || !DB_NAME || !Number.isInteger(DB_PORT) || DB_PORT < 1 || DB_PORT > 65535) {
    throw new Error("MySQL configuration is incomplete. Set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME.");
  }
  pool = import_promise.default.createPool({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4",
    decimalNumbers: true
  });
  try {
    await pool.query("SELECT 1");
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
var db_default = connectDB;

// backend/src/app.js
var import_express15 = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_helmet = __toESM(require("helmet"), 1);
var import_morgan = __toESM(require("morgan"), 1);
var import_cookie_parser = __toESM(require("cookie-parser"), 1);
var import_path4 = __toESM(require("path"), 1);
var import_fs4 = __toESM(require("fs"), 1);
var import_url = require("url");

// backend/src/routes/authRoutes.js
var import_express = __toESM(require("express"), 1);

// backend/src/controllers/authController.js
var import_crypto3 = __toESM(require("crypto"), 1);

// backend/src/models/User.js
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var import_crypto2 = require("crypto");
var userFields = [
  "name",
  "email",
  "phone",
  "role",
  "companyName",
  "panNumber",
  "gstin",
  "dateOfBirth",
  "referralCode",
  "status",
  "cashbackBalance",
  "usedCashback",
  "orderCount",
  "totalSpent",
  "referralCount",
  "lastActive",
  "isBlocked",
  "forcePasswordChange",
  "addresses",
  "resetPasswordToken",
  "resetPasswordExpire",
  "createdAt",
  "updatedAt"
];
var parseAddresses = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};
var toBoolean = (value) => value === true || value === 1 || value === "1";
var UserRecord = class {
  constructor(row, includePassword = false) {
    this._id = row.id;
    Object.defineProperty(this, "id", { get: () => this._id });
    for (const field of userFields) {
      this[field] = field === "addresses" ? parseAddresses(row[field]) : row[field];
    }
    this.isBlocked = toBoolean(this.isBlocked);
    this.forcePasswordChange = toBoolean(this.forcePasswordChange);
    if (includePassword) this.password = row.password;
    Object.defineProperty(this, "_originalPassword", {
      value: this.password,
      writable: true
    });
  }
  toObject() {
    return Object.fromEntries(
      Object.entries(this).filter(([key]) => key !== "_originalPassword" && key !== "password" && key !== "resetPasswordToken" && key !== "resetPasswordExpire")
    );
  }
  async matchPassword(enteredPassword) {
    if (!this.password) return false;
    return import_bcryptjs.default.compare(enteredPassword, this.password);
  }
  async save() {
    const passwordChanged = this.password !== this._originalPassword;
    if (passwordChanged) {
      this.password = await import_bcryptjs.default.hash(this.password, await import_bcryptjs.default.genSalt(10));
      this._originalPassword = this.password;
    }
    this.email = String(this.email).trim().toLowerCase();
    this.updatedAt = /* @__PURE__ */ new Date();
    const values = [
      this.name,
      this.email,
      this.phone || null,
      this.role || "customer",
      this.companyName || "",
      this.panNumber || "",
      this.gstin || "",
      this.dateOfBirth || null,
      this.referralCode || "",
      this.status || "Active",
      Number(this.cashbackBalance) || 0,
      Number(this.usedCashback) || 0,
      Number(this.orderCount) || 0,
      Number(this.totalSpent) || 0,
      Number(this.referralCount) || 0,
      this.lastActive || null,
      this.isBlocked ? 1 : 0,
      this.forcePasswordChange ? 1 : 0,
      JSON.stringify(this.addresses || []),
      this.resetPasswordToken || null,
      this.resetPasswordExpire || null,
      this._id
    ];
    const passwordUpdate = passwordChanged ? ", password = ?" : "";
    if (passwordChanged) values.splice(values.length - 1, 0, this.password);
    await query(
      `UPDATE users SET
        name = ?, email = ?, phone = ?, role = ?, companyName = ?, panNumber = ?, gstin = ?, dateOfBirth = ?, referralCode = ?,
        status = ?, cashbackBalance = ?, usedCashback = ?, orderCount = ?, totalSpent = ?,
        referralCount = ?, lastActive = ?, isBlocked = ?, forcePasswordChange = ?,
        addresses = ?, resetPasswordToken = ?, resetPasswordExpire = ?${passwordUpdate}
       WHERE id = ?`,
      values
    );
    return this;
  }
};
var toRecord = (row, includePassword = false) => row ? new UserRecord(row, includePassword) : null;
var findById = async (id, { includePassword = false } = {}) => {
  const [rows] = await query("SELECT * FROM users WHERE id = ? LIMIT 1", [String(id)]);
  return toRecord(rows[0], includePassword);
};
var findByEmail = async (email, { includePassword = false } = {}) => {
  const [rows] = await query(
    "SELECT * FROM users WHERE email = ? LIMIT 1",
    [String(email).trim().toLowerCase()]
  );
  return toRecord(rows[0], includePassword);
};
var findByResetToken = async (token) => {
  const [rows] = await query(
    "SELECT * FROM users WHERE resetPasswordToken = ? AND resetPasswordExpire > CURRENT_TIMESTAMP LIMIT 1",
    [token]
  );
  return toRecord(rows[0]);
};
var findAll = async () => {
  const [rows] = await query("SELECT * FROM users ORDER BY createdAt DESC");
  return rows.map((row) => toRecord(row).toObject());
};
var create = async (data) => {
  const password = data.passwordIsHashed ? data.password : await import_bcryptjs.default.hash(data.password, await import_bcryptjs.default.genSalt(10));
  const id = data._id || data.id || (0, import_crypto2.randomBytes)(12).toString("hex");
  const status = data.status || "Active";
  const isBlocked = data.isBlocked === void 0 ? ["suspended", "blocked", "pendingapproval", "pending approval", "inactive", "disabled"].includes(String(status).toLowerCase()) : Boolean(data.isBlocked);
  await query(
    `INSERT INTO users
      (id, name, email, password, phone, role, companyName, panNumber, gstin, dateOfBirth, referralCode, status,
       cashbackBalance, usedCashback, orderCount, totalSpent, referralCount, lastActive,
       isBlocked, forcePasswordChange, addresses)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      String(data.name).trim(),
      String(data.email).trim().toLowerCase(),
      password,
      data.phone || null,
      data.role || "customer",
      data.companyName || "",
      data.panNumber || "",
      data.gstin || "",
      data.dateOfBirth || null,
      data.referralCode || "",
      status,
      Number(data.cashbackBalance) || 0,
      Number(data.usedCashback) || 0,
      Number(data.orderCount) || 0,
      Number(data.totalSpent) || 0,
      Number(data.referralCount) || 0,
      data.lastActive || /* @__PURE__ */ new Date(),
      isBlocked ? 1 : 0,
      data.forcePasswordChange ? 1 : 0,
      JSON.stringify(data.addresses || [])
    ]
  );
  return findById(id);
};
var updateById = async (id, fields) => {
  const user = await findById(id);
  if (!user) return null;
  for (const [field, value] of Object.entries(fields)) {
    if (field !== "password" && field !== "resetPasswordToken" && field !== "resetPasswordExpire") {
      user[field] = value;
    }
  }
  await user.save();
  return findById(id);
};
var deleteMany = async (ids) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `DELETE FROM users WHERE id IN (${ids.map(() => "?").join(", ")})`,
      ids.map(String)
    );
    await connection.commit();
    return result.affectedRows;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
var User_default = { findById, findByEmail, findByResetToken, findAll, create, updateById, deleteMany };

// backend/src/models/AdminUser.js
var import_bcryptjs2 = __toESM(require("bcryptjs"), 1);
var import_node_crypto = require("node:crypto");
var toRecord2 = (row, includePassword = false) => {
  if (!row) return null;
  const record = {
    id: row.id,
    _id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || "",
    role: row.role,
    status: row.status,
    isBlocked: Boolean(row.isBlocked),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
  if (includePassword) record.password = row.password;
  record.matchPassword = async (enteredPassword) => Boolean(record.password) && import_bcryptjs2.default.compare(enteredPassword, record.password);
  record.toObject = () => ({
    id: record.id,
    _id: record._id,
    name: record.name,
    email: record.email,
    phone: record.phone,
    role: record.role,
    status: record.status,
    isBlocked: record.isBlocked,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  });
  return record;
};
var AdminUser = {
  async findById(id, { includePassword = false } = {}) {
    const [rows] = await query("SELECT * FROM admin_users WHERE id = ? LIMIT 1", [String(id)]);
    return toRecord2(rows[0], includePassword);
  },
  async findByEmail(email, { includePassword = false } = {}) {
    const [rows] = await query("SELECT * FROM admin_users WHERE email = ? LIMIT 1", [String(email).trim().toLowerCase()]);
    return toRecord2(rows[0], includePassword);
  },
  async findAll() {
    const [rows] = await query("SELECT * FROM admin_users ORDER BY createdAt DESC");
    return rows.map((row) => toRecord2(row).toObject());
  },
  async create(data) {
    const password = await import_bcryptjs2.default.hash(data.password, await import_bcryptjs2.default.genSalt(10));
    const id = data.id || (0, import_node_crypto.randomBytes)(12).toString("hex");
    await query(
      `INSERT INTO admin_users (id, name, email, password, phone, role, status, isBlocked)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(data.name).trim(),
        String(data.email).trim().toLowerCase(),
        password,
        data.phone || null,
        data.role || "staff",
        data.status || "Active",
        data.isBlocked ? 1 : 0
      ]
    );
    return this.findById(id);
  },
  async updateById(id, fields) {
    const allowed = ["name", "email", "phone", "role", "status", "isBlocked"];
    const entries = Object.entries(fields).filter(([key]) => allowed.includes(key));
    if (!entries.length) return this.findById(id);
    const assignments = entries.map(([key]) => `\`${key}\` = ?`).join(", ");
    const values = entries.map(([key, value]) => key === "isBlocked" ? value ? 1 : 0 : value);
    await query(`UPDATE admin_users SET ${assignments}, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`, [...values, String(id)]);
    return this.findById(id);
  },
  async deleteById(id) {
    const [result] = await query("DELETE FROM admin_users WHERE id = ?", [String(id)]);
    return result.affectedRows > 0;
  }
};
var AdminUser_default = AdminUser;

// backend/src/utils/asyncHandler.js
var asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
var asyncHandler_default = asyncHandler;

// backend/src/utils/generateToken.js
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var generateAccessToken = (userId) => {
  return import_jsonwebtoken.default.sign(
    { id: userId },
    process.env.JWT_ACCESS_SECRET || "fallback_access_secret_1234567890",
    { expiresIn: "15m" }
  );
};
var generateAdminAccessToken = (adminId) => import_jsonwebtoken.default.sign(
  { id: adminId, tokenType: "admin" },
  process.env.JWT_ACCESS_SECRET || "fallback_access_secret_1234567890",
  { expiresIn: "15m" }
);
var generateRefreshToken = (userId, tokenType = "customer") => {
  return import_jsonwebtoken.default.sign(
    { id: userId, tokenType },
    process.env.JWT_REFRESH_SECRET || "fallback_refresh_secret_1234567890",
    { expiresIn: "7d" }
  );
};
var refreshCookieOptions = () => ({
  expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1e3),
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
});
var sendTokenResponse = (user, statusCode, res) => {
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.resetPasswordToken;
  delete userObj.resetPasswordExpire;
  res.status(statusCode).cookie("refreshToken", refreshToken, refreshCookieOptions()).json({
    success: true,
    accessToken,
    user: userObj
  });
};
var sendAdminTokenResponse = (admin2, statusCode, res) => {
  const user = admin2.toObject();
  delete user.password;
  const refreshToken = generateRefreshToken(admin2.id, "admin");
  res.status(statusCode).cookie("refreshToken", refreshToken, refreshCookieOptions()).json({
    success: true,
    accessToken: generateAdminAccessToken(admin2.id),
    user
  });
};

// backend/src/controllers/authController.js
init_emailService();
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);

// backend/src/services/msg91OtpService.js
var import_node_crypto2 = require("node:crypto");
var import_bcryptjs3 = __toESM(require("bcryptjs"), 1);
init_emailService();
var CHALLENGE_TTL_MS = 10 * 60 * 1e3;
var isOtpEnabledForPurpose = (purpose) => purpose === "admin-login" ? process.env.ADMIN_OTP_AUTH_ENABLED === "true" : process.env.OTP_AUTH_ENABLED === "true";
var normalizeOtpPhone = (value) => {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 11 || digits.length > 15) throw new Error("Enter a valid mobile number with country code.");
  return digits;
};
var getConfig = () => {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_OTP_TEMPLATE_ID;
  if (!authKey || !templateId) throw new Error("MSG91 OTP is not configured. Set MSG91_AUTH_KEY and MSG91_OTP_TEMPLATE_ID.");
  return { authKey, templateId };
};
var sendOtpToBothChannels = async ({ authKey, templateId, mobile, email, otp, purpose }) => {
  if (!isOtpEnabledForPurpose(purpose)) throw new Error("OTP verification is currently disabled.");
  if (process.env.EMAIL_ENABLED !== "true" || !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error("Set EMAIL_ENABLED=true and configure SMTP_HOST, SMTP_USER, and SMTP_PASS for email OTP delivery.");
  }
  const url = new URL("https://control.msg91.com/api/v5/otp");
  url.searchParams.set("template_id", templateId);
  url.searchParams.set("mobile", mobile);
  url.searchParams.set("otp_expiry", "10");
  url.searchParams.set("otp_length", "6");
  url.searchParams.set("otp", otp);
  const response = await fetch(url, { method: "POST", headers: { authkey: authKey, "content-type": "application/json" } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.type === "error") {
    throw new Error(result.message || "Could not send OTP. Please try again.");
  }
  const emailResult = await sendEmail({
    to: email,
    subject: "Your IT SAATHI verification code",
    text: `Your IT SAATHI verification code is ${otp}. It expires in 10 minutes. If you did not request this, please ignore this email.`,
    html: `<p>Your IT SAATHI verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${otp}</p><p>This code expires in 10 minutes. If you did not request this, please ignore this email.</p>`
  });
  if (emailResult?.disabled) throw new Error("Email OTP is disabled. Set EMAIL_ENABLED=true to deliver OTP by email.");
  if (emailResult?.error) throw new Error(`Could not send OTP email: ${emailResult.error}`);
};
var beginOtpChallenge = async ({ phone, email, purpose, payload }) => {
  const { authKey, templateId } = getConfig();
  const mobile = normalizeOtpPhone(phone);
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new Error("A valid email address is required for OTP verification.");
  const otp = String((0, import_node_crypto2.randomInt)(1e5, 1e6));
  await sendOtpToBothChannels({ authKey, templateId, mobile, email: normalizedEmail, otp, purpose });
  const challengeId = (0, import_node_crypto2.randomUUID)();
  const expiresAtMs = Date.now() + CHALLENGE_TTL_MS;
  const otpHash = await import_bcryptjs3.default.hash(otp, 10);
  await query("DELETE FROM otp_challenges WHERE expiresAtMs < ?", [Date.now()]);
  await query(
    "INSERT INTO otp_challenges (id, mobile, email, otpHash, purpose, payload, expiresAtMs) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [challengeId, mobile, normalizedEmail, otpHash, purpose, JSON.stringify(payload), expiresAtMs]
  );
  return { challengeId, mobile: `+${mobile}`, email: normalizedEmail };
};
var verifyOtpChallenge = async (challengeId, otp, purpose) => {
  if (!/^\d{6}$/.test(String(otp || ""))) return false;
  const id = String(challengeId || "");
  const [rows] = await query(
    "SELECT id, mobile, email, otpHash, purpose, payload, expiresAtMs FROM otp_challenges WHERE id = ? LIMIT 1",
    [id]
  );
  const row = rows[0];
  if (!row || Number(row.expiresAtMs) < Date.now() || row.purpose !== purpose) {
    if (row) await query("DELETE FROM otp_challenges WHERE id = ?", [id]);
    return null;
  }
  const payload = typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload;
  const challenge = { mobile: row.mobile, purpose: row.purpose, payload };
  if (!row.otpHash || !await import_bcryptjs3.default.compare(String(otp), row.otpHash)) return false;
  await query("DELETE FROM otp_challenges WHERE id = ?", [id]);
  return challenge;
};
var resendOtpChallenge = async (challengeId, purpose) => {
  const id = String(challengeId || "");
  const [rows] = await query(
    "SELECT id, mobile, email, purpose, expiresAtMs, resendCount, lastResentAtMs FROM otp_challenges WHERE id = ? LIMIT 1",
    [id]
  );
  const challenge = rows[0];
  if (!challenge || challenge.purpose !== purpose || Number(challenge.expiresAtMs) < Date.now()) {
    const error = new Error("OTP request expired. Please sign in again to get a new OTP.");
    error.statusCode = 400;
    throw error;
  }
  const now = Date.now();
  const cooldownMs = 30 * 1e3;
  const elapsedMs = challenge.lastResentAtMs == null ? cooldownMs : now - Number(challenge.lastResentAtMs);
  if (elapsedMs < cooldownMs) {
    const waitSeconds = Math.ceil((cooldownMs - elapsedMs) / 1e3);
    const error = new Error(`Please wait ${waitSeconds} seconds before requesting another OTP.`);
    error.statusCode = 429;
    throw error;
  }
  if (Number(challenge.resendCount) >= 2) {
    const error = new Error("Resend limit reached. Please sign in again to request a new OTP.");
    error.statusCode = 429;
    throw error;
  }
  const [reservation] = await query(
    `UPDATE otp_challenges
     SET resendCount = resendCount + 1, lastResentAtMs = ?
     WHERE id = ? AND purpose = ? AND expiresAtMs >= ? AND resendCount < 2
       AND (lastResentAtMs IS NULL OR lastResentAtMs <= ?)`,
    [now, id, purpose, now, now - cooldownMs]
  );
  if (reservation.affectedRows !== 1) {
    const error = new Error("Please wait before requesting another OTP, or sign in again to start a new request.");
    error.statusCode = 429;
    throw error;
  }
  const { authKey, templateId } = getConfig();
  const otp = String((0, import_node_crypto2.randomInt)(1e5, 1e6));
  await sendOtpToBothChannels({
    authKey,
    templateId,
    mobile: challenge.mobile,
    email: challenge.email,
    otp,
    purpose
  });
  const otpHash = await import_bcryptjs3.default.hash(otp, 10);
  await query("UPDATE otp_challenges SET otpHash = ? WHERE id = ?", [otpHash, id]);
  return { message: `A new OTP has been sent to ${challenge.mobile} and ${challenge.email}.` };
};

// backend/src/controllers/authController.js
var import_bcryptjs4 = __toESM(require("bcryptjs"), 1);
var isEmailSystemEnabled = () => process.env.EMAIL_ENABLED === "true";
var otpDisabledResponse = (res) => res.status(410).json({ success: false, message: "OTP verification is currently disabled." });
var registerUser = asyncHandler_default(async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    companyName,
    panNumber,
    gstin,
    dateOfBirth,
    referralCode,
    address,
    city,
    state,
    area,
    pincode,
    role
  } = req.body;
  const emailExists = await User_default.findByEmail(email);
  if (emailExists) {
    return res.status(400).json({
      success: false,
      message: "User already exists with this email address"
    });
  }
  const startingStatus = role === "wholesaler" ? "PendingApproval" : "Active";
  const passwordHash = await import_bcryptjs4.default.hash(password, await import_bcryptjs4.default.genSalt(10));
  const payload = { name, email, password: passwordHash, passwordIsHashed: true, phone, companyName, panNumber, gstin, dateOfBirth, referralCode, address, city, state, area, pincode, role, startingStatus };
  if (!isOtpEnabledForPurpose("register")) {
    const user = await User_default.create({
      name,
      email,
      password: passwordHash,
      passwordIsHashed: true,
      phone,
      role: role || "customer",
      companyName: companyName || "",
      panNumber: panNumber || "",
      gstin: gstin || "",
      dateOfBirth: dateOfBirth || null,
      referralCode: referralCode || "",
      addresses: [{ street: address, phone, city, state, area, zipCode: pincode, isDefault: true }],
      status: startingStatus
    });
    if (!user) return res.status(400).json({ success: false, message: "Invalid user data provided." });
    return sendTokenResponse(user, 201, res);
  }
  const challenge = await beginOtpChallenge({ phone, email, purpose: "register", payload });
  res.status(200).json({ success: true, otpRequired: true, ...challenge, message: "Verification code sent to your mobile number and email address." });
});
var verifyLoginOtp = asyncHandler_default(async (req, res) => {
  if (!isOtpEnabledForPurpose("login")) return otpDisabledResponse(res);
  const { challengeId, otp } = req.body;
  const challenge = await verifyOtpChallenge(challengeId, otp, "login");
  if (!challenge) return res.status(400).json({ success: false, message: "OTP is invalid, expired, or the request has expired." });
  const user = await User_default.findById(challenge.payload.userId);
  if (!user || user.isBlocked) return res.status(401).json({ success: false, message: "Account could not be authenticated." });
  sendTokenResponse(user, 200, res);
});
var adminLoginUser = asyncHandler_default(async (req, res) => {
  const { email, password } = req.body;
  const user = await AdminUser_default.findByEmail(email, { includePassword: true });
  if (!user || !await user.matchPassword(password)) {
    return res.status(401).json({ success: false, message: "Invalid administrative credentials." });
  }
  if (!["admin", "manager", "staff"].includes(String(user.role || "").toLowerCase())) {
    return res.status(403).json({ success: false, message: "This account does not have admin panel access." });
  }
  if (user.isBlocked || user.status !== "Active") {
    return res.status(403).json({ success: false, message: "This staff account is suspended." });
  }
  if (!isOtpEnabledForPurpose("admin-login")) return sendAdminTokenResponse(user, 200, res);
  if (!user.phone) {
    return res.status(400).json({ success: false, message: "No mobile number is saved on this staff profile. Ask an administrator to add one." });
  }
  let challenge;
  try {
    challenge = await beginOtpChallenge({
      phone: user.phone,
      email: user.email,
      purpose: "admin-login",
      payload: { userId: user.id || user._id }
    });
  } catch (error) {
    if (error.message.includes("not configured")) {
      return res.status(503).json({ success: false, message: "Admin OTP is not configured on the server." });
    }
    throw error;
  }
  res.status(200).json({ success: true, otpRequired: true, ...challenge, message: "Verification code sent to the mobile number and email saved on this staff profile." });
});
var verifyAdminLoginOtp = asyncHandler_default(async (req, res) => {
  if (!isOtpEnabledForPurpose("admin-login")) return otpDisabledResponse(res);
  const { challengeId, otp } = req.body;
  const challenge = await verifyOtpChallenge(challengeId, otp, "admin-login");
  if (!challenge) return res.status(400).json({ success: false, message: "OTP is invalid, expired, or the request has expired." });
  const user = await AdminUser_default.findById(challenge.payload.userId);
  let phoneMatchesChallenge = false;
  try {
    phoneMatchesChallenge = normalizeOtpPhone(user?.phone) === challenge.mobile;
  } catch {
  }
  if (!user || !["admin", "manager", "staff"].includes(String(user.role || "").toLowerCase()) || user.isBlocked || user.status !== "Active" || !phoneMatchesChallenge) {
    return res.status(403).json({ success: false, message: "This staff account is no longer active." });
  }
  sendAdminTokenResponse(user, 200, res);
});
var resendLoginOtp = asyncHandler_default(async (req, res) => {
  if (!isOtpEnabledForPurpose(purpose)) return otpDisabledResponse(res);
  const { challengeId, purpose } = req.body || {};
  if (!["admin-login", "login", "register"].includes(String(purpose || ""))) {
    return res.status(400).json({ success: false, message: "Invalid OTP request." });
  }
  const result = await resendOtpChallenge(challengeId, purpose);
  return res.status(200).json({ success: true, message: result.message });
});
var verifyRegistrationOtp = asyncHandler_default(async (req, res) => {
  if (!isOtpEnabledForPurpose("register")) return otpDisabledResponse(res);
  const { challengeId, otp } = req.body;
  const challenge = await verifyOtpChallenge(challengeId, otp, "register");
  if (!challenge) return res.status(400).json({ success: false, message: "OTP is invalid, expired, or the request has expired." });
  const data = challenge.payload;
  if (normalizeOtpPhone(data.phone) !== challenge.mobile) {
    return res.status(400).json({ success: false, message: "Mobile number verification did not match." });
  }
  if (await User_default.findByEmail(data.email)) {
    return res.status(400).json({ success: false, message: "User already exists with this email address." });
  }
  const user = await User_default.create({
    name: data.name,
    email: data.email,
    password: data.password,
    passwordIsHashed: true,
    phone: data.phone,
    role: data.role || "customer",
    companyName: data.companyName || "",
    panNumber: data.panNumber || "",
    gstin: data.gstin || "",
    dateOfBirth: data.dateOfBirth || null,
    referralCode: data.referralCode || "",
    addresses: [{ street: data.address, phone: data.phone, city: data.city, state: data.state, area: data.area, zipCode: data.pincode, isDefault: true }],
    status: data.startingStatus
  });
  if (!user) return res.status(400).json({ success: false, message: "Invalid user data provided." });
  sendTokenResponse(user, 201, res);
});
var loginUser = asyncHandler_default(async (req, res) => {
  const { email, password } = req.body;
  const user = await User_default.findByEmail(email, { includePassword: true });
  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password"
    });
  }
  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password"
    });
  }
  if (user.isBlocked) {
    return res.status(403).json({
      success: false,
      message: "This account has been blocked. Please contact support."
    });
  }
  if (!isOtpEnabledForPurpose("login")) return sendTokenResponse(user, 200, res);
  let challenge;
  try {
    challenge = await beginOtpChallenge({ phone: user.phone, email: user.email, purpose: "login", payload: { userId: user.id || user._id } });
  } catch (error) {
    if (error.message.includes("valid mobile number")) {
      return res.status(400).json({ success: false, message: "A valid mobile number is required for OTP login." });
    }
    throw error;
  }
  res.status(200).json({ success: true, otpRequired: true, ...challenge, message: "Verification code sent to your registered mobile number and email address." });
});
var refreshAccessToken = asyncHandler_default(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    res.status(401);
    throw new Error("No refresh token provided");
  }
  let decoded;
  try {
    decoded = import_jsonwebtoken2.default.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || "fallback_refresh_secret_1234567890"
    );
  } catch (error) {
    res.status(401);
    throw new Error("Refresh token is invalid or expired");
  }
  const isAdminToken = decoded.tokenType === "admin";
  const user = isAdminToken ? await AdminUser_default.findById(decoded.id) : await User_default.findById(decoded.id);
  if (!user) {
    res.status(401);
    throw new Error("User associated with token not found");
  }
  if (user.isBlocked || isAdminToken && (user.status !== "Active" || !["admin", "manager", "staff"].includes(String(user.role || "").toLowerCase()))) {
    res.status(403);
    throw new Error("Account is inactive and cannot refresh session");
  }
  const accessToken = isAdminToken ? generateAdminAccessToken(user.id) : generateAccessToken(user._id);
  res.status(200).json({
    success: true,
    accessToken
  });
});
var logoutUser = asyncHandler_default(async (req, res) => {
  res.cookie("refreshToken", "none", {
    httpOnly: true,
    expires: new Date(Date.now() + 10 * 1e3),
    // expire in 10s
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
  });
  res.status(200).json({
    success: true,
    message: "Logged out successfully"
  });
});
var getMe = asyncHandler_default(async (req, res) => {
  const user = await User_default.findById(req.user.id);
  res.status(200).json({
    success: true,
    user
  });
});
var updateProfile = asyncHandler_default(async (req, res) => {
  const user = await User_default.findById(req.user.id, { includePassword: true });
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  user.name = req.body.name || user.name;
  user.phone = req.body.phone || user.phone;
  if (req.body.addresses !== void 0) {
    if (!Array.isArray(req.body.addresses)) {
      res.status(400);
      throw new Error("Addresses must be an array");
    }
    const existingAddresses = user.addresses || [];
    const addedAddresses = req.body.addresses.filter((address) => !existingAddresses.some((existing) => JSON.stringify(existing) === JSON.stringify(address)));
    for (const address of addedAddresses) {
      const phoneDigits = String(address?.phone || "").replace(/\D/g, "");
      if (!String(address?.street || "").trim() || !String(address?.city || "").trim() || !String(address?.state || "").trim() || !/^\d{6}$/.test(String(address?.zipCode || "").trim()) || phoneDigits.length < 10 || phoneDigits.length > 15) {
        res.status(400);
        throw new Error("New addresses require a street address, city, state, valid 6-digit pincode, and valid mobile number");
      }
    }
    user.addresses = req.body.addresses;
  }
  if (req.body.newPassword) {
    if (!req.body.currentPassword) {
      res.status(400);
      throw new Error("Current password is required to set a new password");
    }
    const isMatch = await user.matchPassword(req.body.currentPassword);
    if (!isMatch) {
      res.status(400);
      throw new Error("Incorrect current password");
    }
    user.password = req.body.newPassword;
    user.forcePasswordChange = false;
  }
  const updatedUser = await user.save();
  const userObj = updatedUser.toObject();
  delete userObj.password;
  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user: userObj
  });
});
var forgotPassword = asyncHandler_default(async (req, res) => {
  if (!isEmailSystemEnabled()) {
    return res.status(410).json({
      success: false,
      message: "Email password reset is currently disabled."
    });
  }
  const { email } = req.body;
  const user = await User_default.findByEmail(email);
  if (!user) {
    console.log(`Password reset requested for non-existent email: ${email}`);
    return res.status(200).json({
      success: true,
      message: "If that email exists in our records, a reset link has been sent."
    });
  }
  const resetToken = import_crypto3.default.randomBytes(20).toString("hex");
  user.resetPasswordToken = import_crypto3.default.createHash("sha256").update(resetToken).digest("hex");
  user.resetPasswordExpire = new Date(Date.now() + 30 * 60 * 1e3);
  await user.save();
  const clientUrl = process.env.CLIENT_URL || "http://localhost:3003";
  const resetUrl = `${clientUrl}/reset-password/${resetToken}`;
  const message = `
    You are receiving this email because you (or someone else) have requested the reset of a password.
    Please make a POST request to: 

 ${resetUrl} 


    This link will expire in 30 minutes. If you did not request this, please ignore this email.
  `;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; rounded-lg">
      <h2 style="color: #c8102e; text-align: center;">IT SAATHI</h2>
      <p>Hello ${user.name},</p>
      <p>You requested a password reset for your account. Please click the button below to set a new password:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetUrl}" style="background-color: #c8102e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a>
      </div>
      <p style="color: #64748b; font-size: 14px;">This link will expire in 30 minutes. If you did not request this, please ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
      <p style="color: #64748b; font-size: 12px; text-align: center;">IT SAATHI \xA9 2026. All rights reserved.</p>
    </div>
  `;
  const emailResult = await sendEmail({
    to: user.email,
    subject: "IT SAATHI - Password Reset Request",
    text: message,
    html
  });
  if (emailResult.error) {
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;
    await user.save();
    res.status(500);
    throw new Error("Email could not be sent. Please try again later.");
  }
  res.status(200).json({
    success: true,
    message: "Reset link sent successfully to email."
  });
});
var resetPassword = asyncHandler_default(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;
  const hashedToken = import_crypto3.default.createHash("sha256").update(token).digest("hex");
  const user = await User_default.findByResetToken(hashedToken);
  if (!user) {
    res.status(400);
    throw new Error("Invalid or expired password reset token");
  }
  user.password = password;
  user.resetPasswordToken = null;
  user.resetPasswordExpire = null;
  user.forcePasswordChange = false;
  await user.save();
  res.status(200).json({
    success: true,
    message: "Password reset successful. You can now log in."
  });
});
var getUsers = asyncHandler_default(async (req, res) => {
  const users = await User_default.findAll();
  res.status(200).json({
    success: true,
    users
  });
});
var customerFields = [
  "name",
  "email",
  "phone",
  "role",
  "companyName",
  "panNumber",
  "gstin",
  "dateOfBirth",
  "referralCode",
  "status",
  "cashbackBalance",
  "usedCashback",
  "orderCount",
  "totalSpent",
  "referralCount",
  "lastActive",
  "isBlocked",
  "forcePasswordChange",
  "addresses"
];
var blockedStatuses = /* @__PURE__ */ new Set(["suspended", "blocked", "pendingapproval", "pending approval", "inactive", "disabled"]);
var normalizeImportedCustomerRole = (value) => {
  const role = String(value || "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  if (["customer", "retailer", "wholesaler", "manager", "admin"].includes(role)) return role;
  if (["b2b", "wholesale", "dealer", "distributor", "reseller"].includes(role)) return "wholesaler";
  return "customer";
};
var validateCustomer = (body2, { creating = false, importing = false } = {}) => {
  if (!body2 || typeof body2 !== "object" || Array.isArray(body2)) {
    return "Customer data must be an object";
  }
  if (creating && !String(body2.name || "").trim()) return "Customer name is required";
  if (creating && !String(body2.email || "").trim()) return "Customer email is required";
  if (body2.name !== void 0 && !String(body2.name).trim()) return "Customer name cannot be empty";
  if (body2.name !== void 0 && String(body2.name).length > 255) return "Customer name cannot exceed 255 characters";
  if (body2.email !== void 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body2.email).trim())) {
    return "A valid customer email is required";
  }
  if (body2.email !== void 0 && String(body2.email).trim().length > 254) return "Customer email cannot exceed 254 characters";
  for (const [field, maxLength] of Object.entries({
    phone: 64,
    companyName: 255,
    panNumber: 10,
    gstin: 32,
    referralCode: 64
  })) {
    if (body2[field] !== void 0 && body2[field] !== null && (typeof body2[field] !== "string" || body2[field].length > maxLength)) {
      return `${field} must be a string of at most ${maxLength} characters`;
    }
  }
  if (!importing && body2.role !== void 0 && !["customer", "retailer", "wholesaler", "manager", "admin"].includes(String(body2.role))) {
    return "Role must be customer, retailer, wholesaler, manager, or admin";
  }
  if (body2.status !== void 0 && (!String(body2.status).trim() || String(body2.status).length > 32)) {
    return "Status must contain 1 to 32 characters";
  }
  if (body2.dateOfBirth !== void 0 && body2.dateOfBirth !== null && body2.dateOfBirth !== "") {
    const value = String(body2.dateOfBirth).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`)) || value > (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)) {
      return "dateOfBirth must be a valid date that is not in the future";
    }
  }
  for (const field of ["cashbackBalance", "usedCashback", "totalSpent", "orderCount", "referralCount"]) {
    if (body2[field] === void 0) continue;
    const number = Number(body2[field]);
    if (!Number.isFinite(number) || number < 0 || ["orderCount", "referralCount"].includes(field) && !Number.isInteger(number)) {
      return `${field} must be a non-negative ${["orderCount", "referralCount"].includes(field) ? "integer" : "number"}`;
    }
  }
  for (const field of ["isBlocked", "forcePasswordChange"]) {
    if (body2[field] !== void 0 && typeof body2[field] !== "boolean") {
      return `${field} must be a boolean`;
    }
  }
  if (body2.lastActive !== void 0 && body2.lastActive !== null && Number.isNaN(new Date(body2.lastActive).getTime())) {
    return "lastActive must be a valid date or null";
  }
  if (body2.addresses !== void 0 && !Array.isArray(body2.addresses)) {
    return "addresses must be an array";
  }
  if (!importing && Array.isArray(body2.addresses)) {
    for (const address of body2.addresses) {
      const phoneDigits = String(address?.phone || "").replace(/\D/g, "");
      if (!String(address?.street || "").trim() || !String(address?.city || "").trim() || !String(address?.state || "").trim() || !/^\d{6}$/.test(String(address?.zipCode || "").trim()) || phoneDigits.length < 10 || phoneDigits.length > 15) {
        return "Each delivery address requires a street address, city, state, valid 6-digit pincode, and valid mobile number";
      }
    }
  }
  return null;
};
var customerFieldsFrom = (body2, { importing = false } = {}) => {
  const fields = {};
  for (const field of customerFields) {
    if (Object.prototype.hasOwnProperty.call(body2, field)) fields[field] = body2[field];
  }
  if (importing && fields.role !== void 0) fields.role = normalizeImportedCustomerRole(fields.role);
  if (fields.email !== void 0) fields.email = String(fields.email).trim().toLowerCase();
  if (fields.name !== void 0) fields.name = String(fields.name).trim();
  if (fields.status !== void 0) {
    const status = String(fields.status).trim().toLowerCase();
    if (blockedStatuses.has(status)) fields.isBlocked = true;
    else if (["active", "approved", "enabled"].includes(status)) fields.isBlocked = false;
  }
  if (importing) delete fields.password;
  return fields;
};
var respondDatabaseConflict = (res, error) => {
  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ success: false, message: "A customer with this email already exists" });
  }
  return res.status(500).json({ success: false, message: "Failed to save customer", error: error.message });
};
var createCustomer = asyncHandler_default(async (req, res) => {
  const validationError = validateCustomer(req.body, { creating: true });
  if (validationError) return res.status(400).json({ success: false, message: validationError });
  const fields = customerFieldsFrom(req.body);
  const suppliedPassword = typeof req.body.password === "string" ? req.body.password : "";
  const passwordLooksHashed = /^\$2[aby]\$/.test(suppliedPassword);
  if (suppliedPassword && !passwordLooksHashed && (suppliedPassword.length < 8 || suppliedPassword.length > 72)) {
    return res.status(400).json({ success: false, message: "Password must be between 8 and 72 characters" });
  }
  const password = suppliedPassword && !passwordLooksHashed ? suppliedPassword : import_crypto3.default.randomBytes(32).toString("hex");
  if (!suppliedPassword || passwordLooksHashed) fields.forcePasswordChange = true;
  try {
    const user = await User_default.create({ ...fields, password });
    return res.status(201).json({ success: true, user });
  } catch (error) {
    return respondDatabaseConflict(res, error);
  }
});
var updateCustomer = asyncHandler_default(async (req, res) => {
  if (String(req.user.role || "").toLowerCase() !== "admin" && req.body?.role === "admin") {
    return res.status(403).json({ success: false, message: "Only an administrator can assign the admin customer role." });
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, "cashbackBalance")) {
    return res.status(400).json({
      success: false,
      message: "Use the wallet adjustment endpoint to change a customer balance."
    });
  }
  const validationError = validateCustomer(req.body);
  if (validationError) return res.status(400).json({ success: false, message: validationError });
  const fields = customerFieldsFrom(req.body);
  if (!Object.keys(fields).length) {
    return res.status(400).json({ success: false, message: "At least one supported customer field is required" });
  }
  try {
    const user = await User_default.updateById(req.params.id, fields);
    if (!user) return res.status(404).json({ success: false, message: "Customer not found" });
    if (isConfiguredAdmin(user) && (user.role !== "admin" || user.isBlocked || user.status !== "Active")) {
      user.role = "admin";
      user.isBlocked = false;
      user.status = "Active";
      await user.save();
    }
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return respondDatabaseConflict(res, error);
  }
});
var deleteCustomer = asyncHandler_default(async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "You cannot delete your own admin account" });
    }
    const user = await User_default.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "Customer not found" });
    await User_default.deleteMany([String(req.params.id)]);
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete customer", error: error.message });
  }
});
var deleteCustomers = asyncHandler_default(async (req, res) => {
  const { ids } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500 || ids.some((id) => typeof id !== "string" || !id.trim() || id.length > 64)) {
    return res.status(400).json({
      success: false,
      message: "ids must be a non-empty array of at most 500 valid customer IDs"
    });
  }
  const normalizedIds = [...new Set(ids.map((id) => id.trim()))];
  if (normalizedIds.includes(String(req.user._id))) {
    return res.status(400).json({ success: false, message: "You cannot delete your own admin account" });
  }
  try {
    const deletedCount = await User_default.deleteMany(normalizedIds);
    return res.status(200).json({ success: true, deletedCount, ids: normalizedIds });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete customers", error: error.message });
  }
});
var importCustomers = asyncHandler_default(async (req, res) => {
  const input = req.body?.users;
  if (!Array.isArray(input) || input.length === 0 || input.length > 500) {
    return res.status(400).json({ success: false, message: "users must be a non-empty array of at most 500 records" });
  }
  if (String(req.user.role || "").toLowerCase() !== "admin" && input.some((entry) => normalizeImportedCustomerRole(entry?.role) === "admin")) {
    return res.status(403).json({ success: false, message: "Only an administrator can import admin customer roles." });
  }
  for (let index = 0; index < input.length; index += 1) {
    const validationError = validateCustomer(input[index], { creating: true, importing: true });
    if (validationError) {
      return res.status(400).json({ success: false, message: `users[${index}]: ${validationError}` });
    }
  }
  try {
    const users = [];
    for (const entry of input) {
      const fields = customerFieldsFrom(entry, { importing: true });
      const existing = await User_default.findByEmail(fields.email);
      if (existing) {
        if (isConfiguredAdmin(existing)) {
          fields.role = "admin";
          fields.status = "Active";
          fields.isBlocked = false;
        }
        users.push(await User_default.updateById(existing._id, fields));
      } else {
        fields.forcePasswordChange = true;
        users.push(await User_default.create({
          ...fields,
          password: import_crypto3.default.randomBytes(32).toString("hex")
        }));
      }
    }
    return res.status(200).json({ success: true, users });
  } catch (error) {
    return respondDatabaseConflict(res, error);
  }
});

// backend/src/middleware/authMiddleware.js
var import_jsonwebtoken3 = __toESM(require("jsonwebtoken"), 1);
var protect = asyncHandler_default(async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not authorized, no token provided"
    });
  }
  let decoded;
  try {
    decoded = import_jsonwebtoken3.default.verify(
      token,
      process.env.JWT_ACCESS_SECRET || "fallback_access_secret_1234567890"
    );
  } catch {
    return res.status(401).json({
      success: false,
      message: "Not authorized, token validation failed"
    });
  }
  const isAdminToken = decoded.tokenType === "admin";
  const user = isAdminToken ? await AdminUser_default.findById(decoded.id) : await User_default.findById(decoded.id);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Not authorized, user not found"
    });
  }
  if (user.isBlocked) {
    return res.status(403).json({
      success: false,
      message: "User account is blocked. Please contact support."
    });
  }
  if (isAdminToken && user.status !== "Active") {
    return res.status(403).json({ success: false, message: "Staff account is suspended." });
  }
  req.authType = isAdminToken ? "admin" : "customer";
  req.user = user;
  next();
});
var customerOnly = (req, res, next) => {
  if (req.authType !== "customer") {
    return res.status(403).json({ success: false, message: "This endpoint is for customer accounts only." });
  }
  next();
};

// backend/src/middleware/adminMiddleware.js
var adminOnly = asyncHandler_default(async (req, res, next) => {
  if (req.authType === "admin" && req.user && String(req.user.role || "").toLowerCase() === "admin") {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: "Not authorized as an admin"
    });
  }
});
var adminOrManager = asyncHandler_default(async (req, res, next) => {
  if (req.authType === "admin" && req.user && ["admin", "manager", "staff"].includes(String(req.user.role || "").toLowerCase())) {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: "Not authorized. Requires administrative privileges."
    });
  }
});

// backend/src/validators/authValidator.js
var import_express_validator2 = require("express-validator");

// backend/src/middleware/validatorMiddleware.js
var import_express_validator = require("express-validator");
var validateRequest = (req, res, next) => {
  const errors = (0, import_express_validator.validationResult)(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      // Return the first validation error message
      errors: errors.array()
    });
  }
  next();
};

// backend/src/validators/authValidator.js
var registerValidator = [
  (0, import_express_validator2.body)("name").trim().notEmpty().withMessage("Name is required").isLength({ min: 2, max: 50 }).withMessage("Name must be between 2 and 50 characters").escape(),
  (0, import_express_validator2.body)("email").trim().notEmpty().withMessage("Email is required").isEmail().withMessage("Please provide a valid email address").normalizeEmail(),
  (0, import_express_validator2.body)("password").notEmpty().withMessage("Password is required").isLength({ min: 6 }).withMessage("Password must be at least 6 characters long"),
  (0, import_express_validator2.body)("phone").trim().notEmpty().withMessage("Mobile number is required").matches(/^\+?[0-9\s()-]{10,18}$/).withMessage("Please provide a valid mobile number").bail().custom((value) => {
    const digits = String(value).replace(/\D/g, "").length;
    return digits >= 10 && digits <= 15;
  }).withMessage("Please provide a valid mobile number"),
  (0, import_express_validator2.body)("companyName").if((0, import_express_validator2.body)("role").equals("wholesaler")).trim().notEmpty().withMessage("Company name is required for business accounts").isLength({ max: 255 }).withMessage("Company name cannot exceed 255 characters"),
  (0, import_express_validator2.body)("panNumber").optional({ checkFalsy: true }).trim().matches(/^[A-Z]{5}[0-9]{4}[A-Z]$/i).withMessage("Please provide a valid PAN number"),
  (0, import_express_validator2.body)("gstin").optional({ checkFalsy: true }).trim().matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/i).withMessage("Please provide a valid GSTIN"),
  (0, import_express_validator2.body)("dateOfBirth").optional({ checkFalsy: true }).isISO8601({ strict: true, strictSeparator: true }).withMessage("Please provide a valid date of birth").bail().custom((value) => new Date(value) <= /* @__PURE__ */ new Date()).withMessage("Date of birth cannot be in the future"),
  (0, import_express_validator2.body)("referralCode").optional({ checkFalsy: true }).trim().isLength({ max: 64 }).withMessage("Referral code cannot exceed 64 characters"),
  (0, import_express_validator2.body)("address").trim().notEmpty().withMessage("Address is required").isLength({ max: 500 }).withMessage("Address cannot exceed 500 characters"),
  (0, import_express_validator2.body)("state").trim().notEmpty().withMessage("State is required").isLength({ max: 100 }).withMessage("State cannot exceed 100 characters"),
  (0, import_express_validator2.body)("city").trim().notEmpty().withMessage("City is required").isLength({ max: 100 }).withMessage("City cannot exceed 100 characters"),
  (0, import_express_validator2.body)("area").trim().notEmpty().withMessage("Area is required").isLength({ max: 150 }).withMessage("Area cannot exceed 150 characters"),
  (0, import_express_validator2.body)("pincode").trim().notEmpty().withMessage("Pincode is required").matches(/^[0-9]{6}$/).withMessage("Please provide a valid 6-digit pincode"),
  validateRequest
];
var loginValidator = [
  (0, import_express_validator2.body)("email").trim().notEmpty().withMessage("Email is required").isEmail().withMessage("Please provide a valid email address").normalizeEmail(),
  (0, import_express_validator2.body)("password").notEmpty().withMessage("Password is required"),
  validateRequest
];
var forgotPasswordValidator = [
  (0, import_express_validator2.body)("email").trim().notEmpty().withMessage("Email is required").isEmail().withMessage("Please provide a valid email address").normalizeEmail(),
  validateRequest
];
var resetPasswordValidator = [
  (0, import_express_validator2.body)("password").notEmpty().withMessage("Password is required").isLength({ min: 6 }).withMessage("Password must be at least 6 characters long"),
  validateRequest
];
var updateProfileValidator = [
  (0, import_express_validator2.body)("name").optional().trim().notEmpty().withMessage("Name cannot be empty").isLength({ min: 2, max: 50 }).withMessage("Name must be between 2 and 50 characters").escape(),
  (0, import_express_validator2.body)("phone").optional({ checkFalsy: true }).trim().isMobilePhone().withMessage("Please provide a valid phone number"),
  (0, import_express_validator2.body)("currentPassword").optional().notEmpty().withMessage("Current password is required to change password"),
  (0, import_express_validator2.body)("newPassword").optional().isLength({ min: 6 }).withMessage("New password must be at least 6 characters long"),
  validateRequest
];

// backend/src/middleware/rateLimitMiddleware.js
var import_express_rate_limit = __toESM(require("express-rate-limit"), 1);
var apiWindowMs = 15 * 60 * 1e3;
var apiReadLimiter = (0, import_express_rate_limit.default)({
  windowMs: apiWindowMs,
  max: 1200,
  standardHeaders: true,
  // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false,
  // Disable the `X-RateLimit-*` headers
  message: {
    success: false,
    message: "Too many requests from this IP, please try again after 15 minutes"
  }
});
var apiWriteLimiter = (0, import_express_rate_limit.default)({
  windowMs: apiWindowMs,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests from this IP, please try again after 15 minutes"
  }
});
var authLimiter = (0, import_express_rate_limit.default)({
  windowMs: 15 * 60 * 1e3,
  // 15 minutes
  max: 10,
  // limit each IP to 10 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many auth attempts from this IP, please try again after 15 minutes"
  }
});
var inquiryLimiter = (0, import_express_rate_limit.default)({
  windowMs: 15 * 60 * 1e3,
  // 15 minutes
  max: 5,
  // limit each IP to 5 contact submissions per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many inquiries submitted, please wait before submitting another"
  }
});

// backend/src/routes/authRoutes.js
var router = import_express.default.Router();
router.post("/register", authLimiter, registerValidator, registerUser);
router.post("/login", authLimiter, loginValidator, loginUser);
router.post("/verify-login-otp", authLimiter, verifyLoginOtp);
router.post("/verify-registration-otp", authLimiter, verifyRegistrationOtp);
router.post("/admin-login", authLimiter, loginValidator, adminLoginUser);
router.post("/verify-admin-login-otp", authLimiter, verifyAdminLoginOtp);
router.post("/resend-otp", authLimiter, resendLoginOtp);
router.post("/refresh", refreshAccessToken);
router.post("/logout", logoutUser);
router.post("/forgot-password", authLimiter, forgotPasswordValidator, forgotPassword);
router.post("/reset-password/:token", authLimiter, resetPasswordValidator, resetPassword);
router.get("/me", protect, customerOnly, getMe);
router.put("/profile", protect, customerOnly, updateProfileValidator, updateProfile);
router.get("/users", protect, adminOrManager, getUsers);
router.post("/users/import", protect, adminOrManager, importCustomers);
router.post("/users", protect, adminOnly, createCustomer);
router.delete("/users", protect, adminOnly, deleteCustomers);
router.put("/users/:id", protect, adminOrManager, updateCustomer);
router.delete("/users/:id", protect, adminOnly, deleteCustomer);
var authRoutes_default = router;

// backend/src/routes/productRoutes.js
var import_express2 = __toESM(require("express"), 1);
var import_multer = __toESM(require("multer"), 1);
var import_path2 = __toESM(require("path"), 1);
var import_fs2 = __toESM(require("fs"), 1);
var import_cloudinary = require("cloudinary");

// backend/src/models/ProductImage.js
var import_crypto4 = require("crypto");
var mapProductImage = (row) => ({ ...row, _id: row.id });
var find = async () => {
  const [rows] = await query("SELECT * FROM product_images ORDER BY createdAt DESC");
  return rows.map(mapProductImage);
};
var upsertByProductSlug = async (productSlug, imageUrl) => {
  await query(
    `INSERT INTO product_images (id, productSlug, imageUrl)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE imageUrl = VALUES(imageUrl), updatedAt = CURRENT_TIMESTAMP`,
    [(0, import_crypto4.randomBytes)(12).toString("hex"), productSlug, imageUrl]
  );
  const [rows] = await query(
    "SELECT * FROM product_images WHERE productSlug = ? LIMIT 1",
    [productSlug]
  );
  return rows[0] ? mapProductImage(rows[0]) : null;
};
var deleteByProductSlug = async (productSlug) => {
  await query("DELETE FROM product_images WHERE productSlug = ?", [productSlug]);
};
var ProductImage_default = { find, upsertByProductSlug, deleteByProductSlug };

// backend/src/utils/storefrontProduct.js
var getWholesalePrice = (product) => {
  const purchaseRate = Number(product.purchaseRate ?? product.purchase_rate);
  const supplierMargin = Number(product.supplierMargin ?? product.supplier_margin);
  if (Number.isFinite(purchaseRate) && purchaseRate > 0 && Number.isFinite(supplierMargin)) {
    const calculatedSalePrice = Math.round(purchaseRate * (1 + supplierMargin / 100));
    if (calculatedSalePrice > 0) return calculatedSalePrice;
  }
  const salePrice = Number(product.salePrice ?? product.sale_price);
  if (Number.isFinite(salePrice) && salePrice > 0) return salePrice;
  const price = Number(product.price);
  return Number.isFinite(price) ? price : 0;
};
var toStorefrontProduct = (product, showWholesalePrice = false) => {
  const wholesalePrice = getWholesalePrice(product);
  const configuredRetailPrice = Number(product.retailPrice ?? product.retail_price);
  const hasRetailPercentage = product.retailPercentage !== void 0 && product.retailPercentage !== null || product.retail_percentage !== void 0 && product.retail_percentage !== null;
  const retailPercentage = Number(product.retailPercentage ?? product.retail_percentage);
  const calculatedRetailPrice = hasRetailPercentage && Number.isFinite(wholesalePrice) && wholesalePrice > 0 && Number.isFinite(retailPercentage) ? Math.round(wholesalePrice * (1 + retailPercentage / 100)) : NaN;
  const retailPrice = Number.isFinite(calculatedRetailPrice) && calculatedRetailPrice > 0 ? calculatedRetailPrice : Number.isFinite(configuredRetailPrice) && configuredRetailPrice > 0 ? configuredRetailPrice : wholesalePrice;
  const publicProduct = { ...product };
  [
    "purchaseRate",
    "supplierMargin",
    "retailPercentage",
    "salePrice",
    "retailPrice",
    "purchase_rate",
    "supplier_margin",
    "retail_percentage",
    "sale_price",
    "retail_price"
  ].forEach((field) => delete publicProduct[field]);
  return {
    ...publicProduct,
    price: showWholesalePrice ? wholesalePrice : retailPrice,
    retailPrice
  };
};

// backend/src/routes/productRoutes.js
var initialProducts = [];
var legacyProductMarkers = [
  "25 pin m/m cable",
  "adaptor 12 volt 1.5amp",
  "hikvision 2mp hd dome surveillance camera",
  "tp-link ac1200 dual band gigabit wi-fi router",
  "d-link cat6 utp copper solid lan cable",
  "scanner cable heavy",
  "usb to vga 3.0"
];
var catalogFilePath = import_path2.default.resolve(process.cwd(), "uploads", "itsaathi_products.json");
var isLegacySeedCatalog = (products) => {
  if (!Array.isArray(products) || products.length === 0) return false;
  return products.some((product) => {
    const name = String(product?.name || "").toLowerCase();
    return legacyProductMarkers.some((marker) => name.includes(marker));
  });
};
var readFileCatalog = () => {
  try {
    if (import_fs2.default.existsSync(catalogFilePath)) {
      const raw = import_fs2.default.readFileSync(catalogFilePath, "utf8");
      const parsed = JSON.parse(raw);
      const products = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.products) ? parsed.products : [];
      if (isLegacySeedCatalog(products)) {
        import_fs2.default.writeFileSync(catalogFilePath, JSON.stringify([], null, 2), "utf8");
        return initialProducts;
      }
      return products.map(normalizeDatabaseProduct);
    }
  } catch (error) {
    console.warn("Unable to read shared product catalog:", error.message);
  }
  return initialProducts;
};
var parseSpecs = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    return value.split(/[;\r\n]+/).map((item) => item.trim()).filter(Boolean);
  }
  return [];
};
var normalizeDatabaseProduct = (row) => {
  const id = row.id ?? row.product_id ?? row.productId;
  const name = String(row.name ?? row.product_name ?? "");
  const slug = row.slug || `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${id}`;
  const oldPrice = row.oldPrice ?? row.old_price ?? row.oldprice;
  return {
    ...row,
    id,
    slug,
    name,
    sku: row.sku ?? row.sku_code ?? "",
    category: row.category ?? "",
    price: Number(row.price) || 0,
    oldPrice: oldPrice == null || oldPrice === "" ? null : Number(oldPrice) || null,
    mrp: row.mrp == null || row.mrp === "" ? oldPrice == null || oldPrice === "" ? null : Number(oldPrice) || null : Number(row.mrp),
    purchaseRate: row.purchaseRate == null || row.purchaseRate === "" ? null : Number(row.purchaseRate),
    supplierMargin: Number(row.supplierMargin) || 0,
    retailPercentage: Number(row.retailPercentage) || 0,
    salePrice: row.salePrice == null || row.salePrice === "" ? null : Number(row.salePrice),
    retailPrice: row.retailPrice == null || row.retailPrice === "" ? null : Number(row.retailPrice),
    minSaleQty: Math.max(1, Number(row.minSaleQty) || 1),
    stockAlertQty: Math.max(0, Number(row.stockAlertQty) || 0),
    cashbackPercentage: Number(row.cashbackPercentage) || 0,
    boxSize: Math.max(1, Number(row.boxSize) || 1),
    preOrderStatus: row.preOrderStatus === true || [1, "1", "true", "yes", "Yes"].includes(row.preOrderStatus),
    preOrderDays: Math.max(0, Number(row.preOrderDays) || 0),
    short: row.short ?? row.short_description ?? row.shortDescription ?? "",
    description: row.description ?? row.full_description ?? "",
    specs: parseSpecs(row.specs),
    image: row.image ?? row.image_url ?? null,
    stock: Number.isInteger(Number(row.stock)) && Number(row.stock) >= 0 ? Number(row.stock) : 0,
    isActive: row.isActive === void 0 ? true : ![false, 0, "0", "false"].includes(typeof row.isActive === "string" ? row.isActive.toLowerCase() : row.isActive),
    seoTitle: row.seoTitle ?? row.seo_title ?? "",
    seoDescription: row.seoDescription ?? row.seo_description ?? "",
    seoKeywords: row.seoKeywords ?? row.seo_keywords ?? ""
  };
};
var isProductActive = (product) => ![false, 0, "0", "false"].includes(
  typeof product?.isActive === "string" ? product.isActive.toLowerCase() : product?.isActive
);
var isCustomerVisible = (product) => isProductActive(product) || Number(product?.stock) <= 0;
var readSharedCatalog = async () => {
  const [rows] = await query("SELECT * FROM products ORDER BY id");
  if (rows.length) {
    const [assignments] = await query(
      `SELECT pc.productId, c.id, c.name FROM product_categories pc
       JOIN categories c ON c.id = pc.categoryId ORDER BY c.displayOrder, c.name`
    );
    const byProduct = /* @__PURE__ */ new Map();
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
        categories: assigned.length ? assigned.map((category) => category.name) : product.category ? [product.category] : [],
        category: assigned[0]?.name || product.category || ""
      };
    });
  }
  return readFileCatalog();
};
var getOrderableProducts = async () => (await readSharedCatalog()).filter(isProductActive);
var findSharedProductById = async (id) => (await readSharedCatalog()).find((product) => String(product.id) === String(id)) || null;
var writeSharedCatalog = (products) => {
  if (!Array.isArray(products)) return false;
  try {
    import_fs2.default.writeFileSync(catalogFilePath, JSON.stringify(products, null, 2), "utf8");
    return true;
  } catch (error) {
    console.warn("Unable to write shared product catalog:", error.message);
    return false;
  }
};
var syncDatabaseCatalog = async (products) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    for (const product of products) {
      const price = Number(product.price);
      const retailPercentage = product.retailPercentage === void 0 || product.retailPercentage === null ? 0 : Number(product.retailPercentage);
      if (!Number.isFinite(price) || price < 0) {
        throw new Error(`Product ${product.id} has an invalid price`);
      }
      if (!Number.isFinite(retailPercentage) || retailPercentage < -99.99 || retailPercentage > 999999.99) {
        const error = new Error(`Product ${product.id} has an invalid retail percentage`);
        error.statusCode = 400;
        throw error;
      }
      const stockProvided = Object.prototype.hasOwnProperty.call(product, "stock");
      const stock = stockProvided ? Number(product.stock) : 0;
      if (stockProvided && (!Number.isInteger(stock) || stock < 0)) {
        throw new Error(`Product ${product.id} has an invalid stock value`);
      }
      const hasCategoryIds = Object.prototype.hasOwnProperty.call(product, "categoryIds");
      let categoryIds = [];
      let primaryCategory = String(product.category || "");
      if (hasCategoryIds) {
        if (!Array.isArray(product.categoryIds) || product.categoryIds.some((id) => typeof id !== "string" || !id.trim())) {
          const error = new Error(`Product ${product.id} has invalid category IDs`);
          error.statusCode = 400;
          throw error;
        }
        categoryIds = [...new Set(product.categoryIds.map((id) => id.trim()))];
        if (!categoryIds.length) primaryCategory = "";
        if (categoryIds.length) {
          const [categoryRows] = await connection.execute(
            `SELECT id, name FROM categories WHERE id IN (${categoryIds.map(() => "?").join(",")})`,
            categoryIds
          );
          if (categoryRows.length !== categoryIds.length) {
            const error = new Error(`Product ${product.id} includes an unknown category`);
            error.statusCode = 400;
            throw error;
          }
          const categoryById = new Map(categoryRows.map((category) => [category.id, category]));
          const seenCategoryNames = /* @__PURE__ */ new Set();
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
          String(product.name || ""),
          String(product.sku || ""),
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
          product.short ?? product.short_description ?? "",
          product.description || "",
          JSON.stringify(parseSpecs(product.specs)),
          product.image ?? null,
          stock,
          product.isActive === void 0 ? 1 : product.isActive ? 1 : 0,
          product.seoTitle ?? product.seo_title ?? null,
          product.seoDescription ?? product.seo_description ?? null,
          product.seoKeywords ?? product.seo_keywords ?? null,
          Object.prototype.hasOwnProperty.call(product, "image") ? 1 : 0,
          stockProvided ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, "isActive") ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, "seoTitle") || Object.prototype.hasOwnProperty.call(product, "seo_title") ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, "seoDescription") || Object.prototype.hasOwnProperty.call(product, "seo_description") ? 1 : 0,
          Object.prototype.hasOwnProperty.call(product, "seoKeywords") || Object.prototype.hasOwnProperty.call(product, "seo_keywords") ? 1 : 0
        ]
      );
      if (hasCategoryIds) {
        await connection.execute("DELETE FROM product_categories WHERE productId = ?", [String(product.id)]);
        for (const categoryId of categoryIds) {
          await connection.execute("INSERT INTO product_categories (productId, categoryId) VALUES (?, ?)", [String(product.id), categoryId]);
        }
      }
    }
    const productIds = products.map((product) => String(product.id));
    if (productIds.length) {
      await connection.execute(
        `DELETE FROM products WHERE id NOT IN (${productIds.map(() => "?").join(", ")})`,
        productIds
      );
    } else {
      await connection.execute("DELETE FROM products");
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
var router2 = import_express2.default.Router();
var optionalProtect = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return protect(req, res, next);
};
var fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif|svg/;
  const mimetype = allowedTypes.test(file.mimetype);
  const extname = allowedTypes.test(import_path2.default.extname(file.originalname).toLowerCase());
  if (mimetype && extname) {
    return cb(null, true);
  }
  cb(new Error("Only image files (jpg, jpeg, png, webp, gif, svg) are allowed!"));
};
var upload = (0, import_multer.default)({
  storage: import_multer.default.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  // 5MB limit
  fileFilter
});
var uploadProductImage = (file, productSlug) => {
  const config = {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  };
  if (Object.values(config).some((value) => !value || /^your_/i.test(value))) {
    const error = new Error("Set real CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET values in the server environment.");
    error.code = "CLOUDINARY_NOT_CONFIGURED";
    throw error;
  }
  import_cloudinary.v2.config(config);
  return new Promise((resolve, reject) => {
    import_cloudinary.v2.uploader.upload_stream(
      {
        folder: "itsaathi/products",
        public_id: productSlug,
        overwrite: true,
        resource_type: "image"
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url) return reject(new Error("Cloudinary did not return an image URL"));
        resolve(result.secure_url);
      }
    ).end(file.buffer);
  });
};
var getImageMap = async () => {
  const mappings = await ProductImage_default.find({});
  const responseMap = {};
  mappings.forEach((mapping) => {
    responseMap[mapping.productSlug] = mapping.imageUrl;
  });
  return responseMap;
};
router2.get("/images", async (req, res) => {
  try {
    const responseMap = await getImageMap();
    res.status(200).json({
      success: true,
      images: responseMap
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve product images",
      error: error.message
    });
  }
});
router2.get("/categories", async (req, res) => {
  try {
    const [rows] = await query("SELECT MIN(id) AS id, name, status, MIN(displayOrder) AS displayOrder FROM categories WHERE status = 'Active' GROUP BY LOWER(TRIM(name)), name, status ORDER BY MIN(displayOrder), name");
    const categories = ["All", ...rows.map((category) => category.name)];
    res.status(200).json({
      success: true,
      categories
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve categories",
      error: error.message
    });
  }
});
router2.get("/featured", optionalProtect, async (req, res) => {
  try {
    const imageMap = await getImageMap();
    const liveProducts = await readSharedCatalog();
    const featured = liveProducts.filter(isCustomerVisible).filter((p) => p.section === "featured" || p.badge === "Popular" || p.badge === "Best Seller").slice(0, 12).map((p) => ({
      ...toStorefrontProduct(p, req.authType === "customer"),
      image: imageMap[p.slug] || p.image || null
    }));
    res.status(200).json({
      success: true,
      count: featured.length,
      products: featured
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve featured products",
      error: error.message
    });
  }
});
router2.post("/image", protect, adminOrManager, upload.single("image"), async (req, res) => {
  try {
    const { productSlug, imageUrl } = req.body;
    if (!productSlug) {
      return res.status(400).json({
        success: false,
        message: "Product slug is required"
      });
    }
    if (imageUrl === "" && !req.file) {
      await ProductImage_default.deleteByProductSlug(productSlug);
      return res.status(200).json({
        success: true,
        message: "Product image mapping removed successfully"
      });
    }
    const finalImageUrl = req.file ? await uploadProductImage(req.file, productSlug) : imageUrl;
    if (!finalImageUrl) {
      return res.status(400).json({
        success: false,
        message: "Either an uploaded image file or a valid imageUrl is required"
      });
    }
    const updatedMapping = await ProductImage_default.upsertByProductSlug(productSlug, finalImageUrl);
    res.status(200).json({
      success: true,
      message: "Product image associated successfully",
      data: updatedMapping
    });
  } catch (error) {
    const configurationError = error.code === "CLOUDINARY_NOT_CONFIGURED";
    res.status(configurationError ? 503 : 500).json({
      success: false,
      message: configurationError ? "Product image uploads are not configured" : "Failed to associate product image",
      error: error.message,
      code: error.code
    });
  }
});
router2.post("/sync", protect, adminOrManager, async (req, res) => {
  try {
    const { products: incomingProducts } = req.body || {};
    const [zeroPriceRows] = await query("SELECT id FROM products WHERE price = 0");
    const existingZeroPriceIds = new Set(zeroPriceRows.map((row) => String(row.id)));
    if (!Array.isArray(incomingProducts) || incomingProducts.some((product) => {
      const price = Number(product?.price);
      const stockInput = product?.stock;
      const stock = stockInput === void 0 ? null : Number(stockInput);
      const validId = typeof product?.id === "string" && product.id.trim() !== "" || typeof product?.id === "number" && Number.isFinite(product.id);
      const stockHasValidType = stockInput === void 0 || typeof stockInput === "number" || typeof stockInput === "string" && stockInput.trim() !== "";
      return !product || typeof product !== "object" || Array.isArray(product) || !validId || !String(product.name || "").trim() || !Number.isFinite(price) || price < 0 || price === 0 && !existingZeroPriceIds.has(String(product.id)) || !stockHasValidType || stock !== null && (!Number.isInteger(stock) || stock < 0) || product.isActive !== void 0 && typeof product.isActive !== "boolean" || ["seoTitle", "seoDescription", "seoKeywords"].some((field) => product[field] !== void 0 && typeof product[field] !== "string");
    })) {
      return res.status(400).json({
        success: false,
        message: "Products require an ID, a name, a non-negative price (zero is allowed only for existing products), non-negative integer stock, boolean isActive, and string SEO fields"
      });
    }
    await withCatalogWriteLock(() => syncDatabaseCatalog(incomingProducts));
    const syncedProducts = await readSharedCatalog();
    if (!writeSharedCatalog(syncedProducts)) {
      console.warn("Product catalog synced to MySQL but its JSON snapshot could not be updated");
    }
    res.status(200).json({
      success: true,
      message: "Product catalog synced successfully",
      count: incomingProducts.length,
      products: syncedProducts
    });
  } catch (error) {
    console.error("Unable to sync product catalog:", error.message);
    res.status(error.statusCode || 500).json({ success: false, message: error.statusCode ? error.message : "Failed to sync products", error: error.message });
  }
});
router2.put("/:id", protect, adminOrManager, async (req, res) => {
  try {
    const product = req.body?.product;
    const productId = String(req.params.id);
    if (!product || typeof product !== "object" || Array.isArray(product) || String(product.id) !== productId) {
      return res.status(400).json({ success: false, message: "A matching product record is required." });
    }
    const [existingRows] = await query("SELECT id, price FROM products WHERE id = ? LIMIT 1", [productId]);
    if (!existingRows.length) return res.status(404).json({ success: false, message: "Product was not found in the database." });
    const price = Number(product.price);
    const stock = product.stock === void 0 ? null : Number(product.stock);
    if (!String(product.name || "").trim() || !Number.isFinite(price) || price < 0 || price === 0 && Number(existingRows[0].price) !== 0 || stock !== null && (!Number.isInteger(stock) || stock < 0) || product.isActive !== void 0 && typeof product.isActive !== "boolean" || ["seoTitle", "seoDescription", "seoKeywords"].some((field) => product[field] !== void 0 && typeof product[field] !== "string")) {
      return res.status(400).json({ success: false, message: "Product fields contain an invalid price, stock, status, or SEO value." });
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
    if (!savedProduct) return res.status(404).json({ success: false, message: "Product was not found in the database." });
    return res.status(200).json({ success: true, product: savedProduct });
  } catch (error) {
    console.error(`Unable to save product ${req.params.id}:`, error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Failed to save product changes.",
      error: error.message
    });
  }
});
router2.get("/", optionalProtect, async (req, res) => {
  try {
    const { search, category, section, badge, limit = 50, page = 1 } = req.query;
    const imageMap = await getImageMap();
    const liveProducts = await readSharedCatalog();
    let filtered = liveProducts.filter(isCustomerVisible);
    if (category && category.toLowerCase() !== "all") {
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
        (p) => p.name && p.name.toLowerCase().includes(q) || p.sku && p.sku.toLowerCase().includes(q) || (p.categories || [p.category]).some((name) => String(name).toLowerCase().includes(q)) || p.description && p.description.toLowerCase().includes(q)
      );
    }
    const total = filtered.length;
    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const startIndex = (parsedPage - 1) * parsedLimit;
    const paginated = filtered.slice(startIndex, startIndex + parsedLimit).map((p) => ({
      ...toStorefrontProduct(p, req.authType === "customer"),
      image: imageMap[p.slug] || p.image || null
    }));
    res.status(200).json({
      success: true,
      count: paginated.length,
      total,
      page: parsedPage,
      pages: Math.ceil(total / parsedLimit),
      products: paginated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve products",
      error: error.message
    });
  }
});
router2.get("/admin", protect, adminOrManager, async (req, res) => {
  try {
    const imageMap = await getImageMap();
    const products = (await readSharedCatalog()).map((product) => ({
      ...product,
      image: imageMap[product.slug] || product.image || null
    }));
    return res.status(200).json({ success: true, count: products.length, products });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve admin products",
      error: error.message
    });
  }
});
router2.get("/:idOrSlug", optionalProtect, async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const imageMap = await getImageMap();
    const liveProducts = await readSharedCatalog();
    const product = liveProducts.find(
      (p) => String(p.id) === String(idOrSlug) || p.slug === idOrSlug || p.sku && p.sku.toLowerCase() === idOrSlug.toLowerCase()
    );
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }
    if (!isCustomerVisible(product)) {
      return res.status(404).json({
        success: false,
        message: "Product is unavailable"
      });
    }
    res.status(200).json({
      success: true,
      product: {
        ...toStorefrontProduct(product, req.authType === "customer"),
        image: imageMap[product.slug] || product.image || null
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve product",
      error: error.message
    });
  }
});
var productRoutes_default = router2;

// backend/src/routes/orderRoutes.js
var import_express3 = __toESM(require("express"), 1);
var import_jsonwebtoken4 = __toESM(require("jsonwebtoken"), 1);

// backend/src/models/Order.js
var import_crypto5 = require("crypto");
var parseItems = (items) => {
  if (Array.isArray(items)) return items;
  if (typeof items !== "string") return [];
  try {
    const parsed = JSON.parse(items);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};
var parseJson = (value, fallback = null) => {
  if (value && typeof value === "object") return value;
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};
var mapOrder = (row, includePrivateNote = true) => {
  const order = {
    ...row,
    _id: row.id,
    items: parseItems(row.items),
    totalAmount: Number(row.totalAmount),
    gstRate: row.gstRate == null ? null : Number(row.gstRate),
    payableAmount: row.payableAmount == null ? Number(row.totalAmount) : Number(row.payableAmount),
    walletUsed: Number(row.walletUsed) || 0,
    cashbackReward: Number(row.cashbackReward) || 0,
    shipmozoPackage: parseJson(row.shipmozoPackage),
    whatsappOptIn: row.whatsappOptIn === true || row.whatsappOptIn === 1 || row.whatsappOptIn === "1"
  };
  if (!includePrivateNote) delete order.privateNote;
  return order;
};
var find2 = async ({ customerEmail } = {}) => {
  const [rows] = customerEmail ? await query("SELECT * FROM orders WHERE LOWER(customerEmail) = ? ORDER BY createdAt DESC", [String(customerEmail).trim().toLowerCase()]) : await query("SELECT * FROM orders ORDER BY createdAt DESC");
  return rows.map((row) => mapOrder(row, !customerEmail));
};
var findById2 = async (id) => {
  const [rows] = await query(
    "SELECT * FROM orders WHERE id = ? OR orderId = ? LIMIT 1",
    [String(id), String(id)]
  );
  return rows[0] ? mapOrder(rows[0]) : null;
};
var findByPaymentAttemptId = async (paymentAttemptId) => {
  const [rows] = await query(
    "SELECT * FROM orders WHERE paymentAttemptId = ? LIMIT 1",
    [String(paymentAttemptId)]
  );
  return rows[0] ? mapOrder(rows[0]) : null;
};
var create2 = async (data) => {
  const id = (0, import_crypto5.randomBytes)(12).toString("hex");
  const connection = await getPool().getConnection();
  let walletUsed = 0;
  let payableAmount = Number(data.totalAmount);
  let paymentMethod = data.paymentMethod || "COD";
  try {
    await connection.beginTransaction();
    if (data.paymentAttemptId) {
      const [existingOrders] = await connection.execute(
        "SELECT * FROM orders WHERE paymentAttemptId = ? LIMIT 1",
        [String(data.paymentAttemptId)]
      );
      if (existingOrders[0]) {
        await connection.commit();
        return mapOrder(existingOrders[0]);
      }
    }
    if (data.walletUserId) {
      const [users] = await connection.execute(
        "SELECT email, cashbackBalance FROM users WHERE id = ? LIMIT 1 FOR UPDATE",
        [String(data.walletUserId)]
      );
      if (!users[0] || String(users[0].email).trim().toLowerCase() !== String(data.customerEmail).trim().toLowerCase()) {
        const error = new Error("Sign in with the same customer account email to use wallet balance.");
        error.statusCode = 403;
        throw error;
      }
      const availableBalance = Math.max(0, Number(users[0].cashbackBalance) || 0);
      walletUsed = Math.min(availableBalance, payableAmount);
      payableAmount = Math.max(0, payableAmount - walletUsed);
    }
    await connection.execute(
      `INSERT INTO orders
        (id, orderId, customerName, customerEmail, customerPhone, alternatePhone, shippingAddress,
         nearestLandmark, shippingArea, shippingState, shippingPincode,
         items, totalAmount, gstRate, payableAmount, walletUsed, cashbackReward, status, paymentMethod,
         couponApplied, trackingNumber, privateNote, whatsappOptIn, paymentStatus,
         razorpayOrderId, razorpayPaymentId, paymentAttemptId)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.orderId,
        data.customerName,
        data.customerEmail,
        data.customerPhone,
        data.alternatePhone || null,
        data.shippingAddress,
        data.nearestLandmark || null,
        data.shippingArea || null,
        data.shippingState || null,
        data.shippingPincode,
        JSON.stringify(data.items),
        Number(data.totalAmount),
        data.gstRate == null ? null : Number(data.gstRate),
        payableAmount,
        walletUsed,
        Number(data.cashbackReward) || 0,
        data.status || "Pending",
        payableAmount === 0 && walletUsed > 0 ? "Wallet" : paymentMethod,
        data.couponApplied || null,
        data.trackingNumber || null,
        data.privateNote || null,
        data.whatsappOptIn ? 1 : 0,
        data.paymentStatus || (payableAmount === 0 && walletUsed > 0 ? "Paid" : "Unpaid"),
        data.razorpayOrderId || null,
        data.razorpayPaymentId || null,
        data.paymentAttemptId || null
      ]
    );
    if (walletUsed > 0 && data.walletUserId) {
      await connection.execute(
        `UPDATE users
         SET cashbackBalance = cashbackBalance - ?, usedCashback = usedCashback + ?
         WHERE id = ?`,
        [walletUsed, walletUsed, String(data.walletUserId)]
      );
      await connection.execute(
        `INSERT INTO wallet_transactions
          (id, userId, orderId, type, amount, description)
         VALUES (?, ?, ?, 'debit', ?, ?)`,
        [
          (0, import_crypto5.randomBytes)(12).toString("hex"),
          String(data.walletUserId),
          data.orderId,
          walletUsed,
          `Wallet used for order ${data.orderId}`
        ]
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return findById2(id);
};
var updateDetails = async (id, details) => {
  await query(
    `UPDATE orders SET trackingNumber = ?, privateNote = ?
     WHERE id = ? OR orderId = ?`,
    [details.trackingNumber ?? null, details.privateNote ?? null, String(id), String(id)]
  );
  return findById2(id);
};
var updateShipmozo = async (id, details) => {
  await query(
    `UPDATE orders SET
      shipmozoOrderId = COALESCE(?, shipmozoOrderId),
      shipmozoReferenceId = COALESCE(?, shipmozoReferenceId),
      shipmozoCourier = COALESCE(?, shipmozoCourier),
      shipmozoStatus = COALESCE(?, shipmozoStatus),
      status = COALESCE(?, status),
      trackingNumber = COALESCE(?, trackingNumber),
      shipmozoPackage = COALESCE(?, shipmozoPackage)
     WHERE id = ? OR orderId = ?`,
    [
      details.orderId ?? null,
      details.referenceId ?? null,
      details.courier ?? null,
      details.status ?? null,
      details.orderStatus ?? null,
      details.trackingNumber ?? null,
      details.package ? JSON.stringify(details.package) : null,
      String(id),
      String(id)
    ]
  );
  return findById2(id);
};
var markWhatsappSent = async (id, messageId) => {
  await query(
    "UPDATE orders SET whatsappLastMessageId = ?, whatsappLastSentAt = CURRENT_TIMESTAMP WHERE id = ? OR orderId = ?",
    [messageId || null, String(id), String(id)]
  );
  return findById2(id);
};
var upsertMany = async (orders) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const savedOrders = [];
    for (const order of orders) {
      await connection.execute(
        `INSERT INTO orders
          (id, orderId, customerName, customerEmail, customerPhone, alternatePhone, shippingAddress,
           nearestLandmark, shippingArea, shippingState, shippingPincode,
           items, totalAmount, status, paymentMethod, couponApplied, trackingNumber, privateNote, whatsappOptIn)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           customerName = VALUES(customerName),
           customerEmail = VALUES(customerEmail),
           customerPhone = VALUES(customerPhone),
           alternatePhone = VALUES(alternatePhone),
           shippingAddress = VALUES(shippingAddress),
           nearestLandmark = VALUES(nearestLandmark),
           shippingArea = VALUES(shippingArea),
           shippingState = VALUES(shippingState),
           shippingPincode = VALUES(shippingPincode),
           items = VALUES(items),
           totalAmount = VALUES(totalAmount),
           status = VALUES(status),
           paymentMethod = VALUES(paymentMethod),
           couponApplied = VALUES(couponApplied),
           trackingNumber = VALUES(trackingNumber),
           privateNote = VALUES(privateNote),
           whatsappOptIn = VALUES(whatsappOptIn)`,
        [
          (0, import_crypto5.randomBytes)(12).toString("hex"),
          order.orderId,
          order.customerName,
          order.customerEmail,
          order.customerPhone,
          order.alternatePhone || null,
          order.shippingAddress,
          order.nearestLandmark || null,
          order.shippingArea || null,
          order.shippingState || null,
          order.shippingPincode || "",
          JSON.stringify(order.items),
          Number(order.totalAmount),
          order.status || "Pending",
          order.paymentMethod || "COD",
          order.couponApplied || null,
          order.trackingNumber || null,
          order.privateNote || null,
          order.whatsappOptIn ? 1 : 0
        ]
      );
      const [rows] = await connection.execute(
        "SELECT * FROM orders WHERE orderId = ? LIMIT 1",
        [order.orderId]
      );
      savedOrders.push(mapOrder(rows[0]));
    }
    await connection.commit();
    return savedOrders;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
var updateStatus = async (id, status) => {
  await query(
    "UPDATE orders SET status = ? WHERE id = ? OR orderId = ?",
    [status, String(id), String(id)]
  );
  return findById2(id);
};
var updatePaymentStatus = async (paymentAttemptId, paymentStatus, razorpayPaymentId) => {
  await query(
    `UPDATE orders
     SET paymentStatus = ?, razorpayPaymentId = COALESCE(?, razorpayPaymentId)
     WHERE paymentAttemptId = ?`,
    [paymentStatus, razorpayPaymentId || null, String(paymentAttemptId)]
  );
  return findByPaymentAttemptId(paymentAttemptId);
};
var deleteById = async (id) => {
  const [result] = await query(
    "DELETE FROM orders WHERE id = ? OR orderId = ?",
    [String(id), String(id)]
  );
  return result.affectedRows > 0;
};
var Order_default = {
  find: find2,
  findById: findById2,
  findByPaymentAttemptId,
  create: create2,
  updateStatus,
  updatePaymentStatus,
  updateDetails,
  updateShipmozo,
  markWhatsappSent,
  upsertMany,
  deleteById
};

// backend/src/models/Wallet.js
var import_crypto6 = require("crypto");
var mapTransaction = (row) => ({
  ...row,
  amount: Number(row.amount) || 0
});
var getCashbackPerDeliveredOrder = async () => {
  const [rows] = await query("SELECT state FROM admin_state WHERE id = 1 LIMIT 1");
  if (!rows.length) return 0;
  const state = typeof rows[0].state === "string" ? JSON.parse(rows[0].state) : rows[0].state;
  const amount = Number(state?.storeSettings?.cashbackPerDeliveredOrder);
  return Number.isFinite(amount) && amount > 0 && amount <= 1e6 ? amount : 0;
};
var getWalletSummary = async (userId) => {
  const [users] = await query(
    "SELECT cashbackBalance, usedCashback FROM users WHERE id = ? LIMIT 1",
    [String(userId)]
  );
  if (!users[0]) return null;
  const [totals] = await query(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'credit' THEN amount ELSE 0 END), 0) AS totalEarned,
       COALESCE(SUM(CASE WHEN type = 'debit' THEN amount ELSE 0 END), 0) AS totalDebited
     FROM wallet_transactions WHERE userId = ?`,
    [String(userId)]
  );
  const [transactions] = await query(
    `SELECT id, orderId, type, amount, description, createdAt
     FROM wallet_transactions WHERE userId = ?
     ORDER BY createdAt DESC LIMIT 100`,
    [String(userId)]
  );
  return {
    balance: Number(users[0].cashbackBalance) || 0,
    usedCashback: Number(users[0].usedCashback) || 0,
    totalEarned: Number(totals[0]?.totalEarned) || 0,
    totalDebited: Number(totals[0]?.totalDebited) || 0,
    transactions: transactions.map(mapTransaction)
  };
};
var creditDeliveredOrder = async ({ orderId, customerEmail, amount }) => {
  const reward = Number(amount);
  if (!orderId || !customerEmail || !Number.isFinite(reward) || reward <= 0) return false;
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [users] = await connection.execute(
      "SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1 FOR UPDATE",
      [String(customerEmail).trim().toLowerCase()]
    );
    if (!users[0]) {
      await connection.commit();
      return false;
    }
    const [result] = await connection.execute(
      `INSERT IGNORE INTO wallet_transactions
        (id, userId, orderId, type, amount, description)
       VALUES (?, ?, ?, 'credit', ?, ?)`,
      [
        (0, import_crypto6.randomBytes)(12).toString("hex"),
        users[0].id,
        String(orderId),
        reward,
        `Cashback for delivered order ${orderId}`
      ]
    );
    if (result.affectedRows) {
      await connection.execute(
        "UPDATE users SET cashbackBalance = cashbackBalance + ? WHERE id = ?",
        [reward, users[0].id]
      );
    }
    await connection.commit();
    return result.affectedRows > 0;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
var creditEligibleDeliveredOrders = async (userId, email) => {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const [orders] = await query(
    `SELECT o.orderId, o.customerEmail, o.cashbackReward
     FROM orders o
     WHERE LOWER(o.customerEmail) = ? AND o.status = 'Delivered' AND o.cashbackReward > 0
       AND NOT EXISTS (
         SELECT 1 FROM wallet_transactions wt
         WHERE wt.orderId = o.orderId AND wt.type = 'credit'
       )
     ORDER BY o.createdAt`,
    [normalizedEmail]
  );
  for (const order of orders) {
    await creditDeliveredOrder({
      orderId: order.orderId,
      customerEmail: order.customerEmail,
      amount: order.cashbackReward
    });
  }
  return getWalletSummary(userId);
};
var adjustWalletBalance = async (userId, amount, note = "Admin wallet adjustment") => {
  const adjustment = Number(amount);
  if (!Number.isFinite(adjustment) || adjustment === 0) {
    const error = new Error("Adjustment amount must be a non-zero number");
    error.statusCode = 400;
    throw error;
  }
  const type = adjustment > 0 ? "credit" : "debit";
  const absoluteAmount = Math.abs(adjustment);
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [users] = await connection.execute(
      "SELECT cashbackBalance FROM users WHERE id = ? LIMIT 1 FOR UPDATE",
      [String(userId)]
    );
    if (!users[0]) {
      const error = new Error("Customer not found");
      error.statusCode = 404;
      throw error;
    }
    const currentBalance = Number(users[0].cashbackBalance) || 0;
    if (type === "debit" && currentBalance < absoluteAmount) {
      const error = new Error("Adjustment cannot exceed the available wallet balance");
      error.statusCode = 400;
      throw error;
    }
    await connection.execute(
      `UPDATE users
       SET cashbackBalance = cashbackBalance + ?,
           usedCashback = usedCashback + ?
       WHERE id = ?`,
      [adjustment, type === "debit" ? absoluteAmount : 0, String(userId)]
    );
    await connection.execute(
      `INSERT INTO wallet_transactions
        (id, userId, orderId, type, amount, description)
       VALUES (?, ?, NULL, ?, ?, ?)`,
      [
        (0, import_crypto6.randomBytes)(12).toString("hex"),
        String(userId),
        type,
        absoluteAmount,
        String(note).trim().slice(0, 255) || "Admin wallet adjustment"
      ]
    );
    const [updatedUsers] = await connection.execute(
      "SELECT id, name, email, cashbackBalance FROM users WHERE id = ? LIMIT 1",
      [String(userId)]
    );
    await connection.commit();
    return {
      user: {
        _id: updatedUsers[0].id,
        name: updatedUsers[0].name,
        email: updatedUsers[0].email,
        cashbackBalance: Number(updatedUsers[0].cashbackBalance) || 0
      }
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
var getRecentWalletTransactions = async (limit = 100) => {
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 100, 1), 250);
  const [rows] = await query(
    `SELECT wt.id, wt.orderId, wt.type, wt.amount, wt.description, wt.createdAt,
            u.name AS customerName, u.email AS customerEmail
     FROM wallet_transactions wt
     JOIN users u ON u.id = wt.userId
     ORDER BY wt.createdAt DESC LIMIT ?`,
    [safeLimit]
  );
  return rows.map(mapTransaction);
};
var Wallet_default = {
  getCashbackPerDeliveredOrder,
  getWalletSummary,
  creditDeliveredOrder,
  creditEligibleDeliveredOrders,
  adjustWalletBalance,
  getRecentWalletTransactions
};

// backend/src/utils/gst.js
var normalizeGstRate = (value) => {
  const rate = Number(value);
  return Number.isFinite(rate) && rate >= 0 && rate <= 100 ? rate : 18;
};
var calculateTaxAmount = (taxableAmount, rate) => Math.round(Number(taxableAmount) * normalizeGstRate(rate) / 100);

// backend/src/routes/orderRoutes.js
var router3 = import_express3.default.Router();
var protectAdminRoute = async (req, res, next) => {
  return protect(req, res, () => {
    adminOrManager(req, res, next);
  });
};
var calculateVerifiedOrder = async ({ items, couponApplied, submittedTotal }) => {
  const products = await getOrderableProducts();
  const [stateRows] = await query("SELECT state FROM admin_state WHERE id = 1 LIMIT 1");
  const state = stateRows.length ? typeof stateRows[0].state === "string" ? JSON.parse(stateRows[0].state) : stateRows[0].state : {};
  const gstRate = normalizeGstRate(state?.storeSettings?.gstRate ?? 18);
  const verifiedItems = items.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      const error = new Error(`Cart item ${index + 1} is invalid.`);
      error.statusCode = 400;
      throw error;
    }
    const slug = String(item.productSlug || "");
    const product = products.find((entry) => entry.slug === slug || String(entry.id) === slug);
    const qty = Number(item.qty);
    if (!product || !Number.isInteger(qty) || qty < 1 || qty > 1e3) {
      const error = new Error(`Cart item ${index + 1} is unavailable. Refresh your cart and try again.`);
      error.statusCode = 400;
      throw error;
    }
    if (Number(product.stock) <= 0) {
      const error = new Error(`${product.name} is currently out of stock. Submit a restock request instead.`);
      error.statusCode = 409;
      throw error;
    }
    return {
      productSlug: product.slug,
      name: product.name,
      sku: product.sku || "N/A",
      qty,
      price: getWholesalePrice(product)
    };
  });
  const subtotal = verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  let discount = 0;
  if (couponApplied) {
    const coupon = (Array.isArray(state?.coupons) ? state.coupons : []).find((entry) => String(entry?.code || "").trim().toUpperCase() === String(couponApplied).trim().toUpperCase());
    const minPurchase = Number(coupon?.minPurchase) || 0;
    const maxUsage = coupon?.maxUsage === void 0 || coupon?.maxUsage === null || coupon.maxUsage === "" ? null : Number(coupon.maxUsage);
    const usageCount = Number(coupon?.usageCount ?? 0);
    const discountAmount = Number(coupon?.discountAmount);
    const active = String(coupon?.status || "").toLowerCase() === "active";
    const invalidUsageLimit = maxUsage !== null && (!Number.isInteger(maxUsage) || maxUsage < 0 || !Number.isInteger(usageCount) || usageCount < 0);
    if (!coupon || !active || subtotal < minPurchase || invalidUsageLimit || maxUsage !== null && usageCount >= maxUsage || !Number.isFinite(discountAmount) || discountAmount <= 0 || !["percentage", "flat"].includes(String(coupon.discountType || "").toLowerCase())) {
      const error = new Error("The applied coupon is no longer valid. Reapply it before checkout.");
      error.statusCode = 400;
      throw error;
    }
    discount = Math.min(
      subtotal,
      String(coupon.discountType).toLowerCase() === "percentage" ? Math.round(subtotal * discountAmount / 100) : discountAmount
    );
  }
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const expectedTotal = discountedSubtotal + calculateTaxAmount(discountedSubtotal, gstRate);
  if (Math.abs(expectedTotal - Number(submittedTotal)) > 0.02) {
    const error = new Error("Cart prices changed. Refresh your cart and review the total before paying.");
    error.statusCode = 409;
    throw error;
  }
  return { items: verifiedItems, totalAmount: expectedTotal, gstRate };
};
router3.get("/my-orders", protect, customerOnly, async (req, res) => {
  try {
    const email = req.user.email;
    const orders = await Order_default.find({ customerEmail: email });
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.status(200).json({
      success: true,
      orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch your orders.",
      error: error.message
    });
  }
});
router3.post("/", protect, customerOnly, async (req, res) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      alternatePhone = "",
      shippingAddress,
      nearestLandmark = "",
      shippingArea,
      shippingState,
      shippingPincode,
      items,
      totalAmount,
      paymentMethod,
      couponApplied,
      whatsappOptIn = false,
      useWallet = false
    } = req.body;
    if (String(req.user.email || "").trim().toLowerCase() !== String(customerEmail || "").trim().toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: "Use the email address linked to your signed-in customer account."
      });
    }
    const phoneDigits = String(customerPhone || "").replace(/\D/g, "");
    const alternatePhoneDigits = String(alternatePhone || "").replace(/\D/g, "");
    if (!String(customerName || "").trim() || !String(customerEmail || "").trim() || phoneDigits.length < 10 || phoneDigits.length > 15 || alternatePhoneDigits && (alternatePhoneDigits.length < 10 || alternatePhoneDigits.length > 15) || !String(shippingAddress || "").trim() || !/^\d{6}$/.test(String(shippingPincode || "").trim()) || !String(shippingArea || "").trim() || String(shippingArea).length > 150 || !String(shippingState || "").trim() || String(shippingState).length > 100 || String(nearestLandmark || "").length > 255 || !Array.isArray(items) || items.length === 0 || items.length > 100 || typeof whatsappOptIn !== "boolean" || typeof useWallet !== "boolean" || !Number.isFinite(Number(totalAmount)) || Number(totalAmount) <= 0 || couponApplied !== void 0 && couponApplied !== null && (typeof couponApplied !== "string" || couponApplied.length > 128)) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid checkout fields."
      });
    }
    const verified = await calculateVerifiedOrder({
      items,
      couponApplied,
      submittedTotal: totalAmount
    });
    const orderItems = verified.items;
    const orderTotal = verified.totalAmount;
    let walletUserId = null;
    const cashbackReward = await Wallet_default.getCashbackPerDeliveredOrder();
    if (useWallet) {
      if (req.authType !== "customer") {
        return res.status(401).json({
          success: false,
          message: "Sign in to your customer account to use wallet balance."
        });
      }
      if (String(req.user.email).trim().toLowerCase() !== String(customerEmail).trim().toLowerCase()) {
        return res.status(403).json({
          success: false,
          message: "Use the same email address as your signed-in account to redeem wallet balance."
        });
      }
      walletUserId = req.user.id;
    }
    const orderId = `JIT-${Math.floor(1e4 + Math.random() * 9e4)}`;
    const newOrder = await Order_default.create({
      orderId,
      customerName,
      customerEmail: String(req.user.email).trim().toLowerCase(),
      customerPhone,
      alternatePhone: String(alternatePhone || "").trim() || null,
      shippingAddress: String(shippingAddress).trim(),
      nearestLandmark: String(nearestLandmark || "").trim() || null,
      shippingArea: String(shippingArea).trim(),
      shippingState: String(shippingState).trim(),
      shippingPincode: String(shippingPincode).trim(),
      items: orderItems,
      totalAmount: orderTotal,
      gstRate: verified.gstRate,
      paymentMethod: paymentMethod || "COD",
      couponApplied: couponApplied ? couponApplied.trim().toUpperCase() : null,
      whatsappOptIn,
      walletUserId,
      cashbackReward,
      status: "Pending"
    });
    res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order: newOrder
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to place order. Please try again.",
      error: error.message
    });
  }
});
router3.get("/", protectAdminRoute, async (req, res) => {
  try {
    const orders = await Order_default.find({});
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.status(200).json({
      success: true,
      orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch orders.",
      error: error.message
    });
  }
});
router3.post("/import", protectAdminRoute, async (req, res) => {
  const input = req.body?.orders;
  if (!Array.isArray(input) || input.length === 0 || input.length > 1e3) {
    return res.status(400).json({
      success: false,
      message: "orders must be a non-empty array of at most 1000 records"
    });
  }
  const allowedStatuses2 = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled", "Returned"];
  const orders = [];
  for (let index = 0; index < input.length; index += 1) {
    const row = input[index];
    const orderId = row?.orderId ?? row?.order_id;
    const totalAmount = Number(row?.totalAmount ?? row?.total_amount);
    if (!row || typeof row !== "object" || Array.isArray(row) || !String(orderId || "").trim() || String(orderId).length > 64 || !Array.isArray(row.items) || !Number.isFinite(totalAmount) || totalAmount < 0 || row.status !== void 0 && !allowedStatuses2.includes(row.status) || row.couponApplied !== void 0 && row.couponApplied !== null && (typeof row.couponApplied !== "string" || row.couponApplied.length > 128) || (row.shippingPincode ?? row.shipping_pincode) && !/^\d{6}$/.test(String(row.shippingPincode ?? row.shipping_pincode)) || row.trackingNumber !== void 0 && typeof row.trackingNumber !== "string" || row.privateNote !== void 0 && typeof row.privateNote !== "string") {
      return res.status(400).json({
        success: false,
        message: `orders[${index}] has invalid required fields`
      });
    }
    orders.push({
      orderId: String(orderId).trim(),
      customerName: String(row.customerName ?? row.customer_name ?? ""),
      customerEmail: String(row.customerEmail ?? row.customer_email ?? "").trim().toLowerCase(),
      customerPhone: String(row.customerPhone ?? row.customer_phone ?? ""),
      alternatePhone: String(row.alternatePhone ?? row.alternate_phone ?? "") || null,
      shippingAddress: String(row.shippingAddress ?? row.shipping_address ?? ""),
      nearestLandmark: String(row.nearestLandmark ?? row.nearest_landmark ?? "") || null,
      shippingArea: String(row.shippingArea ?? row.shipping_area ?? ""),
      shippingState: String(row.shippingState ?? row.shipping_state ?? ""),
      shippingPincode: String(row.shippingPincode ?? row.shipping_pincode ?? ""),
      items: row.items,
      totalAmount,
      status: row.status || "Pending",
      paymentMethod: String(row.paymentMethod ?? row.payment_method ?? "COD"),
      couponApplied: row.couponApplied ?? row.coupon_applied ?? null,
      trackingNumber: row.trackingNumber || null,
      privateNote: row.privateNote || null
    });
  }
  try {
    const savedOrders = await Order_default.upsertMany(orders);
    return res.status(200).json({ success: true, count: savedOrders.length, orders: savedOrders });
  } catch (error) {
    const conflict = error.code === "ER_DUP_ENTRY";
    return res.status(conflict ? 409 : 500).json({
      success: false,
      message: conflict ? "One or more order IDs conflict with existing records" : "Failed to import orders",
      error: error.message
    });
  }
});
router3.put("/:id/details", protectAdminRoute, async (req, res) => {
  const { trackingNumber, privateNote } = req.body || {};
  if (trackingNumber !== void 0 && trackingNumber !== null && (typeof trackingNumber !== "string" || trackingNumber.length > 128) || privateNote !== void 0 && privateNote !== null && typeof privateNote !== "string" || trackingNumber === void 0 && privateNote === void 0) {
    return res.status(400).json({
      success: false,
      message: "Provide trackingNumber (up to 128 characters) and/or privateNote"
    });
  }
  try {
    const existing = await Order_default.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Order not found." });
    const order = await Order_default.updateDetails(req.params.id, {
      trackingNumber: trackingNumber === void 0 ? existing.trackingNumber : trackingNumber,
      privateNote: privateNote === void 0 ? existing.privateNote : privateNote
    });
    return res.status(200).json({ success: true, message: "Order details updated successfully.", order });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update order details.",
      error: error.message
    });
  }
});
router3.put("/:id/status", protectAdminRoute, async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses2 = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled", "Returned"];
    if (!status || !allowedStatuses2.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses2.join(", ")}`
      });
    }
    const order = await Order_default.updateStatus(req.params.id, status);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }
    if (status === "Delivered") {
      await Wallet_default.creditDeliveredOrder({
        orderId: order.orderId,
        customerEmail: order.customerEmail,
        amount: order.cashbackReward
      });
    }
    res.status(200).json({
      success: true,
      message: "Order status updated successfully.",
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update order status.",
      error: error.message
    });
  }
});
router3.delete("/:id", protectAdminRoute, async (req, res) => {
  try {
    const order = await Order_default.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }
    await Order_default.deleteById(req.params.id);
    res.status(200).json({
      success: true,
      message: "Order cancelled and deleted successfully."
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete order.",
      error: error.message
    });
  }
});
router3.post("/invoice/email", protectAdminRoute, async (req, res) => {
  try {
    const { to, customerName, invoiceNumber, totalAmount, invoiceTotal, walletUsed, items } = req.body;
    const walletApplied = Math.max(0, Number(walletUsed) || 0);
    const orderTotal = Math.max(0, Number(invoiceTotal) || Number(totalAmount) + walletApplied);
    if (!to) {
      return res.status(400).json({
        success: false,
        message: "Recipient email address is required"
      });
    }
    const { sendEmail: sendEmail2 } = await Promise.resolve().then(() => (init_emailService(), emailService_exports));
    const itemsListHtml = Array.isArray(items) ? items.map((it) => `<li>${it.name || it.description} - Qty: ${it.quantity || it.qty || 1} - \u20B9${it.total || it.price}</li>`).join("") : "";
    const emailResult = await sendEmail2({
      to,
      subject: `IT SAATHI - Tax Invoice #${invoiceNumber || "INV"}`,
      text: `Hello ${customerName || "Customer"},

Please find details for Tax Invoice #${invoiceNumber || "INV"}. Order total: \u20B9${orderTotal}.${walletApplied > 0 ? ` Wallet applied: \u20B9${walletApplied}.` : ""} Final amount due: \u20B9${totalAmount}.

Thank you for choosing IT SAATHI.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0066cc;">IT SAATHI - Tax Invoice</h2>
          <p>Hello <strong>${customerName || "Customer"}</strong>,</p>
          <p>Your invoice <strong>#${invoiceNumber || "INV"}</strong> has been processed.</p>
          <p><strong>Order total:</strong> \u20B9${orderTotal}</p>
          ${walletApplied > 0 ? `<p><strong>Wallet applied:</strong> -\u20B9${walletApplied}</p>` : ""}
          <p><strong>Final amount due:</strong> \u20B9${totalAmount}</p>
          ${itemsListHtml ? `<ul>${itemsListHtml}</ul>` : ""}
          <p>Thank you for partnering with IT SAATHI!</p>
        </div>
      `
    });
    if (emailResult?.disabled) {
      return res.status(410).json({
        success: false,
        message: "Email system is currently inactive."
      });
    }
    if (emailResult?.error) {
      return res.status(500).json({
        success: false,
        message: "Failed to send invoice email",
        error: emailResult.error
      });
    }
    res.status(200).json({
      success: true,
      message: `Tax invoice emailed to ${to} successfully`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to send invoice email",
      error: error.message
    });
  }
});
var orderRoutes_default = router3;

// backend/src/routes/invoiceRoutes.js
var import_express4 = __toESM(require("express"), 1);

// backend/src/models/Invoice.js
var import_crypto7 = require("crypto");
var mapInvoice = (row) => {
  let data = {};
  try {
    data = typeof row.data === "string" ? JSON.parse(row.data) : row.data || {};
  } catch {
    data = {};
  }
  return {
    ...data,
    id: row.id,
    _id: row.id,
    invoiceNumber: row.invoiceNumber,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
};
var findAll2 = async () => {
  const [rows] = await query("SELECT * FROM saved_invoices ORDER BY updatedAt DESC");
  return rows.map(mapInvoice);
};
var findById3 = async (id) => {
  const [rows] = await query(
    "SELECT * FROM saved_invoices WHERE id = ? OR invoiceNumber = ? LIMIT 1",
    [String(id), String(id)]
  );
  return rows[0] ? mapInvoice(rows[0]) : null;
};
var upsert = async (data) => {
  const existing = await findById3(data.invoiceNumber);
  const id = existing?._id || (0, import_crypto7.randomBytes)(12).toString("hex");
  await query(
    `INSERT INTO saved_invoices (id, invoiceNumber, status, data)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE status = VALUES(status), data = VALUES(data)`,
    [id, data.invoiceNumber, data.status || "saved", JSON.stringify(data)]
  );
  return findById3(data.invoiceNumber);
};
var upsertMany2 = async (invoices) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const savedInvoices = [];
    for (const invoice of invoices) {
      await connection.execute(
        `INSERT INTO saved_invoices (id, invoiceNumber, status, data)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), data = VALUES(data)`,
        [
          (0, import_crypto7.randomBytes)(12).toString("hex"),
          invoice.invoiceNumber,
          invoice.status || "saved",
          JSON.stringify(invoice)
        ]
      );
      const [rows] = await connection.execute(
        "SELECT * FROM saved_invoices WHERE invoiceNumber = ? LIMIT 1",
        [invoice.invoiceNumber]
      );
      savedInvoices.push(mapInvoice(rows[0]));
    }
    await connection.commit();
    return savedInvoices;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
var updateById2 = async (id, data) => {
  const existing = await findById3(id);
  if (!existing) return null;
  await query(
    "UPDATE saved_invoices SET invoiceNumber = ?, status = ?, data = ? WHERE id = ?",
    [data.invoiceNumber, data.status || "saved", JSON.stringify(data), existing._id]
  );
  return findById3(existing._id);
};
var deleteById2 = async (id) => {
  const [result] = await query(
    "DELETE FROM saved_invoices WHERE id = ? OR invoiceNumber = ?",
    [String(id), String(id)]
  );
  return result.affectedRows > 0;
};
var Invoice_default = { findAll: findAll2, findById: findById3, upsert, upsertMany: upsertMany2, updateById: updateById2, deleteById: deleteById2 };

// backend/src/routes/invoiceRoutes.js
var router4 = import_express4.default.Router();
var admin = [protect, adminOrManager];
var invoicePayload = (body2) => body2 && body2.invoice && typeof body2.invoice === "object" && !Array.isArray(body2.invoice) ? body2.invoice : body2;
var validInvoiceNumber = (value) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= 128;
var validStatus = (value) => value === void 0 || ["draft", "saved"].includes(value);
var validateInvoice = (invoice, index = null) => {
  const prefix = index === null ? "" : `invoices[${index}]: `;
  if (!invoice || typeof invoice !== "object" || Array.isArray(invoice) || !validInvoiceNumber(invoice.invoiceNumber)) {
    return `${prefix}a valid invoiceNumber is required`;
  }
  if (!validStatus(invoice.status)) return `${prefix}status must be draft or saved`;
  return null;
};
router4.get("/", ...admin, async (req, res) => {
  try {
    const invoices = await Invoice_default.findAll();
    return res.status(200).json({ success: true, invoices });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve saved invoices",
      error: error.message
    });
  }
});
router4.post("/", ...admin, async (req, res) => {
  const invoice = invoicePayload(req.body);
  const validationError = validateInvoice(invoice);
  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError
    });
  }
  try {
    const savedInvoice = await Invoice_default.upsert({
      ...invoice,
      invoiceNumber: invoice.invoiceNumber.trim(),
      status: invoice.status || "saved"
    });
    return res.status(200).json({ success: true, invoice: savedInvoice });
  } catch (error) {
    return res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
      success: false,
      message: "Failed to save invoice",
      error: error.message
    });
  }
});
router4.post("/import", ...admin, async (req, res) => {
  const input = req.body?.invoices;
  if (!Array.isArray(input) || input.length === 0 || input.length > 500) {
    return res.status(400).json({
      success: false,
      message: "invoices must be a non-empty array of at most 500 records"
    });
  }
  for (let index = 0; index < input.length; index += 1) {
    const validationError = validateInvoice(input[index], index);
    if (validationError) return res.status(400).json({ success: false, message: validationError });
  }
  try {
    const invoices = await Invoice_default.upsertMany(input.map((invoice) => ({
      ...invoice,
      invoiceNumber: invoice.invoiceNumber.trim(),
      status: invoice.status || "saved"
    })));
    return res.status(200).json({ success: true, count: invoices.length, invoices });
  } catch (error) {
    return res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
      success: false,
      message: "Failed to import invoices",
      error: error.message
    });
  }
});
router4.put("/:id", ...admin, async (req, res) => {
  const invoice = invoicePayload(req.body);
  if (!invoice || typeof invoice !== "object" || Array.isArray(invoice)) {
    return res.status(400).json({ success: false, message: "Invoice data must be an object" });
  }
  try {
    const existing = await Invoice_default.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Saved invoice not found" });
    const updatedData = {
      ...existing,
      ...invoice,
      invoiceNumber: invoice.invoiceNumber === void 0 ? existing.invoiceNumber : invoice.invoiceNumber,
      status: invoice.status === void 0 ? existing.status : invoice.status
    };
    const validationError = validateInvoice(updatedData);
    if (validationError) return res.status(400).json({ success: false, message: validationError });
    updatedData.invoiceNumber = updatedData.invoiceNumber.trim();
    const updatedInvoice = await Invoice_default.updateById(req.params.id, updatedData);
    return res.status(200).json({ success: true, invoice: updatedInvoice });
  } catch (error) {
    return res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
      success: false,
      message: "Failed to update invoice",
      error: error.message
    });
  }
});
router4.delete("/:id", ...admin, async (req, res) => {
  try {
    const deleted = await Invoice_default.deleteById(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Saved invoice not found" });
    return res.status(200).json({ success: true, message: "Saved invoice deleted successfully" });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete invoice",
      error: error.message
    });
  }
});
var invoiceRoutes_default = router4;

// backend/src/routes/couponRoutes.js
var import_express5 = __toESM(require("express"), 1);
var router5 = import_express5.default.Router();
router5.post("/validate", async (req, res) => {
  const code = typeof req.body?.code === "string" ? req.body.code.trim().toUpperCase() : "";
  const purchaseAmount = Number(
    req.body?.cartTotal ?? req.body?.subtotal ?? req.body?.purchaseAmount ?? req.body?.amount
  );
  if (!code || code.length > 128 || !Number.isFinite(purchaseAmount) || purchaseAmount < 0) {
    return res.status(400).json({
      success: false,
      valid: false,
      message: "Provide a coupon code and a non-negative cartTotal"
    });
  }
  try {
    const [rows] = await query("SELECT state FROM admin_state WHERE id = 1 LIMIT 1");
    if (!rows.length) {
      return res.status(200).json({ success: true, valid: false, message: "Coupon not found" });
    }
    const state = typeof rows[0].state === "string" ? JSON.parse(rows[0].state) : rows[0].state;
    const coupons = Array.isArray(state?.coupons) ? state.coupons : [];
    const coupon = coupons.find((item) => String(item?.code || "").trim().toUpperCase() === code);
    if (!coupon) {
      return res.status(200).json({ success: true, valid: false, message: "Coupon not found" });
    }
    if (String(coupon.status || "").toLowerCase() !== "active") {
      return res.status(200).json({ success: true, valid: false, message: "Coupon is inactive" });
    }
    const minPurchase = Number(coupon.minPurchase || 0);
    const maxUsage = coupon.maxUsage === void 0 || coupon.maxUsage === null || coupon.maxUsage === "" ? null : Number(coupon.maxUsage);
    const usageCount = Number(coupon.usageCount || 0);
    const discountAmount = Number(coupon.discountAmount);
    const discountType = String(coupon.discountType || "").toLowerCase();
    if (!Number.isFinite(minPurchase) || minPurchase < 0 || maxUsage !== null && (!Number.isInteger(maxUsage) || maxUsage < 0) || !Number.isInteger(usageCount) || usageCount < 0 || !Number.isFinite(discountAmount) || discountAmount <= 0 || !["percentage", "flat"].includes(discountType)) {
      return res.status(200).json({ success: true, valid: false, message: "Coupon configuration is invalid" });
    }
    if (purchaseAmount < minPurchase) {
      return res.status(200).json({
        success: true,
        valid: false,
        message: `Minimum purchase of ${minPurchase} is required`,
        minPurchase
      });
    }
    if (maxUsage !== null && usageCount >= maxUsage) {
      return res.status(200).json({ success: true, valid: false, message: "Coupon usage limit has been reached" });
    }
    const result = {
      code: String(coupon.code).trim().toUpperCase(),
      discountType,
      discountAmount,
      minPurchase,
      maxUsage,
      usageCount,
      status: coupon.status
    };
    return res.status(200).json({
      success: true,
      valid: true,
      coupon: result,
      discountType,
      discountAmount
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      valid: false,
      message: "Failed to validate coupon",
      error: error.message
    });
  }
});
var couponRoutes_default = router5;

// backend/src/routes/storeRoutes.js
var import_express6 = __toESM(require("express"), 1);
var router6 = import_express6.default.Router();
router6.get("/content", async (req, res) => {
  try {
    const [rows] = await query("SELECT state FROM admin_state WHERE id = 1 LIMIT 1");
    const storedState = rows.length ? typeof rows[0].state === "string" ? JSON.parse(rows[0].state) : rows[0].state : {};
    const state = storedState && typeof storedState === "object" ? storedState : {};
    const activeItems = (items) => (Array.isArray(items) ? items : []).filter((item) => item && typeof item === "object" && (!item.status || String(item.status).toLowerCase() === "active"));
    const publishedPosts = (items) => (Array.isArray(items) ? items : []).filter((item) => item && typeof item === "object" && (!item.status || ["active", "published"].includes(String(item.status).toLowerCase())));
    const validInstagramUrl = (value) => {
      try {
        const url = new URL(String(value || ""));
        return ["instagram.com", "www.instagram.com"].includes(url.hostname.toLowerCase()) ? `https://www.instagram.com${url.pathname.replace(/\/+$/, "")}` : "";
      } catch {
        return "";
      }
    };
    const storeSettings = state.storeSettings && typeof state.storeSettings === "object" ? state.storeSettings : {};
    return res.status(200).json({
      success: true,
      content: {
        banners: activeItems(state.banners),
        blogs: publishedPosts(state.blogs),
        brands: activeItems(state.brands),
        categories: activeItems(state.categories),
        faqs: activeItems(state.faqs),
        testimonials: (Array.isArray(state.testimonials) ? state.testimonials : []).filter(
          (item) => item && typeof item === "object" && String(item.status || "").toLowerCase() === "approved"
        ),
        instagram: {
          profileUrl: validInstagramUrl(storeSettings.instagramProfileUrl),
          postUrls: (Array.isArray(storeSettings.instagramPostUrls) ? storeSettings.instagramPostUrls : []).map(validInstagramUrl).filter((url) => url && /\/(p|reel|tv)\//i.test(new URL(url).pathname))
        },
        settings: {
          storeName: String(storeSettings.storeName || "IT SAATHI"),
          gstRate: Number(storeSettings.gstRate ?? 18),
          storePhone: String(storeSettings.storePhone || ""),
          storeEmail: String(storeSettings.storeEmail || ""),
          whatsappNumber: String(storeSettings.whatsappNumber || storeSettings.storePhone || ""),
          supportHours: String(storeSettings.supportHours || ""),
          storeAddress: String(storeSettings.storeAddress || ""),
          storeGstin: String(storeSettings.storeGstin || ""),
          currencySymbol: String(storeSettings.currencySymbol || "\u20B9"),
          freeShippingMinimum: Number(storeSettings.freeShippingMinimum ?? 0),
          codEnabled: storeSettings.codEnabled !== false,
          showOutOfStock: storeSettings.showOutOfStock !== false,
          maintenanceMode: Boolean(storeSettings.maintenanceMode),
          announcementText: String(storeSettings.announcementText || ""),
          metaTitle: String(storeSettings.metaTitle || ""),
          metaDescription: String(storeSettings.metaDescription || ""),
          facebookUrl: String(storeSettings.facebookUrl || ""),
          youtubeUrl: String(storeSettings.youtubeUrl || "")
        }
      }
    });
  } catch (error) {
    console.error("Unable to load public store content:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load store content"
    });
  }
});
var storeRoutes_default = router6;

// backend/src/routes/enquiryRoutes.js
var import_express7 = __toESM(require("express"), 1);

// backend/src/models/Enquiry.js
var import_crypto8 = require("crypto");
var mapEnquiry = (row) => ({
  ...row,
  _id: row.id,
  needCallback: Boolean(row.needCallback),
  bulkPricing: Boolean(row.bulkPricing)
});
var find3 = async () => {
  const [rows] = await query("SELECT * FROM enquiries ORDER BY createdAt DESC");
  return rows.map(mapEnquiry);
};
var findById4 = async (id) => {
  const [rows] = await query(
    "SELECT * FROM enquiries WHERE id = ? OR enquiryId = ? LIMIT 1",
    [String(id), String(id)]
  );
  return rows[0] ? mapEnquiry(rows[0]) : null;
};
var create3 = async (data) => {
  const id = (0, import_crypto8.randomBytes)(12).toString("hex");
  await query(
    `INSERT INTO enquiries
      (id, enquiryId, name, email, phone, city, subject, inquiryType, message,
       needCallback, bulkPricing, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.enquiryId,
      data.name,
      data.email,
      data.phone,
      data.city || "",
      data.subject || "General Inquiry",
      data.inquiryType || "Product Inquiry",
      data.message,
      data.needCallback ? 1 : 0,
      data.bulkPricing ? 1 : 0,
      data.status || "New"
    ]
  );
  return findById4(id);
};
var upsertMany3 = async (enquiries) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const savedEnquiries = [];
    for (const enquiry of enquiries) {
      await connection.execute(
        `INSERT INTO enquiries
          (id, enquiryId, name, email, phone, city, subject, inquiryType, message,
           needCallback, bulkPricing, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           email = VALUES(email),
           phone = VALUES(phone),
           city = VALUES(city),
           subject = VALUES(subject),
           inquiryType = VALUES(inquiryType),
           message = VALUES(message),
           needCallback = VALUES(needCallback),
           bulkPricing = VALUES(bulkPricing),
           status = VALUES(status)`,
        [
          (0, import_crypto8.randomBytes)(12).toString("hex"),
          enquiry.enquiryId,
          enquiry.name,
          enquiry.email,
          enquiry.phone,
          enquiry.city,
          enquiry.subject,
          enquiry.inquiryType,
          enquiry.message,
          enquiry.needCallback ? 1 : 0,
          enquiry.bulkPricing ? 1 : 0,
          enquiry.status
        ]
      );
      const [rows] = await connection.execute(
        "SELECT * FROM enquiries WHERE enquiryId = ? LIMIT 1",
        [enquiry.enquiryId]
      );
      savedEnquiries.push(mapEnquiry(rows[0]));
    }
    await connection.commit();
    return savedEnquiries;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
var updateStatus2 = async (id, status) => {
  await query(
    "UPDATE enquiries SET status = ? WHERE id = ? OR enquiryId = ?",
    [status, String(id), String(id)]
  );
  return findById4(id);
};
var deleteById3 = async (id) => {
  const [result] = await query(
    "DELETE FROM enquiries WHERE id = ? OR enquiryId = ?",
    [String(id), String(id)]
  );
  return result.affectedRows > 0;
};
var Enquiry_default = { find: find3, findById: findById4, create: create3, upsertMany: upsertMany3, updateStatus: updateStatus2, deleteById: deleteById3 };

// backend/src/routes/enquiryRoutes.js
var router7 = import_express7.default.Router();
var protectAdminRoute2 = async (req, res, next) => {
  return protect(req, res, () => {
    adminOrManager(req, res, next);
  });
};
router7.post("/import", protectAdminRoute2, async (req, res) => {
  const input = req.body?.enquiries;
  if (!Array.isArray(input) || input.length === 0 || input.length > 1e3) {
    return res.status(400).json({
      success: false,
      message: "enquiries must be a non-empty array of at most 1000 records"
    });
  }
  const allowedStatuses2 = ["New", "In Progress", "Contacted", "Resolved", "Closed"];
  const enquiries = [];
  for (let index = 0; index < input.length; index += 1) {
    const row = input[index];
    if (!row || typeof row !== "object" || Array.isArray(row) || !String(row.enquiryId || "").trim() || String(row.enquiryId).length > 64 || row.status !== void 0 && !allowedStatuses2.includes(row.status)) {
      return res.status(400).json({
        success: false,
        message: `enquiries[${index}] requires an enquiryId and a valid status`
      });
    }
    enquiries.push({
      enquiryId: String(row.enquiryId).trim(),
      name: String(row.name || ""),
      email: String(row.email || ""),
      phone: String(row.phone || ""),
      city: String(row.city || ""),
      subject: String(row.subject || "General Inquiry"),
      inquiryType: String(row.inquiryType || "Product Inquiry"),
      message: String(row.message || ""),
      needCallback: row.needCallback === true,
      bulkPricing: row.bulkPricing === true,
      status: row.status || "New"
    });
  }
  try {
    const savedEnquiries = await Enquiry_default.upsertMany(enquiries);
    return res.status(200).json({
      success: true,
      count: savedEnquiries.length,
      enquiries: savedEnquiries
    });
  } catch (error) {
    return res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
      success: false,
      message: "Failed to import enquiries",
      error: error.message
    });
  }
});
router7.post("/", async (req, res) => {
  try {
    const { name, email, phone, city, subject, inquiryType, message, needCallback, bulkPricing } = req.body;
    if (!name || !email || !phone || !message) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email, phone number, and message."
      });
    }
    const enquiryId = `ENQ-${Math.floor(1e4 + Math.random() * 9e4)}`;
    const newEnquiry = await Enquiry_default.create({
      enquiryId,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      city: city ? city.trim() : "",
      subject: subject ? subject.trim() : `${inquiryType || "General"} for IT SAATHI`,
      inquiryType: inquiryType || "Product Inquiry",
      message: message.trim(),
      needCallback: !!needCallback,
      bulkPricing: !!bulkPricing,
      status: "New"
    });
    return res.status(201).json({
      success: true,
      message: "Your inquiry has been submitted successfully! The IT SAATHI team will contact you shortly.",
      enquiry: newEnquiry
    });
  } catch (error) {
    console.error("Error submitting enquiry:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit inquiry. Please try again or reach out to us at 8006033345.",
      error: error.message
    });
  }
});
router7.get("/", protectAdminRoute2, async (req, res) => {
  try {
    const enquiries = await Enquiry_default.find({});
    enquiries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.status(200).json({
      success: true,
      enquiries
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch enquiries.",
      error: error.message
    });
  }
});
router7.put("/:id/status", protectAdminRoute2, async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses2 = ["New", "In Progress", "Contacted", "Resolved", "Closed"];
    if (!status || !allowedStatuses2.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses2.join(", ")}`
      });
    }
    const enquiry = await Enquiry_default.updateStatus(req.params.id, status);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Enquiry not found."
      });
    }
    return res.status(200).json({
      success: true,
      message: "Enquiry status updated successfully.",
      enquiry
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update enquiry status.",
      error: error.message
    });
  }
});
router7.delete("/:id", protectAdminRoute2, async (req, res) => {
  try {
    const enquiry = await Enquiry_default.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Enquiry not found."
      });
    }
    await Enquiry_default.deleteById(req.params.id);
    return res.status(200).json({
      success: true,
      message: "Enquiry deleted successfully."
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete enquiry.",
      error: error.message
    });
  }
});
var enquiryRoutes_default = router7;

// backend/src/routes/adminStateRoutes.js
var import_express8 = __toESM(require("express"), 1);
var import_fs3 = __toESM(require("fs"), 1);
var import_path3 = __toESM(require("path"), 1);
var router8 = import_express8.default.Router();
var findProjectRoot = () => {
  let directory = process.cwd();
  while (directory !== import_path3.default.dirname(directory)) {
    if (import_fs3.default.existsSync(import_path3.default.join(directory, "backend", "src", "server.js"))) return directory;
    directory = import_path3.default.dirname(directory);
  }
  return process.cwd();
};
var stateFilePath = import_path3.default.join(findProjectRoot(), "backend", "uploads", "admin_state.json");
var defaultState = {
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
  storeSettings: {}
};
var ensureStateFile = () => {
  const directory = import_path3.default.dirname(stateFilePath);
  import_fs3.default.mkdirSync(directory, { recursive: true });
  if (!import_fs3.default.existsSync(stateFilePath)) {
    import_fs3.default.writeFileSync(stateFilePath, JSON.stringify(defaultState, null, 2), "utf8");
  }
};
var readState = () => {
  try {
    ensureStateFile();
    const parsed = JSON.parse(import_fs3.default.readFileSync(stateFilePath, "utf8"));
    return { ...defaultState, ...parsed && typeof parsed === "object" ? parsed : {} };
  } catch (error) {
    console.warn("Unable to read admin state file:", error.message);
    return defaultState;
  }
};
var writeState = (nextState) => {
  ensureStateFile();
  const temporaryPath = `${stateFilePath}.${process.pid}.${Date.now()}.tmp`;
  import_fs3.default.writeFileSync(temporaryPath, JSON.stringify(nextState, null, 2), "utf8");
  import_fs3.default.renameSync(temporaryPath, stateFilePath);
};
router8.use(protect, adminOrManager);
router8.get("/", async (req, res) => {
  try {
    const [rows] = await query("SELECT state FROM admin_state WHERE id = 1 LIMIT 1");
    if (rows.length) {
      const state2 = typeof rows[0].state === "string" ? JSON.parse(rows[0].state) : rows[0].state;
      try {
        writeState(state2);
      } catch (error) {
        console.warn("Unable to update admin state snapshot:", error.message);
      }
      return res.status(200).json({ success: true, state: state2 });
    }
    const state = readState();
    await query("INSERT INTO admin_state (id, state) VALUES (1, ?)", [JSON.stringify(state)]);
    return res.status(200).json({ success: true, state });
  } catch (error) {
    console.error("Unable to load admin state:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load admin state" });
  }
});
router8.put("/", async (req, res) => {
  const incomingState = req.body?.state;
  if (!incomingState || typeof incomingState !== "object" || Array.isArray(incomingState)) {
    return res.status(400).json({ success: false, message: "A valid admin state object is required" });
  }
  try {
    const nextState = { ...defaultState, ...incomingState, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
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
      console.warn("Unable to update admin state snapshot:", error.message);
    }
    return res.status(200).json({ success: true, state: nextState });
  } catch (error) {
    console.error("Unable to write admin state file:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to save admin state",
      code: error.code || "ADMIN_STATE_SAVE_FAILED"
    });
  }
});
var adminStateRoutes_default = router8;

// backend/src/routes/shipmozoRoutes.js
var import_express9 = __toESM(require("express"), 1);

// backend/src/services/integrationCredentialStore.js
var import_crypto9 = require("crypto");
var encryptionKey = () => {
  const configuredKey = process.env.INTEGRATION_ENCRYPTION_KEY;
  if (!configuredKey || configuredKey.length < 32) {
    const error = new Error("Set INTEGRATION_ENCRYPTION_KEY to a random value of at least 32 characters");
    error.statusCode = 503;
    throw error;
  }
  return (0, import_crypto9.createHash)("sha256").update(configuredKey).digest();
};
var encrypt = (value) => {
  const iv = (0, import_crypto9.randomBytes)(12);
  const cipher = (0, import_crypto9.createCipheriv)("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return { ciphertext: ciphertext.toString("base64"), iv: iv.toString("hex"), authTag: cipher.getAuthTag().toString("hex") };
};
var decrypt = (record) => {
  const decipher = (0, import_crypto9.createDecipheriv)("aes-256-gcm", encryptionKey(), Buffer.from(record.credentialIv, "hex"));
  decipher.setAuthTag(Buffer.from(record.credentialAuthTag, "hex"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(record.credentialCiphertext, "base64")),
    decipher.final()
  ]).toString("utf8");
  return JSON.parse(plaintext);
};
var getIntegrationRecord = async (provider) => {
  const [rows] = await query("SELECT * FROM integration_credentials WHERE provider = ? LIMIT 1", [provider]);
  if (!rows[0]) return null;
  return {
    credentials: decrypt(rows[0]),
    settings: typeof rows[0].settings === "string" ? JSON.parse(rows[0].settings) : rows[0].settings || {}
  };
};
var saveIntegrationRecord = async (provider, credentials, settings = {}) => {
  const encrypted = encrypt(credentials);
  await query(
    `INSERT INTO integration_credentials
      (provider, credentialCiphertext, credentialIv, credentialAuthTag, settings)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE credentialCiphertext = VALUES(credentialCiphertext),
       credentialIv = VALUES(credentialIv), credentialAuthTag = VALUES(credentialAuthTag),
       settings = VALUES(settings)`,
    [provider, encrypted.ciphertext, encrypted.iv, encrypted.authTag, JSON.stringify(settings)]
  );
};
var updateIntegrationSettings = async (provider, settings) => {
  await query("UPDATE integration_credentials SET settings = ? WHERE provider = ?", [JSON.stringify(settings), provider]);
};
var deleteIntegrationRecord = async (provider) => {
  await query("DELETE FROM integration_credentials WHERE provider = ?", [provider]);
};

// backend/src/services/shipmozoService.js
var PROVIDER = "shipmozo";
var BASE_URL = "https://shipping-api.com/app/api/v1";
var getShipmozoRecord = () => getIntegrationRecord(PROVIDER);
var saveShipmozoConnection = async (credentials, settings = {}) => {
  return saveIntegrationRecord(PROVIDER, credentials, settings);
};
var updateShipmozoSettings = (settings) => updateIntegrationSettings(PROVIDER, settings);
var disconnectShipmozo = () => deleteIntegrationRecord(PROVIDER);
var shipmozoRequest = async (credentials, endpoint, { method = "GET", body: body2, queryParams } = {}) => {
  const url = new URL(`${BASE_URL}/${endpoint.replace(/^\/+/, "")}`);
  Object.entries(queryParams || {}).forEach(([key, value]) => {
    if (value !== void 0 && value !== null && value !== "") url.searchParams.set(key, String(value));
  });
  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "public-key": credentials.publicKey,
      "private-key": credentials.privateKey
    },
    ...body2 === void 0 ? {} : { body: JSON.stringify(body2) },
    signal: AbortSignal.timeout(3e4)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || String(payload?.result) === "0") {
    const error = new Error(payload?.message || `Shipmozo request failed (${response.status})`);
    error.statusCode = response.status >= 400 && response.status < 500 ? 400 : 502;
    throw error;
  }
  return payload;
};
var shipmozoData = (payload) => payload?.data ?? payload;

// backend/src/routes/shipmozoRoutes.js
var router9 = import_express9.default.Router();
router9.use(protect, adminOrManager);
var respondError = (res, error) => res.status(error.statusCode || 502).json({
  success: false,
  message: error.message || "Shipmozo request failed"
});
var requireConnection = async () => {
  const record = await getShipmozoRecord();
  if (!record) {
    const error = new Error("Connect Shipmozo in Integration Apps first");
    error.statusCode = 400;
    throw error;
  }
  return record;
};
var itemData = (payload) => {
  const data = shipmozoData(payload);
  return Array.isArray(data) ? data[0] || {} : data || {};
};
var storeOrderStatusFromTracking = (status) => {
  const value = String(status || "").toLowerCase();
  if (value.includes("deliver")) return "Delivered";
  if (value.includes("cancel")) return "Cancelled";
  if (value.includes("return") || value.includes("rto")) return "Returned";
  if (["shipped", "picked", "dispatch", "transit", "manifest", "out for delivery"].some((word) => value.includes(word))) return "Shipped";
  return null;
};
router9.get("/status", async (_req, res) => {
  try {
    const record = await getShipmozoRecord();
    return res.status(200).json({
      success: true,
      connected: Boolean(record),
      defaultWarehouseId: record?.settings?.defaultWarehouseId || ""
    });
  } catch (error) {
    return respondError(res, error);
  }
});
router9.post("/connect", async (req, res) => {
  try {
    const publicKey = String(req.body?.publicKey || "").trim();
    const privateKey = String(req.body?.privateKey || "").trim();
    if (!publicKey || !privateKey) {
      return res.status(400).json({ success: false, message: "Public key and private key are required" });
    }
    const credentials = { publicKey, privateKey };
    await shipmozoRequest(credentials, "info");
    const warehouses = shipmozoData(await shipmozoRequest(credentials, "get-warehouses"));
    const availableWarehouses = Array.isArray(warehouses) ? warehouses : warehouses?.warehouses || [];
    const selectedWarehouse = String(req.body?.defaultWarehouseId || availableWarehouses.find((warehouse) => String(warehouse.default).toLowerCase() === "yes")?.id || availableWarehouses[0]?.id || "");
    await saveShipmozoConnection(credentials, { defaultWarehouseId: selectedWarehouse });
    return res.status(200).json({
      success: true,
      connected: true,
      defaultWarehouseId: selectedWarehouse,
      warehouses: availableWarehouses
    });
  } catch (error) {
    return respondError(res, error);
  }
});
router9.get("/warehouses", async (_req, res) => {
  try {
    const record = await requireConnection();
    const payload = await shipmozoRequest(record.credentials, "get-warehouses");
    const warehouses = shipmozoData(payload);
    return res.status(200).json({ success: true, warehouses: Array.isArray(warehouses) ? warehouses : warehouses?.warehouses || [] });
  } catch (error) {
    return respondError(res, error);
  }
});
router9.put("/settings", async (req, res) => {
  try {
    const record = await requireConnection();
    const defaultWarehouseId = String(req.body?.defaultWarehouseId || "").trim();
    if (!defaultWarehouseId) return res.status(400).json({ success: false, message: "Choose a pickup warehouse" });
    await updateShipmozoSettings({ ...record.settings, defaultWarehouseId });
    return res.status(200).json({ success: true, defaultWarehouseId });
  } catch (error) {
    return respondError(res, error);
  }
});
router9.delete("/connection", async (_req, res) => {
  try {
    await disconnectShipmozo();
    return res.status(200).json({ success: true, connected: false });
  } catch (error) {
    return respondError(res, error);
  }
});
router9.post("/orders/:orderId/push", async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order_default.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (order.shipmozoReferenceId) return res.status(409).json({ success: false, message: "This order has already been pushed to Shipmozo" });
    const { city, state, weight, length, width, height } = req.body || {};
    const numbers = [weight, length, width, height].map(Number);
    if (!String(city || "").trim() || !String(state || "").trim() || !/^\d{6}$/.test(String(order.shippingPincode || "")) || numbers.some((value) => !Number.isFinite(value) || value <= 0)) {
      return res.status(400).json({
        success: false,
        message: "Enter consignee city and state plus positive package weight (grams) and dimensions (cm). A valid 6-digit delivery pincode is also required."
      });
    }
    const warehouseId = String(record.settings?.defaultWarehouseId || "").trim();
    if (!warehouseId) return res.status(400).json({ success: false, message: "Choose a default pickup warehouse in Integration Apps" });
    const packageInfo = {
      city: String(city).trim(),
      state: String(state).trim(),
      weight: numbers[0],
      length: numbers[1],
      width: numbers[2],
      height: numbers[3],
      warehouseId
    };
    const orderDate = new Date(order.createdAt || Date.now()).toISOString().slice(0, 10);
    const payload = await shipmozoRequest(record.credentials, "push-order", {
      method: "POST",
      body: {
        order_id: order.orderId,
        order_date: orderDate,
        consignee_name: order.customerName,
        consignee_phone: String(order.customerPhone || "").replace(/\D/g, ""),
        consignee_email: order.customerEmail,
        consignee_address_line_one: [
          order.shippingAddress,
          order.nearestLandmark && `Landmark: ${order.nearestLandmark}`,
          order.shippingArea
        ].filter(Boolean).join(", "),
        consignee_pin_code: order.shippingPincode,
        consignee_city: packageInfo.city,
        consignee_state: packageInfo.state,
        product_detail: (order.items || []).map((item) => ({
          name: String(item.name || item.description || "Product"),
          sku_number: String(item.sku || item.productSlug || order.orderId),
          quantity: Number(item.qty || item.quantity || 1),
          unit_price: Number(item.price || item.unit_price || 0)
        })),
        payment_type: String(order.paymentMethod || "").toLowerCase() === "cod" ? "COD" : "PREPAID",
        ...String(order.paymentMethod || "").toLowerCase() === "cod" ? { cod_amount: String(order.totalAmount) } : {},
        order_amount: Number(order.totalAmount),
        weight: packageInfo.weight,
        length: packageInfo.length,
        width: packageInfo.width,
        height: packageInfo.height,
        warehouse_id: warehouseId,
        type_of_package: "SPS",
        shipment_type: "FORWARD"
      }
    });
    const result = itemData(payload);
    const referenceId = result.reference_id || result.order_id;
    const updatedOrder = await Order_default.updateShipmozo(order._id, {
      orderId: String(result.order_id || order.orderId),
      referenceId: String(referenceId || ""),
      status: "Order pushed",
      package: packageInfo
    });
    return res.status(200).json({ success: true, order: updatedOrder, shipmozo: result });
  } catch (error) {
    return respondError(res, error);
  }
});
router9.post("/orders/:orderId/auto-assign", async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order_default.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (!order.shipmozoReferenceId) return res.status(400).json({ success: false, message: "Push this order to Shipmozo first" });
    const result = itemData(await shipmozoRequest(record.credentials, "auto-assign-order", {
      method: "POST",
      body: { order_id: order.shipmozoOrderId || order.orderId }
    }));
    const updatedOrder = await Order_default.updateShipmozo(order._id, {
      referenceId: result.reference_id,
      courier: result.courier_company || result.courier_company_service || null,
      trackingNumber: result.awb_number || null,
      status: result.awb_number ? "Courier assigned" : "Courier assignment requested",
      orderStatus: result.awb_number ? "Shipped" : null
    });
    return res.status(200).json({ success: true, order: updatedOrder, shipmozo: result });
  } catch (error) {
    return respondError(res, error);
  }
});
router9.post("/orders/:orderId/schedule-pickup", async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order_default.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (!order.shipmozoReferenceId) return res.status(400).json({ success: false, message: "Push this order to Shipmozo first" });
    const result = itemData(await shipmozoRequest(record.credentials, "schedule-pickup", {
      method: "POST",
      body: { order_id: order.shipmozoOrderId || order.orderId }
    }));
    const updatedOrder = await Order_default.updateShipmozo(order._id, {
      courier: result.courier || null,
      trackingNumber: result.awb_number || null,
      status: result.awb_number ? "Pickup scheduled" : "Pickup requested",
      orderStatus: result.awb_number ? "Shipped" : null
    });
    return res.status(200).json({ success: true, order: updatedOrder, shipmozo: result });
  } catch (error) {
    return respondError(res, error);
  }
});
router9.post("/orders/:orderId/track", async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order_default.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (!order.trackingNumber) return res.status(400).json({ success: false, message: "This shipment does not have an AWB yet" });
    const result = itemData(await shipmozoRequest(record.credentials, "track-order", {
      queryParams: { awb_number: order.trackingNumber }
    }));
    const updatedOrder = await Order_default.updateShipmozo(order._id, {
      courier: result.courier || null,
      status: result.current_status || order.shipmozoStatus,
      orderStatus: storeOrderStatusFromTracking(result.current_status)
    });
    if (updatedOrder?.status === "Delivered") {
      await Wallet_default.creditDeliveredOrder({
        orderId: updatedOrder.orderId,
        customerEmail: updatedOrder.customerEmail,
        amount: updatedOrder.cashbackReward
      });
    }
    return res.status(200).json({ success: true, order: updatedOrder, tracking: result });
  } catch (error) {
    return respondError(res, error);
  }
});
router9.get("/orders/:orderId/label", async (req, res) => {
  try {
    const record = await requireConnection();
    const order = await Order_default.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (!order.trackingNumber) return res.status(400).json({ success: false, message: "This shipment does not have an AWB yet" });
    const result = itemData(await shipmozoRequest(record.credentials, `get-order-label/${encodeURIComponent(order.trackingNumber)}`));
    return res.status(200).json({ success: true, label: result.label || result.label_data || null });
  } catch (error) {
    return respondError(res, error);
  }
});
var shipmozoRoutes_default = router9;

// backend/src/routes/aisensyRoutes.js
var import_express10 = __toESM(require("express"), 1);

// backend/src/services/aisensyService.js
var API_URL = "https://backend.aisensy.com/campaign/t1/api/v2";
var sendAiSensyTemplate = async ({ apiKey, campaignName, destination, userName, templateParams }) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apiKey,
      campaignName,
      destination,
      userName,
      source: "IT SAATHI Admin",
      media: {},
      templateParams,
      tags: [],
      attributes: {},
      buttons: [],
      carouselCards: [],
      location: {},
      paramsFallbackValue: {}
    }),
    signal: AbortSignal.timeout(2e4)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result?.success === false || result?.success === "false") {
    const error = new Error(result?.errorMessage || result?.message || `AiSensy request failed (${response.status})`);
    error.statusCode = response.status >= 400 && response.status < 500 ? 400 : 502;
    error.aisTraceId = result?.aisTraceId;
    throw error;
  }
  return result;
};

// backend/src/routes/aisensyRoutes.js
var PROVIDER2 = "aisensy";
var router10 = import_express10.default.Router();
router10.use(protect, adminOrManager);
var respondError2 = (res, error) => res.status(error.statusCode || 502).json({
  success: false,
  message: error.message || "AiSensy request failed",
  ...error.aisTraceId ? { aisTraceId: error.aisTraceId } : {}
});
router10.get("/config", async (_req, res) => {
  try {
    const record = await getIntegrationRecord(PROVIDER2);
    return res.status(200).json({
      success: true,
      connected: Boolean(record?.credentials?.apiKey),
      campaignName: record?.settings?.campaignName || "",
      keyConfigured: Boolean(record?.credentials?.apiKey)
    });
  } catch (error) {
    return respondError2(res, error);
  }
});
router10.post("/config", async (req, res) => {
  try {
    const current = await getIntegrationRecord(PROVIDER2);
    const apiKey = String(req.body?.apiKey || current?.credentials?.apiKey || "").trim();
    const campaignName = String(req.body?.campaignName || "").trim();
    if (!apiKey) return res.status(400).json({ success: false, message: "AiSensy API Campaign key is required" });
    if (!campaignName || campaignName.length > 128 || campaignName.includes("/")) {
      return res.status(400).json({ success: false, message: "Enter the exact live API campaign name from AiSensy (without /)" });
    }
    await saveIntegrationRecord(PROVIDER2, { apiKey }, { campaignName });
    return res.status(200).json({ success: true, connected: true, campaignName });
  } catch (error) {
    return respondError2(res, error);
  }
});
router10.delete("/config", async (_req, res) => {
  try {
    await deleteIntegrationRecord(PROVIDER2);
    return res.status(200).json({ success: true, connected: false });
  } catch (error) {
    return respondError2(res, error);
  }
});
router10.post("/orders/:orderId/send", async (req, res) => {
  try {
    const record = await getIntegrationRecord(PROVIDER2);
    if (!record?.credentials?.apiKey) {
      return res.status(400).json({ success: false, message: "Configure AiSensy in Admin Panel \u2192 Integration Apps first" });
    }
    const order = await Order_default.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (!order.whatsappOptIn) {
      return res.status(403).json({ success: false, message: "This customer did not opt in to WhatsApp order updates at checkout" });
    }
    const templateParams = req.body?.templateParams ?? [];
    if (!Array.isArray(templateParams) || templateParams.length > 20 || templateParams.some((value) => typeof value !== "string")) {
      return res.status(400).json({ success: false, message: "Template parameters must be an array of up to 20 strings" });
    }
    const campaignName = String(req.body?.campaignName || record.settings?.campaignName || "").trim();
    if (!campaignName || campaignName.includes("/")) {
      return res.status(400).json({ success: false, message: "Configure the exact live AiSensy campaign name first" });
    }
    let phone = String(order.customerPhone || "").replace(/\D/g, "");
    if (phone.startsWith("0")) phone = phone.slice(1);
    if (phone.length === 10) phone = `91${phone}`;
    if (phone.length < 11 || phone.length > 15) {
      return res.status(400).json({ success: false, message: "Customer phone number must include a valid country code" });
    }
    const result = await sendAiSensyTemplate({
      apiKey: record.credentials.apiKey,
      campaignName,
      destination: `+${phone}`,
      userName: String(order.customerName || "Customer").slice(0, 256),
      templateParams
    });
    const updatedOrder = await markWhatsappSent(order._id, result.submitted_message_id || null);
    return res.status(200).json({
      success: true,
      queued: true,
      submittedMessageId: result.submitted_message_id || null,
      order: updatedOrder,
      message: "AiSensy accepted the message request. This confirms it was queued, not delivered."
    });
  } catch (error) {
    return respondError2(res, error);
  }
});
var aisensyRoutes_default = router10;

// backend/src/routes/paymentRoutes.js
var import_express11 = __toESM(require("express"), 1);
var import_crypto11 = require("crypto");

// backend/src/services/razorpayPaymentService.js
var import_crypto10 = require("crypto");
var import_razorpay = __toESM(require("razorpay"), 1);
var verifyHmacSignature = (payload, signature, secret) => {
  if (typeof payload !== "string" || typeof signature !== "string" || !secret) return false;
  const expected = (0, import_crypto10.createHmac)("sha256", secret).update(payload).digest("hex");
  const received = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  return received.length === expectedBuffer.length && (0, import_crypto10.timingSafeEqual)(received, expectedBuffer);
};
var getRazorpayClient = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    const error = new Error("Razorpay credentials are not configured on the server.");
    error.statusCode = 503;
    throw error;
  }
  return new import_razorpay.default({ key_id: keyId, key_secret: keySecret });
};
var getRazorpayConfiguration = () => ({
  configured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  keyId: process.env.RAZORPAY_KEY_ID || "",
  mode: process.env.RAZORPAY_KEY_ID?.startsWith("rzp_live_") ? "live" : "test"
});

// backend/src/routes/paymentRoutes.js
var router11 = import_express11.default.Router();
var protectAdminRoute3 = (req, res, next) => protect(req, res, () => adminOrManager(req, res, next));
var protectAdminOnlyRoute = (req, res, next) => protect(req, res, () => adminOnly(req, res, next));
var parseJson2 = (value, fallback = null) => {
  if (value && typeof value === "object") return value;
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};
var getGatewayStatus = async () => {
  const [rows] = await query("SELECT enabled FROM payment_gateway_settings WHERE id = 1 LIMIT 1");
  const configuration = getRazorpayConfiguration();
  const enabled = rows[0]?.enabled === true || rows[0]?.enabled === 1 || rows[0]?.enabled === "1";
  return {
    ...configuration,
    enabled: enabled && configuration.configured,
    configured: configuration.configured
  };
};
var addPaymentEvent = async ({ transactionId = null, eventType, source, details = {}, providerEventId = null }) => {
  try {
    await query(
      `INSERT INTO payment_events
        (id, transactionId, providerEventId, eventType, source, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        (0, import_crypto11.randomBytes)(12).toString("hex"),
        transactionId,
        providerEventId,
        eventType,
        source,
        JSON.stringify(details)
      ]
    );
    return true;
  } catch (error) {
    if (providerEventId && error.code === "ER_DUP_ENTRY") return false;
    throw error;
  }
};
var findTransaction = async (razorpayOrderId) => {
  const [rows] = await query(
    "SELECT * FROM payment_transactions WHERE razorpayOrderId = ? LIMIT 1",
    [String(razorpayOrderId)]
  );
  if (!rows[0]) return null;
  return { ...rows[0], checkoutData: parseJson2(rows[0].checkoutData, {}) };
};
var setFailedPayment = async (transaction, payment, source, providerEventId = null) => {
  const errorCode = String(payment.error_code || payment.error_reason || "").slice(0, 128) || null;
  const errorDescription = String(payment.error_description || payment.error_reason || "Payment failed").slice(0, 2e3);
  await query(
    `UPDATE payment_transactions
     SET status = 'failed', razorpayPaymentId = ?, errorCode = ?, errorDescription = ?
     WHERE id = ? AND status <> 'captured'`,
    [payment.id || null, errorCode, errorDescription, transaction.id]
  );
  await addPaymentEvent({
    transactionId: transaction.id,
    eventType: "payment.failed",
    source,
    providerEventId,
    details: {
      paymentId: payment.id || null,
      code: errorCode,
      description: errorDescription,
      amount: Number(payment.amount) / 100
    }
  });
};
var matchesTransaction = (transaction, payment) => payment && payment.order_id === transaction.razorpayOrderId && Number(payment.amount) === Math.round(Number(transaction.amount) * 100) && payment.currency === transaction.currency;
var recordSuccessfulPayment = async (transaction, payment, source, providerEventId = null) => {
  const paidStatus = payment.status === "captured" ? "Paid" : "Authorized";
  const currentOrder = await Order_default.findByPaymentAttemptId(transaction.id);
  let order = currentOrder;
  if (!order) {
    const checkout = transaction.checkoutData;
    try {
      order = await Order_default.create({
        ...checkout,
        orderId: `JIT-${transaction.id.slice(0, 10).toUpperCase()}`,
        totalAmount: Number(transaction.amount),
        paymentMethod: "Razorpay",
        paymentStatus: paidStatus,
        razorpayOrderId: transaction.razorpayOrderId,
        razorpayPaymentId: payment.id,
        paymentAttemptId: transaction.id,
        status: "Pending"
      });
    } catch (error) {
      if (error.code !== "ER_DUP_ENTRY") throw error;
      order = await Order_default.findByPaymentAttemptId(transaction.id);
      if (!order) throw error;
    }
  }
  if (payment.status === "captured" && order.paymentStatus !== "Paid") {
    order = await Order_default.updatePaymentStatus(transaction.id, "Paid", payment.id);
  }
  await query(
    `UPDATE payment_transactions
     SET orderId = ?, razorpayPaymentId = ?,
         status = IF(status = 'captured', status, ?),
         errorCode = NULL, errorDescription = NULL
     WHERE id = ?`,
    [
      order.orderId,
      payment.id,
      payment.status === "captured" ? "captured" : "authorized",
      transaction.id
    ]
  );
  await addPaymentEvent({
    transactionId: transaction.id,
    eventType: payment.status === "captured" ? "payment.captured" : "payment.authorized",
    source,
    providerEventId,
    details: {
      paymentId: payment.id,
      orderId: order.orderId,
      amount: Number(payment.amount) / 100,
      method: payment.method || null,
      status: payment.status
    }
  });
  return order;
};
var validatePayment = (transaction, payment) => matchesTransaction(transaction, payment) && ["authorized", "captured"].includes(payment.status);
router11.get("/config", async (req, res) => {
  try {
    const status = await getGatewayStatus();
    return res.status(200).json({
      success: true,
      enabled: status.enabled,
      keyId: status.enabled ? status.keyId : "",
      currency: "INR"
    });
  } catch (error) {
    console.error("Unable to read Razorpay configuration:", error.message);
    return res.status(503).json({ success: false, message: "Payment configuration is temporarily unavailable." });
  }
});
router11.post("/checkout", protect, customerOnly, async (req, res) => {
  try {
    const status = await getGatewayStatus();
    if (!status.enabled) {
      return res.status(503).json({ success: false, message: "Razorpay is not currently enabled." });
    }
    const body2 = req.body || {};
    if (String(req.user.email || "").trim().toLowerCase() !== String(body2.customerEmail || "").trim().toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: "Use the email address linked to your signed-in customer account."
      });
    }
    const phoneDigits = String(body2.customerPhone || "").replace(/\D/g, "");
    const alternatePhoneDigits = String(body2.alternatePhone || "").replace(/\D/g, "");
    if (!String(body2.customerName || "").trim() || !String(body2.customerEmail || "").trim() || phoneDigits.length < 10 || phoneDigits.length > 15 || alternatePhoneDigits && (alternatePhoneDigits.length < 10 || alternatePhoneDigits.length > 15) || !String(body2.shippingAddress || "").trim() || !/^\d{6}$/.test(String(body2.shippingPincode || "").trim()) || !String(body2.shippingArea || "").trim() || String(body2.shippingArea).length > 150 || !String(body2.shippingState || "").trim() || String(body2.shippingState).length > 100 || String(body2.nearestLandmark || "").length > 255 || !Array.isArray(body2.items) || body2.items.length === 0 || body2.items.length > 100 || body2.whatsappOptIn !== void 0 && typeof body2.whatsappOptIn !== "boolean" || body2.useWallet !== void 0 && typeof body2.useWallet !== "boolean" || body2.useWallet === true || !Number.isFinite(Number(body2.totalAmount)) || Number(body2.totalAmount) <= 0 || body2.couponApplied !== void 0 && body2.couponApplied !== null && (typeof body2.couponApplied !== "string" || body2.couponApplied.length > 128)) {
      return res.status(400).json({
        success: false,
        message: body2.useWallet ? "Turn off wallet redemption to use Razorpay. Wallet redemption remains available with COD and UPI." : "Please provide valid checkout fields."
      });
    }
    const verified = await calculateVerifiedOrder({
      items: body2.items,
      couponApplied: body2.couponApplied,
      submittedTotal: body2.totalAmount
    });
    const totalAmount = Math.round(verified.totalAmount * 100) / 100;
    const transactionId = (0, import_crypto11.randomBytes)(16).toString("hex");
    const razorpay = getRazorpayClient();
    const providerOrder = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: "INR",
      receipt: transactionId,
      notes: { paymentAttemptId: transactionId }
    });
    const checkoutData = {
      customerName: String(body2.customerName).trim(),
      customerEmail: String(req.user.email).trim().toLowerCase(),
      customerPhone: String(body2.customerPhone).trim(),
      alternatePhone: String(body2.alternatePhone || "").trim() || null,
      shippingAddress: String(body2.shippingAddress).trim(),
      nearestLandmark: String(body2.nearestLandmark || "").trim() || null,
      shippingArea: String(body2.shippingArea).trim(),
      shippingState: String(body2.shippingState).trim(),
      shippingPincode: String(body2.shippingPincode).trim(),
      items: verified.items,
      totalAmount,
      gstRate: verified.gstRate,
      paymentMethod: "Razorpay",
      couponApplied: body2.couponApplied ? body2.couponApplied.trim().toUpperCase() : null,
      whatsappOptIn: body2.whatsappOptIn === true
    };
    await query(
      `INSERT INTO payment_transactions
        (id, razorpayOrderId, customerName, customerEmail, amount, currency, status, checkoutData)
       VALUES (?, ?, ?, ?, ?, ?, 'created', ?)`,
      [
        transactionId,
        providerOrder.id,
        checkoutData.customerName,
        checkoutData.customerEmail,
        totalAmount,
        "INR",
        JSON.stringify(checkoutData)
      ]
    );
    await addPaymentEvent({
      transactionId,
      eventType: "checkout.created",
      source: "checkout",
      details: { amount: totalAmount, currency: "INR", razorpayOrderId: providerOrder.id }
    });
    return res.status(201).json({
      success: true,
      payment: {
        transactionId,
        orderId: providerOrder.id,
        amount: providerOrder.amount,
        currency: providerOrder.currency,
        keyId: status.keyId,
        name: checkoutData.customerName,
        email: checkoutData.customerEmail,
        phone: checkoutData.customerPhone
      }
    });
  } catch (error) {
    console.error("Unable to create Razorpay checkout:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Unable to start Razorpay checkout. Please try again."
    });
  }
});
router11.post("/verify", protect, customerOnly, async (req, res) => {
  const {
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature
  } = req.body || {};
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return res.status(400).json({ success: false, message: "Razorpay payment verification fields are required." });
  }
  try {
    const transaction = await findTransaction(razorpayOrderId);
    if (!transaction) return res.status(404).json({ success: false, message: "Payment attempt not found." });
    if (String(transaction.customerEmail || "").trim().toLowerCase() !== String(req.user.email || "").trim().toLowerCase()) {
      return res.status(404).json({ success: false, message: "Payment attempt not found." });
    }
    const signatureIsValid = verifyHmacSignature(
      `${razorpayOrderId}|${razorpayPaymentId}`,
      razorpaySignature,
      process.env.RAZORPAY_KEY_SECRET
    );
    if (!signatureIsValid) {
      await addPaymentEvent({
        transactionId: transaction.id,
        eventType: "verification.rejected",
        source: "checkout",
        details: { reason: "invalid_signature" }
      });
      return res.status(400).json({ success: false, message: "Payment signature could not be verified." });
    }
    const payment = await getRazorpayClient().payments.fetch(razorpayPaymentId);
    if (!validatePayment(transaction, payment)) {
      await addPaymentEvent({
        transactionId: transaction.id,
        eventType: "verification.rejected",
        source: "checkout",
        details: { reason: "payment_details_mismatch", paymentId: razorpayPaymentId }
      });
      return res.status(409).json({ success: false, message: "Payment details did not match this order." });
    }
    const order = await recordSuccessfulPayment(transaction, payment, "checkout");
    return res.status(200).json({
      success: true,
      message: "Payment verified and order placed.",
      order
    });
  } catch (error) {
    console.error("Razorpay payment verification failed:", error.message);
    return res.status(502).json({
      success: false,
      message: "Payment verification is temporarily unavailable. Do not retry the payment; refresh your orders shortly."
    });
  }
});
router11.post("/failure", protect, customerOnly, async (req, res) => {
  const { transactionId, payment } = req.body || {};
  if (typeof transactionId !== "string" || !transactionId || !payment || typeof payment !== "object") {
    return res.status(400).json({ success: false, message: "A payment attempt and failure response are required." });
  }
  try {
    const [rows] = await query("SELECT * FROM payment_transactions WHERE id = ? AND customerEmail = ? LIMIT 1", [
      transactionId,
      String(req.user.email || "").trim().toLowerCase()
    ]);
    if (!rows[0]) return res.status(404).json({ success: false, message: "Payment attempt not found." });
    await addPaymentEvent({
      transactionId: rows[0].id,
      eventType: "checkout.failure_reported",
      source: "checkout",
      details: {
        paymentId: payment.id || null,
        code: String(payment.error_code || "").slice(0, 128),
        description: String(payment.error_description || "").slice(0, 500)
      }
    });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Unable to record Razorpay payment failure:", error.message);
    return res.status(500).json({ success: false, message: "Unable to record payment activity." });
  }
});
router11.post("/cancel", protect, customerOnly, async (req, res) => {
  const { transactionId } = req.body || {};
  if (typeof transactionId !== "string" || !transactionId) {
    return res.status(400).json({ success: false, message: "A payment attempt is required." });
  }
  try {
    const [rows] = await query(
      `SELECT id FROM payment_transactions
       WHERE id = ? AND customerEmail = ? AND status = 'created' LIMIT 1`,
      [transactionId, String(req.user.email || "").trim().toLowerCase()]
    );
    if (!rows[0]) return res.status(200).json({ success: true });
    await query(
      `UPDATE payment_transactions SET status = 'cancelled'
       WHERE id = ? AND status = 'created'`,
      [transactionId]
    );
    await addPaymentEvent({
      transactionId,
      eventType: "checkout.dismissed",
      source: "checkout"
    });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Unable to record Razorpay checkout dismissal:", error.message);
    return res.status(500).json({ success: false, message: "Unable to record payment activity." });
  }
});
router11.post("/webhook", async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.get("x-razorpay-signature");
  const providerEventId = req.get("x-razorpay-event-id") || null;
  if (!webhookSecret) {
    return res.status(503).json({ success: false, message: "Razorpay webhook secret is not configured." });
  }
  if (!Buffer.isBuffer(req.rawBody) || !verifyHmacSignature(req.rawBody.toString("utf8"), signature, webhookSecret)) {
    return res.status(400).json({ success: false, message: "Invalid Razorpay webhook signature." });
  }
  try {
    if (providerEventId) {
      const [existingEvents] = await query(
        "SELECT id FROM payment_events WHERE providerEventId = ? LIMIT 1",
        [providerEventId]
      );
      if (existingEvents[0]) return res.status(200).json({ success: true, duplicate: true });
    }
    const eventType = String(req.body?.event || "unknown");
    const payment = req.body?.payload?.payment?.entity;
    let transaction = payment?.order_id ? await findTransaction(payment.order_id) : null;
    if (transaction && eventType === "payment.failed") {
      if (matchesTransaction(transaction, payment) && payment.status === "failed") {
        await setFailedPayment(transaction, payment, "webhook", providerEventId);
      } else {
        await addPaymentEvent({
          transactionId: transaction.id,
          eventType: "webhook.rejected",
          source: "webhook",
          providerEventId,
          details: { reason: "payment_details_mismatch", providerEventType: eventType }
        });
      }
    } else if (transaction && ["payment.authorized", "payment.captured"].includes(eventType)) {
      if (validatePayment(transaction, payment)) {
        await recordSuccessfulPayment(transaction, payment, "webhook", providerEventId);
      } else {
        await addPaymentEvent({
          transactionId: transaction.id,
          eventType: "webhook.rejected",
          source: "webhook",
          providerEventId,
          details: { reason: "payment_details_mismatch", providerEventType: eventType }
        });
      }
    } else {
      await addPaymentEvent({
        transactionId: transaction?.id || null,
        eventType,
        source: "webhook",
        providerEventId,
        details: payment ? {
          paymentId: payment.id || null,
          orderId: payment.order_id || null,
          status: payment.status || null
        } : {}
      });
    }
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Unable to process Razorpay webhook:", error.message);
    return res.status(500).json({ success: false, message: "Unable to process Razorpay webhook." });
  }
});
router11.get("/activity", protectAdminRoute3, async (req, res) => {
  try {
    const [payments] = await query(
      `SELECT id, razorpayOrderId, razorpayPaymentId, orderId, customerName, customerEmail,
              amount, currency, status, errorCode, errorDescription, createdAt, updatedAt
       FROM payment_transactions
       ORDER BY createdAt DESC LIMIT 100`
    );
    const [events] = await query(
      `SELECT id, transactionId, eventType, source, details, createdAt
       FROM payment_events ORDER BY createdAt DESC LIMIT 200`
    );
    const settings = await getGatewayStatus();
    return res.status(200).json({
      success: true,
      settings: {
        enabled: settings.enabled,
        configured: settings.configured,
        mode: settings.mode,
        keyId: settings.configured ? settings.keyId : "",
        webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET)
      },
      payments: payments.map((payment) => ({
        ...payment,
        amount: Number(payment.amount) || 0
      })),
      events: events.map((event) => ({ ...event, details: parseJson2(event.details, {}) }))
    });
  } catch (error) {
    console.error("Unable to load payment activity:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load payment activity." });
  }
});
router11.put("/settings", protectAdminOnlyRoute, async (req, res) => {
  if (typeof req.body?.enabled !== "boolean") {
    return res.status(400).json({ success: false, message: "enabled must be a boolean." });
  }
  try {
    const configuration = getRazorpayConfiguration();
    if (req.body.enabled && !configuration.configured) {
      return res.status(409).json({
        success: false,
        message: "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server before enabling payments."
      });
    }
    await query(
      `INSERT INTO payment_gateway_settings (id, enabled) VALUES (1, ?)
       ON DUPLICATE KEY UPDATE enabled = VALUES(enabled)`,
      [req.body.enabled ? 1 : 0]
    );
    await addPaymentEvent({
      eventType: req.body.enabled ? "gateway.enabled" : "gateway.disabled",
      source: "admin",
      details: { changedBy: req.user?.email || "admin" }
    });
    const settings = await getGatewayStatus();
    return res.status(200).json({
      success: true,
      settings: {
        enabled: settings.enabled,
        configured: settings.configured,
        mode: settings.mode,
        keyId: settings.configured ? settings.keyId : "",
        webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET)
      }
    });
  } catch (error) {
    console.error("Unable to update Razorpay settings:", error.message);
    return res.status(500).json({ success: false, message: "Unable to update Razorpay settings." });
  }
});
var paymentRoutes_default = router11;

// backend/src/routes/staffRoutes.js
var import_express12 = __toESM(require("express"), 1);
var router12 = import_express12.default.Router();
var staffRoles = /* @__PURE__ */ new Set(["staff", "manager", "admin"]);
var toStaffDto = (user) => ({
  id: user._id || user.id,
  name: user.name,
  email: user.email,
  phone: user.phone || "",
  role: user.role,
  status: user.status || "Active"
});
router12.get("/", protect, adminOrManager, async (req, res) => {
  const staff = (await AdminUser_default.findAll()).map(toStaffDto);
  return res.status(200).json({ success: true, staff });
});
router12.post("/", protect, adminOnly, async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const role = String(req.body.role || "staff").trim().toLowerCase();
  let phone;
  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({ success: false, message: "Name must be between 2 and 100 characters." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ success: false, message: "Enter a valid login email address." });
  }
  if (password.length < 8) {
    return res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
  }
  try {
    phone = `+${normalizeOtpPhone(req.body.phone)}`;
  } catch {
    return res.status(400).json({ success: false, message: "Enter a valid mobile number with country code." });
  }
  if (!staffRoles.has(role)) {
    return res.status(400).json({ success: false, message: "Choose a valid staff role." });
  }
  if (await AdminUser_default.findByEmail(email)) {
    return res.status(409).json({ success: false, message: "An account already exists with this email." });
  }
  const normalizedPhone = normalizeOtpPhone(phone);
  const users = await AdminUser_default.findAll();
  if (users.some((user2) => staffRoles.has(String(user2.role || "").toLowerCase()) && (() => {
    try {
      return normalizeOtpPhone(user2.phone) === normalizedPhone;
    } catch {
      return false;
    }
  })())) {
    return res.status(409).json({ success: false, message: "This mobile number is already assigned to another staff profile." });
  }
  const user = await AdminUser_default.create({ name, email, password, phone, role, status: "Active", isBlocked: false });
  return res.status(201).json({ success: true, staff: toStaffDto(user) });
});
router12.patch("/:id/phone", protect, adminOnly, async (req, res) => {
  let phone;
  try {
    phone = `+${normalizeOtpPhone(req.body.phone)}`;
  } catch {
    return res.status(400).json({ success: false, message: "Enter a valid mobile number with country code." });
  }
  const existingUser = await AdminUser_default.findById(req.params.id);
  if (!existingUser || !staffRoles.has(String(existingUser.role || "").toLowerCase())) {
    return res.status(404).json({ success: false, message: "Staff account not found." });
  }
  const normalizedPhone = normalizeOtpPhone(phone);
  const users = await AdminUser_default.findAll();
  if (users.some((user2) => staffRoles.has(String(user2.role || "").toLowerCase()) && String(user2.id) !== String(req.params.id) && (() => {
    try {
      return normalizeOtpPhone(user2.phone) === normalizedPhone;
    } catch {
      return false;
    }
  })())) {
    return res.status(409).json({ success: false, message: "This mobile number is already assigned to another staff profile." });
  }
  const user = await AdminUser_default.updateById(req.params.id, { phone });
  return res.status(200).json({ success: true, staff: toStaffDto(user) });
});
router12.patch("/:id/status", protect, adminOnly, async (req, res) => {
  const status = String(req.body.status || "").trim();
  if (!["Active", "Suspended"].includes(status)) {
    return res.status(400).json({ success: false, message: "Status must be Active or Suspended." });
  }
  if (String(req.params.id) === String(req.user.id)) {
    return res.status(400).json({ success: false, message: "You cannot suspend your own admin account." });
  }
  const existingUser = await AdminUser_default.findById(req.params.id);
  if (!existingUser || !staffRoles.has(String(existingUser.role || "").toLowerCase())) {
    return res.status(404).json({ success: false, message: "Staff account not found." });
  }
  const user = await AdminUser_default.updateById(req.params.id, {
    status,
    isBlocked: status !== "Active"
  });
  if (!user) {
    return res.status(404).json({ success: false, message: "Staff account not found." });
  }
  return res.status(200).json({ success: true, staff: toStaffDto(user) });
});
router12.delete("/:id", protect, adminOnly, async (req, res) => {
  if (String(req.params.id) === String(req.user.id)) {
    return res.status(400).json({ success: false, message: "You cannot remove your own admin account." });
  }
  const user = await AdminUser_default.findById(req.params.id);
  if (!user || !staffRoles.has(String(user.role || "").toLowerCase())) {
    return res.status(404).json({ success: false, message: "Staff account not found." });
  }
  if (user.role === "admin") {
    return res.status(400).json({ success: false, message: "Administrator accounts cannot be removed from this directory." });
  }
  await AdminUser_default.deleteById(req.params.id);
  return res.status(200).json({ success: true, id: req.params.id });
});
var staffRoutes_default = router12;

// backend/src/routes/walletRoutes.js
var import_express13 = __toESM(require("express"), 1);
var router13 = import_express13.default.Router();
router13.get("/", protect, customerOnly, async (req, res) => {
  try {
    const wallet = await Wallet_default.creditEligibleDeliveredOrders(req.user.id, req.user.email);
    if (!wallet) {
      return res.status(404).json({ success: false, message: "Customer wallet not found." });
    }
    const cashbackPerDeliveredOrder = await Wallet_default.getCashbackPerDeliveredOrder();
    return res.status(200).json({
      success: true,
      wallet: { ...wallet, cashbackPerDeliveredOrder }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to load your wallet.",
      error: error.message
    });
  }
});
router13.get("/admin/transactions", protect, adminOrManager, async (req, res) => {
  try {
    const transactions = await Wallet_default.getRecentWalletTransactions(req.query.limit);
    return res.status(200).json({ success: true, transactions });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to load wallet transactions.",
      error: error.message
    });
  }
});
router13.post("/admin/customers/:id/adjust", protect, adminOrManager, async (req, res) => {
  const { amount, note } = req.body || {};
  if (!Number.isFinite(Number(amount)) || Number(amount) === 0 || note !== void 0 && (typeof note !== "string" || note.length > 255)) {
    return res.status(400).json({
      success: false,
      message: "Provide a non-zero adjustment amount and an optional note up to 255 characters."
    });
  }
  try {
    const adjustment = await Wallet_default.adjustWalletBalance(req.params.id, Number(amount), note);
    return res.status(200).json({
      success: true,
      message: "Wallet balance updated successfully.",
      user: adjustment.user
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to adjust wallet balance."
    });
  }
});
var walletRoutes_default = router13;

// backend/src/routes/stockRequirementRoutes.js
var import_express14 = __toESM(require("express"), 1);
var import_crypto12 = require("crypto");
var router14 = import_express14.default.Router();
var allowedStatuses = /* @__PURE__ */ new Set(["New", "Contacted", "Restocked", "Closed"]);
var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var phonePattern = /^[+0-9()\-\s]{7,32}$/;
router14.post("/", async (req, res) => {
  const body2 = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
  const productId = String(body2.productId || "").trim();
  const customerName = String(body2.name || "").trim();
  const customerEmail = String(body2.email || "").trim().toLowerCase();
  const customerPhone = String(body2.phone || "").trim();
  const quantity = Number(body2.quantity);
  const notes = String(body2.notes || "").trim();
  if (!productId || productId.length > 191 || !customerName || customerName.length > 255 || !emailPattern.test(customerEmail) || customerEmail.length > 254 || !phonePattern.test(customerPhone) || !Number.isInteger(quantity) || quantity < 1 || quantity > 1e5 || notes.length > 2e3) {
    return res.status(400).json({
      success: false,
      message: "Provide valid name, email, phone, product and requested quantity."
    });
  }
  try {
    const product = await findSharedProductById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: "Requested product was not found." });
    }
    const isActive = ![false, 0, "0", "false"].includes(
      typeof product.isActive === "string" ? product.isActive.toLowerCase() : product.isActive
    );
    if (isActive && Number(product.stock) > 0) {
      return res.status(409).json({
        success: false,
        message: "This product is currently available. Refresh the page to check stock."
      });
    }
    const id = (0, import_crypto12.randomBytes)(12).toString("hex");
    await query(
      `INSERT INTO stock_requirements
        (id, productId, productName, productSku, productSlug, customerName,
         customerEmail, customerPhone, quantity, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')`,
      [
        id,
        String(product.id),
        String(product.name || ""),
        String(product.sku || ""),
        String(product.slug || ""),
        customerName,
        customerEmail,
        customerPhone,
        quantity,
        notes || null
      ]
    );
    return res.status(201).json({
      success: true,
      message: "Your restock request has been sent to our team.",
      requestId: id
    });
  } catch (error) {
    console.error("Unable to save stock requirement:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not save your request. Please try again."
    });
  }
});
router14.get("/", protect, adminOrManager, async (req, res) => {
  try {
    const [requests] = await query(
      `SELECT id, productId, productName, productSku, productSlug,
              customerName, customerEmail, customerPhone, quantity, notes,
              status, createdAt, updatedAt
       FROM stock_requirements
       ORDER BY createdAt DESC`
    );
    return res.status(200).json({ success: true, requests });
  } catch (error) {
    console.error("Unable to load stock requirements:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not load stock requirement requests."
    });
  }
});
router14.patch("/:id/status", protect, adminOrManager, async (req, res) => {
  const status = String(req.body?.status || "");
  if (!allowedStatuses.has(status)) {
    return res.status(400).json({
      success: false,
      message: "Status must be New, Contacted, Restocked, or Closed."
    });
  }
  try {
    const [result] = await query(
      "UPDATE stock_requirements SET status = ? WHERE id = ?",
      [status, req.params.id]
    );
    if (!result.affectedRows) {
      const [existing] = await query(
        "SELECT id FROM stock_requirements WHERE id = ? LIMIT 1",
        [req.params.id]
      );
      if (!existing.length) {
        return res.status(404).json({ success: false, message: "Stock requirement request not found." });
      }
    }
    const [rows] = await query(
      `SELECT id, productId, productName, productSku, productSlug,
              customerName, customerEmail, customerPhone, quantity, notes,
              status, createdAt, updatedAt
       FROM stock_requirements WHERE id = ? LIMIT 1`,
      [req.params.id]
    );
    return res.status(200).json({ success: true, request: rows[0] });
  } catch (error) {
    console.error("Unable to update stock requirement:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not update request status."
    });
  }
});
var stockRequirementRoutes_default = router14;

// backend/src/middleware/errorMiddleware.js
var notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};
var errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message;
  console.error(`[Error] ${err.name}: ${err.message}`);
  if (err.stack && process.env.NODE_ENV !== "production") {
    console.error(err.stack);
  }
  if (err.code === "ER_DUP_ENTRY") {
    statusCode = 400;
    message = "A record with this value already exists.";
  }
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Not authorized, token failed";
  }
  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Not authorized, token expired";
  }
  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === "production" ? null : err.stack
  });
};

// backend/src/app.js
var import_meta = {};
var getDirname = () => {
  try {
    if (typeof __dirname !== "undefined") return __dirname;
    return import_path4.default.dirname((0, import_url.fileURLToPath)(import_meta.url));
  } catch (_) {
    return process.cwd();
  }
};
var __dirnameResolved = getDirname();
var repositoryRoot = import_path4.default.resolve(__dirnameResolved, "..", "..");
var app = (0, import_express15.default)();
app.locals.databaseReady = false;
app.set("trust proxy", 1);
app.use((0, import_helmet.default)({
  contentSecurityPolicy: false
  // Turn off CSP for easy integration with third party APIs in preview
}));
app.use((0, import_cors.default)({
  origin: (origin, callback) => {
    if (!origin || process.env.NODE_ENV !== "production") return callback(null, true);
    const configuredOrigins = [
      process.env.CLIENT_URL || "http://localhost:3003",
      process.env.ADMIN_URL || "http://localhost:3003",
      ...(process.env.FLUTTER_APP_URL || "").split(",")
    ];
    const allowedOrigins = configuredOrigins.map((value) => {
      try {
        return new URL(value).origin;
      } catch {
        return null;
      }
    });
    let isLocalDevelopmentOrigin = false;
    try {
      const hostname = new URL(origin).hostname;
      isLocalDevelopmentOrigin = hostname === "localhost" || hostname === "127.0.0.1";
    } catch {
      isLocalDevelopmentOrigin = false;
    }
    return callback(null, allowedOrigins.includes(origin) || isLocalDevelopmentOrigin);
  },
  credentials: true
}));
app.use(import_express15.default.json({
  limit: "10mb",
  verify: (req, res, buffer) => {
    if (req.originalUrl.startsWith("/api/payments/webhook")) {
      req.rawBody = Buffer.from(buffer);
    }
  }
}));
app.use(import_express15.default.urlencoded({ extended: true }));
app.use((0, import_cookie_parser.default)());
app.use("/uploads", import_express15.default.static(import_path4.default.resolve(process.cwd(), "uploads")));
if (process.env.NODE_ENV !== "production") {
  app.use((0, import_morgan.default)("dev"));
} else {
  app.use((0, import_morgan.default)("combined"));
}
app.get(["/health", "/api/health", "/_ah/health", "/_ah/start"], async (req, res) => {
  let databaseReady = false;
  try {
    await query("SELECT 1");
    databaseReady = true;
  } catch {
    databaseReady = false;
  }
  app.locals.databaseReady = databaseReady;
  res.status(200).json({
    status: databaseReady ? "ok" : "degraded",
    success: true,
    message: "IT SAATHI Backend API is running smoothly",
    database: databaseReady ? "connected" : "unavailable",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.use("/api", (req, res, next) => {
  if (!app.locals.databaseReady) {
    return res.status(503).json({
      success: false,
      message: "Database unavailable; API temporarily unavailable"
    });
  }
  next();
});
app.use("/api", (req, res, next) => {
  const limiter = req.method === "GET" || req.method === "HEAD" ? apiReadLimiter : apiWriteLimiter;
  return limiter(req, res, next);
});
app.use("/api/auth", authRoutes_default);
app.use("/api/products", productRoutes_default);
app.use("/api/orders", orderRoutes_default);
app.use("/api/wallet", walletRoutes_default);
app.use("/api/stock-requirements", stockRequirementRoutes_default);
app.use("/api/invoices", invoiceRoutes_default);
app.use("/api/coupons", couponRoutes_default);
app.use("/api/store", storeRoutes_default);
app.use("/api/enquiries", enquiryRoutes_default);
app.use("/api/admin/state", adminStateRoutes_default);
app.use("/api/shipmozo", shipmozoRoutes_default);
app.use("/api/aisensy", aisensyRoutes_default);
app.use("/api/payments", paymentRoutes_default);
app.use("/api/staff", staffRoutes_default);
app.all("/api/*", (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.method} ${req.originalUrl} not found`
  });
});
app.use("/api", (err, req, res, next) => {
  console.error(`[API Error] ${req.method} ${req.originalUrl}:`, err.message);
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : err.statusCode || 500;
  if (err.name === "CastError" && err.kind === "ObjectId") {
    statusCode = 400;
  } else if (err.code === 11e3) {
    statusCode = 400;
  } else if (err.name === "ValidationError") {
    statusCode = 400;
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
  }
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === "production" ? null : err.stack
  });
});
var setupFrontendRouting = async (targetApp = app) => {
  const candidateAdminDirs = [
    import_path4.default.resolve(repositoryRoot, "dist", "admin"),
    import_path4.default.resolve(process.cwd(), "dist", "admin"),
    import_path4.default.resolve(__dirnameResolved, "admin"),
    import_path4.default.resolve(__dirnameResolved, "..", "dist", "admin"),
    import_path4.default.resolve(repositoryRoot, "admin", "dist"),
    import_path4.default.resolve(repositoryRoot, "admin", "build")
  ];
  let adminDist = candidateAdminDirs.find((dir) => import_fs4.default.existsSync(import_path4.default.join(dir, "index.html"))) || candidateAdminDirs[0];
  const candidateFrontendDirs = [
    import_path4.default.resolve(repositoryRoot, "dist"),
    import_path4.default.resolve(process.cwd(), "dist"),
    import_path4.default.resolve(__dirnameResolved),
    import_path4.default.resolve(__dirnameResolved, "..", "dist"),
    import_path4.default.resolve(repositoryRoot, "frontend", "dist"),
    import_path4.default.resolve(repositoryRoot, "frontend", "build")
  ];
  let frontendDist = candidateFrontendDirs.find((dir) => import_fs4.default.existsSync(import_path4.default.join(dir, "index.html"))) || candidateFrontendDirs[0];
  const hasFrontendDist = import_fs4.default.existsSync(import_path4.default.join(frontendDist, "index.html"));
  const isBundled = typeof __filename !== "undefined" && (__filename.includes("dist") || __filename.endsWith(".cjs"));
  const isDevelopment = process.env.NODE_ENV === "development";
  const isProduction = !isDevelopment && (isBundled || process.env.NODE_ENV === "production" || hasFrontendDist || Boolean(process.env.K_SERVICE));
  if (!isProduction) {
    console.log("\u{1F680} Setting up Vite development middleware...");
    try {
      const { createServer: createViteServer } = await import("vite");
      const adminVite = await createViteServer({
        root: import_path4.default.resolve(repositoryRoot, "admin"),
        base: "/admin/",
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false
        },
        appType: "spa"
      });
      targetApp.use("/admin", adminVite.middlewares);
      const vite = await createViteServer({
        root: import_path4.default.resolve(repositoryRoot, "frontend"),
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false
        },
        appType: "spa"
      });
      targetApp.use(vite.middlewares);
      return;
    } catch (err) {
      console.warn("\u26A0\uFE0F Vite development middleware failed, falling back to static build:", err.message);
    }
  }
  console.log(`\u{1F4E6} Serving admin build from: ${adminDist}`);
  console.log(`\u{1F4E6} Serving production build from: ${frontendDist}`);
  targetApp.use("/admin", import_express15.default.static(adminDist));
  targetApp.use(import_express15.default.static(frontendDist));
  targetApp.get(["/admin", "/admin/*"], (req, res) => {
    const adminIndex = import_path4.default.join(adminDist, "index.html");
    if (import_fs4.default.existsSync(adminIndex)) {
      res.sendFile(adminIndex);
    } else {
      res.status(200).send('<!DOCTYPE html><html><head><title>IT SAATHI Admin</title></head><body><div id="root"><h1>IT SAATHI Admin</h1><p>Admin panel initializing...</p></div></body></html>');
    }
  });
  targetApp.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path === "/health" || req.path.startsWith("/_ah/")) {
      return next();
    }
    const frontendIndex = import_path4.default.join(frontendDist, "index.html");
    if (import_fs4.default.existsSync(frontendIndex)) {
      res.sendFile(frontendIndex);
    } else {
      res.status(200).send('<!DOCTYPE html><html><head><title>IT SAATHI</title></head><body><div id="root"><h1>IT SAATHI</h1><p>Application initializing...</p></div></body></html>');
    }
  });
  targetApp.use(notFound);
  targetApp.use(errorHandler);
};
var app_default = app;

// backend/src/server.js
var currentDirectory = process.cwd();
var projectRoot = import_fs5.default.existsSync(import_path5.default.join(currentDirectory, "backend", "package.json")) ? currentDirectory : import_path5.default.resolve(currentDirectory, "..");
import_dotenv.default.config({ path: import_path5.default.join(projectRoot, ".env") });
import_dotenv.default.config({ path: import_path5.default.join(projectRoot, "backend", ".env") });
process.on("uncaughtException", (err) => {
  console.error("\u26A0\uFE0F Uncaught Exception captured:", err?.message || err);
});
process.on("unhandledRejection", (reason, promise) => {
  console.error("\u26A0\uFE0F Unhandled Rejection at:", promise, "reason:", reason);
});
var isPortAvailable = (port) => new Promise((resolve) => {
  const tester = import_net.default.createServer();
  tester.once("error", () => resolve(false));
  tester.once("listening", () => {
    tester.close(() => resolve(true));
  });
  tester.listen(port, "0.0.0.0");
});
async function resolveServerPort() {
  const candidates = /* @__PURE__ */ new Set();
  let explicitPort = null;
  const portArgIndex = process.argv.indexOf("--port");
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    const cliPort = parseInt(process.argv[portArgIndex + 1], 10);
    if (!Number.isNaN(cliPort) && cliPort > 0) {
      explicitPort = cliPort;
    }
  }
  if (explicitPort === null && process.env.PORT) {
    const envPort = parseInt(process.env.PORT, 10);
    if (!Number.isNaN(envPort) && envPort > 0) {
      explicitPort = envPort;
    }
  }
  if (explicitPort !== null) {
    process.env.PORT = String(explicitPort);
    return explicitPort;
  }
  if (process.env.DEFAULT_APP_PORT) {
    const defaultPort = parseInt(process.env.DEFAULT_APP_PORT, 10);
    if (!Number.isNaN(defaultPort) && defaultPort > 0) {
      candidates.add(defaultPort);
    }
  }
  candidates.add(3005);
  let pickedPort = 3005;
  for (const port of [...candidates].sort((a, b) => a - b)) {
    if (await isPortAvailable(port)) {
      pickedPort = port;
      break;
    }
  }
  process.env.PORT = String(pickedPort);
  return pickedPort;
}
async function startServer() {
  let databaseReady = false;
  try {
    await db_default();
    databaseReady = true;
  } catch (err) {
    console.error("MySQL connection failed; starting with database-dependent API disabled:", err.message);
  }
  app_default.locals.databaseReady = databaseReady;
  try {
    await setupFrontendRouting(app_default);
  } catch (err) {
    console.error("\u26A0\uFE0F Warning setting up frontend routing:", err?.message || err);
  }
  const host = "0.0.0.0";
  const port = await resolveServerPort();
  const srv = import_http.default.createServer(app_default);
  srv.on("error", (err) => {
    console.error(`Server could not listen on port ${port}:`, err.message);
    process.exit(1);
  });
  srv.on("error", (err) => {
    console.error(`\u26A0\uFE0F Server listener notice on port ${port}:`, err.message);
  });
  srv.listen(port, host, () => {
    console.log(`====================================================`);
    console.log(`\u{1F4E1} IT SAATHI Server bound to http://${host}:${port}`);
    console.log(`\u{1F680} Mode: ${process.env.NODE_ENV || "production"}`);
    console.log(`====================================================`);
  });
  const handleShutdown = (signal) => {
    console.log(`Received ${signal}, closing HTTP listener gracefully...`);
    try {
      srv.close();
    } catch (_) {
    }
    setTimeout(() => {
      process.exit(0);
    }, 2e3).unref();
  };
  process.on("SIGTERM", () => handleShutdown("SIGTERM"));
  process.on("SIGINT", () => handleShutdown("SIGINT"));
}
startServer().catch((err) => {
  console.error("Fatal server startup error:", err);
  process.exit(1);
});
//# sourceMappingURL=server.cjs.map
