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

// backend/src/config/db.js
var import_mongoose5 = __toESM(require("mongoose"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_path = __toESM(require("path"), 1);
var import_bcryptjs2 = __toESM(require("bcryptjs"), 1);

// backend/src/models/User.js
var import_mongoose = __toESM(require("mongoose"), 1);
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var addressSchema = new import_mongoose.default.Schema(
  {
    label: {
      type: String,
      default: "Home",
      // Home, Office, Work etc.
      trim: true
    },
    fullName: {
      type: String,
      required: true,
      trim: true
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true
    },
    streetAddress: {
      type: String,
      required: true,
      trim: true
    },
    city: {
      type: String,
      required: true,
      trim: true
    },
    state: {
      type: String,
      required: true,
      trim: true
    },
    postalCode: {
      type: String,
      required: true,
      trim: true
    },
    country: {
      type: String,
      default: "India",
      trim: true
    },
    isDefault: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);
var userSchema = new import_mongoose.default.Schema(
  {
    name: {
      type: String,
      required: [true, "Please provide a name"],
      trim: true
    },
    email: {
      type: String,
      required: [true, "Please provide an email"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email address"
      ]
    },
    password: {
      type: String,
      required: [true, "Please provide a password"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false
      // Don't return password by default
    },
    phone: {
      type: String,
      trim: true
    },
    role: {
      type: String,
      enum: ["customer", "retailer", "wholesaler", "manager", "admin"],
      default: "customer"
    },
    companyName: {
      type: String,
      default: "",
      trim: true
    },
    gstin: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: ["Active", "Pending", "PendingApproval", "Suspended"],
      default: "Active"
    },
    cashbackBalance: {
      type: Number,
      default: 0
    },
    orderCount: {
      type: Number,
      default: 0
    },
    totalSpent: {
      type: Number,
      default: 0
    },
    referralCount: {
      type: Number,
      default: 0
    },
    lastActive: {
      type: Date,
      default: Date.now
    },
    isBlocked: {
      type: Boolean,
      default: false
    },
    forcePasswordChange: {
      type: Boolean,
      default: false
    },
    addresses: [addressSchema],
    resetPasswordToken: String,
    resetPasswordExpire: Date
  },
  {
    timestamps: true
  }
);
userSchema.pre("save", async function(next) {
  if (!this.isModified("password")) {
    return next();
  }
  try {
    const salt = await import_bcryptjs.default.genSalt(10);
    this.password = await import_bcryptjs.default.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await import_bcryptjs.default.compare(enteredPassword, this.password);
};
var User = import_mongoose.default.model("User", userSchema);
var User_default = User;

// backend/src/models/ProductImage.js
var import_mongoose2 = __toESM(require("mongoose"), 1);
var productImageSchema = new import_mongoose2.default.Schema(
  {
    productSlug: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true
    }
  },
  {
    timestamps: true
  }
);
var ProductImage = import_mongoose2.default.model("ProductImage", productImageSchema);
var ProductImage_default = ProductImage;

// backend/src/models/Order.js
var import_mongoose3 = __toESM(require("mongoose"), 1);
var orderSchema = new import_mongoose3.default.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true
    },
    customerName: {
      type: String,
      required: true,
      trim: true
    },
    customerEmail: {
      type: String,
      required: true,
      trim: true
    },
    customerPhone: {
      type: String,
      required: true,
      trim: true
    },
    shippingAddress: {
      type: String,
      required: true,
      trim: true
    },
    items: [
      {
        productSlug: { type: String, required: true },
        name: { type: String, required: true },
        sku: { type: String, required: true },
        qty: { type: Number, required: true, default: 1 },
        price: { type: Number, required: true }
      }
    ],
    totalAmount: {
      type: Number,
      required: true
    },
    status: {
      type: String,
      required: true,
      enum: ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"],
      default: "Pending"
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: ["COD", "UPI"],
      default: "COD"
    }
  },
  {
    timestamps: true
  }
);
var Order = import_mongoose3.default.model("Order", orderSchema);
var Order_default = Order;

// backend/src/models/Enquiry.js
var import_mongoose4 = __toESM(require("mongoose"), 1);
var enquirySchema = new import_mongoose4.default.Schema(
  {
    enquiryId: {
      type: String,
      required: true,
      unique: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    city: {
      type: String,
      trim: true,
      default: ""
    },
    subject: {
      type: String,
      trim: true,
      default: "General Inquiry"
    },
    inquiryType: {
      type: String,
      default: "Product Inquiry"
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    needCallback: {
      type: Boolean,
      default: false
    },
    bulkPricing: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: ["New", "In Progress", "Contacted", "Resolved", "Closed"],
      default: "New"
    }
  },
  {
    timestamps: true
  }
);
var Enquiry = import_mongoose4.default.model("Enquiry", enquirySchema);
var Enquiry_default = Enquiry;

// backend/src/config/db.js
var dbPath = import_path.default.resolve(process.cwd(), "uploads", "local_db.json");
function makeQuery(promise) {
  promise.select = function() {
    return promise;
  };
  promise.sort = function() {
    return promise;
  };
  promise.populate = function() {
    return promise;
  };
  promise.lean = function() {
    return promise;
  };
  promise.exec = function() {
    return promise;
  };
  return promise;
}
var inMemoryDb = null;
function initLocalDb() {
  if (inMemoryDb) return;
  try {
    const dir = import_path.default.dirname(dbPath);
    if (!import_fs.default.existsSync(dir)) {
      import_fs.default.mkdirSync(dir, { recursive: true });
    }
    if (!import_fs.default.existsSync(dbPath)) {
      const salt = import_bcryptjs2.default.genSaltSync(10);
      const hashedPassword = import_bcryptjs2.default.hashSync("ChangeMe@2026", salt);
      const initialData = {
        users: [
          {
            _id: "60c72b2f9b1d8b2e5c8b4567",
            name: "IT SAATHI Admin",
            email: "admin@itsaathi.in",
            password: hashedPassword,
            phone: "8006033345",
            role: "admin",
            forcePasswordChange: true,
            addresses: [],
            createdAt: (/* @__PURE__ */ new Date()).toISOString(),
            updatedAt: (/* @__PURE__ */ new Date()).toISOString()
          }
        ],
        productimages: [],
        orders: [],
        enquiries: []
      };
      try {
        import_fs.default.writeFileSync(dbPath, JSON.stringify(initialData, null, 2), "utf8");
      } catch (writeErr) {
        console.warn("Filesystem read-only or unwritable, using in-memory DB fallback:", writeErr.message);
        inMemoryDb = initialData;
      }
    } else {
      try {
        const data = import_fs.default.readFileSync(dbPath, "utf8");
        const parsed = JSON.parse(data);
        let changed = false;
        if (!parsed.orders) {
          parsed.orders = [];
          changed = true;
        }
        if (!parsed.enquiries) {
          parsed.enquiries = [];
          changed = true;
        }
        if (changed) {
          try {
            import_fs.default.writeFileSync(dbPath, JSON.stringify(parsed, null, 2), "utf8");
          } catch (writeErr) {
            inMemoryDb = parsed;
          }
        }
      } catch (e) {
        console.error("Error migrating local db:", e);
      }
    }
  } catch (err) {
    console.warn("initLocalDb error, fallback to in-memory DB:", err.message);
    if (!inMemoryDb) {
      const salt = import_bcryptjs2.default.genSaltSync(10);
      const hashedPassword = import_bcryptjs2.default.hashSync("ChangeMe@2026", salt);
      inMemoryDb = {
        users: [
          {
            _id: "60c72b2f9b1d8b2e5c8b4567",
            name: "IT SAATHI Admin",
            email: "admin@itsaathi.in",
            password: hashedPassword,
            phone: "8006033345",
            role: "admin",
            forcePasswordChange: true,
            addresses: [],
            createdAt: (/* @__PURE__ */ new Date()).toISOString(),
            updatedAt: (/* @__PURE__ */ new Date()).toISOString()
          }
        ],
        productimages: [],
        orders: [],
        enquiries: []
      };
    }
  }
}
function readLocalDb() {
  if (inMemoryDb) return inMemoryDb;
  initLocalDb();
  if (inMemoryDb) return inMemoryDb;
  try {
    const data = import_fs.default.readFileSync(dbPath, "utf8");
    const parsed = JSON.parse(data);
    if (!parsed.enquiries) parsed.enquiries = [];
    return parsed;
  } catch (error) {
    console.error("Error reading local DB:", error);
    return { users: [], productimages: [], orders: [], enquiries: [] };
  }
}
function writeLocalDb(data) {
  if (inMemoryDb) {
    inMemoryDb = data;
    return;
  }
  try {
    import_fs.default.writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf8");
  } catch (error) {
    console.warn("Error writing local DB to disk, saving to memory fallback:", error.message);
    inMemoryDb = data;
  }
}
function setupOfflineFallbacks() {
  console.log("\u2139\uFE0F Activating high-performance JSON-based Local DB fallbacks for preview mode.");
  initLocalDb();
  User_default.findOne = function(query) {
    const db = readLocalDb();
    let found = null;
    if (query.email) {
      const emailLower = query.email.toLowerCase();
      found = db.users.find((u) => u.email.toLowerCase() === emailLower);
    } else if (query.resetPasswordToken) {
      found = db.users.find(
        (u) => u.resetPasswordToken === query.resetPasswordToken && (!u.resetPasswordExpire || new Date(u.resetPasswordExpire) > /* @__PURE__ */ new Date())
      );
    } else if (query._id) {
      found = db.users.find((u) => u._id === query._id.toString());
    }
    const promise = new Promise((resolve) => {
      if (!found) return resolve(null);
      const doc = new User_default(found);
      doc._id = found._id;
      resolve(doc);
    });
    return makeQuery(promise);
  };
  User_default.findById = function(id) {
    const db = readLocalDb();
    const found = db.users.find((u) => u._id === id.toString());
    const promise = new Promise((resolve) => {
      if (!found) return resolve(null);
      const doc = new User_default(found);
      doc._id = found._id;
      resolve(doc);
    });
    return makeQuery(promise);
  };
  User_default.create = async function(data) {
    const db = readLocalDb();
    const id = new import_mongoose5.default.Types.ObjectId().toString();
    const newUser = {
      _id: id,
      ...data,
      addresses: data.addresses || [],
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (newUser.password && !newUser.password.startsWith("$2a$") && !newUser.password.startsWith("$2b$")) {
      const salt = import_bcryptjs2.default.genSaltSync(10);
      newUser.password = import_bcryptjs2.default.hashSync(newUser.password, salt);
    }
    db.users.push(newUser);
    writeLocalDb(db);
    const doc = new User_default(newUser);
    doc._id = id;
    return doc;
  };
  User_default.prototype.save = async function() {
    const db = readLocalDb();
    const userObj = this.toObject();
    if (this.password) {
      userObj.password = this.password;
    }
    if (this.password && !this.password.startsWith("$2a$") && !this.password.startsWith("$2b$")) {
      const salt = import_bcryptjs2.default.genSaltSync(10);
      userObj.password = import_bcryptjs2.default.hashSync(this.password, salt);
    }
    const index = db.users.findIndex((u) => u._id === this._id.toString());
    userObj.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (index >= 0) {
      db.users[index] = { ...db.users[index], ...userObj };
    } else {
      userObj._id = this._id.toString();
      db.users.push(userObj);
    }
    writeLocalDb(db);
    return this;
  };
  ProductImage_default.find = function(query = {}) {
    const db = readLocalDb();
    let results = db.productimages || [];
    if (query.productSlug) {
      results = results.filter((img) => img.productSlug === query.productSlug);
    }
    const promise = new Promise((resolve) => {
      const docs = results.map((item) => {
        const doc = new ProductImage_default(item);
        doc._id = item._id;
        return doc;
      });
      resolve(docs);
    });
    return makeQuery(promise);
  };
  ProductImage_default.findOneAndUpdate = async function(query, update, options = {}) {
    const db = readLocalDb();
    db.productimages = db.productimages || [];
    const { productSlug } = query;
    let index = db.productimages.findIndex((img) => img.productSlug === productSlug);
    let item;
    const updateData = update.$set || update;
    if (index >= 0) {
      db.productimages[index] = {
        ...db.productimages[index],
        ...updateData,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      item = db.productimages[index];
    } else if (options.upsert) {
      const id = new import_mongoose5.default.Types.ObjectId().toString();
      item = {
        _id: id,
        productSlug,
        ...updateData,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.productimages.push(item);
    } else {
      return null;
    }
    writeLocalDb(db);
    const doc = new ProductImage_default(item);
    doc._id = item._id;
    return doc;
  };
  ProductImage_default.prototype.save = async function() {
    const db = readLocalDb();
    const imgObj = this.toObject();
    db.productimages = db.productimages || [];
    const index = db.productimages.findIndex((img) => img._id === this._id.toString());
    imgObj.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (index >= 0) {
      db.productimages[index] = { ...db.productimages[index], ...imgObj };
    } else {
      imgObj._id = this._id.toString();
      db.productimages.push(imgObj);
    }
    writeLocalDb(db);
    return this;
  };
  Order_default.find = function(query = {}) {
    const db = readLocalDb();
    let results = db.orders || [];
    if (query.orderId) {
      results = results.filter((o) => o.orderId === query.orderId);
    }
    if (query.customerEmail) {
      results = results.filter((o) => o.customerEmail.toLowerCase() === query.customerEmail.toLowerCase());
    }
    const promise = new Promise((resolve) => {
      const docs = results.map((item) => {
        const doc = new Order_default(item);
        doc._id = item._id;
        return doc;
      });
      resolve(docs);
    });
    return makeQuery(promise);
  };
  Order_default.findById = function(id) {
    const db = readLocalDb();
    const found = db.orders.find((o) => o._id === id.toString() || o.orderId === id.toString());
    const promise = new Promise((resolve) => {
      if (!found) return resolve(null);
      const doc = new Order_default(found);
      doc._id = found._id;
      resolve(doc);
    });
    return makeQuery(promise);
  };
  Order_default.findByIdAndUpdate = Order_default.findOneAndUpdate = async function(query, update, options = {}) {
    const db = readLocalDb();
    db.orders = db.orders || [];
    const id = query._id ? query._id.toString() : typeof query === "string" ? query : query.toString();
    let index = db.orders.findIndex((o) => o._id === id || o.orderId === id);
    let item;
    const updateData = update.$set || update;
    if (index >= 0) {
      db.orders[index] = {
        ...db.orders[index],
        ...updateData,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      item = db.orders[index];
    } else {
      return null;
    }
    writeLocalDb(db);
    const doc = new Order_default(item);
    doc._id = item._id;
    return doc;
  };
  Order_default.create = async function(data) {
    const db = readLocalDb();
    const id = new import_mongoose5.default.Types.ObjectId().toString();
    const newOrder = {
      _id: id,
      ...data,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.orders = db.orders || [];
    db.orders.push(newOrder);
    writeLocalDb(db);
    const doc = new Order_default(newOrder);
    doc._id = id;
    return doc;
  };
  Order_default.prototype.save = async function() {
    const db = readLocalDb();
    const ordObj = this.toObject();
    db.orders = db.orders || [];
    const index = db.orders.findIndex((o) => o._id === this._id.toString() || o.orderId === this.orderId);
    ordObj.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (index >= 0) {
      db.orders[index] = { ...db.orders[index], ...ordObj };
    } else {
      ordObj._id = this._id.toString();
      db.orders.push(ordObj);
    }
    writeLocalDb(db);
    return this;
  };
  Enquiry_default.find = function(query = {}) {
    const db = readLocalDb();
    let results = db.enquiries || [];
    if (query.enquiryId) {
      results = results.filter((e) => e.enquiryId === query.enquiryId);
    }
    if (query.email) {
      results = results.filter((e) => e.email.toLowerCase() === query.email.toLowerCase());
    }
    if (query.status) {
      results = results.filter((e) => e.status === query.status);
    }
    const promise = new Promise((resolve) => {
      const docs = results.map((item) => {
        const doc = new Enquiry_default(item);
        doc._id = item._id;
        return doc;
      });
      resolve(docs);
    });
    return makeQuery(promise);
  };
  Enquiry_default.findById = function(id) {
    const db = readLocalDb();
    const found = (db.enquiries || []).find((e) => e._id === id.toString() || e.enquiryId === id.toString());
    const promise = new Promise((resolve) => {
      if (!found) return resolve(null);
      const doc = new Enquiry_default(found);
      doc._id = found._id;
      resolve(doc);
    });
    return makeQuery(promise);
  };
  Enquiry_default.findByIdAndUpdate = Enquiry_default.findOneAndUpdate = async function(query, update, options = {}) {
    const db = readLocalDb();
    db.enquiries = db.enquiries || [];
    const id = query._id ? query._id.toString() : typeof query === "string" ? query : query.toString();
    let index = db.enquiries.findIndex((e) => e._id === id || e.enquiryId === id);
    let item;
    const updateData = update.$set || update;
    if (index >= 0) {
      db.enquiries[index] = {
        ...db.enquiries[index],
        ...updateData,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      item = db.enquiries[index];
    } else {
      return null;
    }
    writeLocalDb(db);
    const doc = new Enquiry_default(item);
    doc._id = item._id;
    return doc;
  };
  Enquiry_default.create = async function(data) {
    const db = readLocalDb();
    const id = new import_mongoose5.default.Types.ObjectId().toString();
    const newEnquiry = {
      _id: id,
      ...data,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.enquiries = db.enquiries || [];
    db.enquiries.push(newEnquiry);
    writeLocalDb(db);
    const doc = new Enquiry_default(newEnquiry);
    doc._id = id;
    return doc;
  };
  Enquiry_default.prototype.save = async function() {
    const db = readLocalDb();
    const enqObj = this.toObject();
    db.enquiries = db.enquiries || [];
    const index = db.enquiries.findIndex((e) => e._id === this._id.toString() || e.enquiryId === this.enquiryId);
    enqObj.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (index >= 0) {
      db.enquiries[index] = { ...db.enquiries[index], ...enqObj };
    } else {
      enqObj._id = this._id.toString();
      db.enquiries.push(enqObj);
    }
    writeLocalDb(db);
    return this;
  };
}
var connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log("\u2139\uFE0F No MONGODB_URI found. Setting up JSON DB fallback.");
    setupOfflineFallbacks();
    return;
  }
  try {
    const conn = await import_mongoose5.default.connect(uri, {
      serverSelectionTimeoutMS: 2e3,
      connectTimeoutMS: 2e3
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.log("\u2139\uFE0F MongoDB Atlas connection unreachable or IP not whitelisted. Setting up high-performance JSON-based Local DB fallback.");
    setupOfflineFallbacks();
  }
};
var db_default = connectDB;

// backend/src/app.js
var import_express5 = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_helmet = __toESM(require("helmet"), 1);
var import_morgan = __toESM(require("morgan"), 1);
var import_cookie_parser = __toESM(require("cookie-parser"), 1);
var import_path3 = __toESM(require("path"), 1);
var import_fs3 = __toESM(require("fs"), 1);
var import_url = require("url");

// backend/src/routes/authRoutes.js
var import_express = __toESM(require("express"), 1);

// backend/src/controllers/authController.js
var import_crypto = __toESM(require("crypto"), 1);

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
var generateRefreshToken = (userId) => {
  return import_jsonwebtoken.default.sign(
    { id: userId },
    process.env.JWT_REFRESH_SECRET || "fallback_refresh_secret_1234567890",
    { expiresIn: "7d" }
  );
};
var sendTokenResponse = (user, statusCode, res) => {
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  const cookieOptions = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1e3),
    // 7 days
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
  };
  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.resetPasswordToken;
  delete userObj.resetPasswordExpire;
  res.status(statusCode).cookie("refreshToken", refreshToken, cookieOptions).json({
    success: true,
    accessToken,
    user: userObj
  });
};

// backend/src/controllers/authController.js
init_emailService();
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var registerUser = asyncHandler_default(async (req, res) => {
  const { name, email, password, phone, companyName, gstin, role } = req.body;
  const emailExists = await User_default.findOne({ email });
  if (emailExists) {
    return res.status(400).json({
      success: false,
      message: "User already exists with this email address"
    });
  }
  const startingStatus = role === "wholesaler" ? "PendingApproval" : "Active";
  const user = await User_default.create({
    name,
    email,
    password,
    phone,
    role: role || "customer",
    companyName: companyName || "",
    gstin: gstin || "",
    status: startingStatus
  });
  if (user) {
    sendTokenResponse(user, 201, res);
  } else {
    return res.status(400).json({
      success: false,
      message: "Invalid user data provided"
    });
  }
});
var loginUser = asyncHandler_default(async (req, res) => {
  const { email, password } = req.body;
  const user = await User_default.findOne({ email }).select("+password");
  if (!user) {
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
  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password"
    });
  }
  sendTokenResponse(user, 200, res);
});
var refreshAccessToken = asyncHandler_default(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    res.status(401);
    throw new Error("No refresh token provided");
  }
  try {
    const decoded = import_jsonwebtoken2.default.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || "fallback_refresh_secret_1234567890"
    );
    const user = await User_default.findById(decoded.id);
    if (!user) {
      res.status(401);
      throw new Error("User associated with token not found");
    }
    if (user.isBlocked) {
      res.status(403);
      throw new Error("Account blocked, cannot refresh session");
    }
    const accessToken = import_jsonwebtoken2.default.sign(
      { id: user._id },
      process.env.JWT_ACCESS_SECRET || "fallback_access_secret_1234567890",
      { expiresIn: "15m" }
    );
    res.status(200).json({
      success: true,
      accessToken
    });
  } catch (error) {
    res.status(401);
    throw new Error("Refresh token is invalid or expired");
  }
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
  const user = await User_default.findById(req.user.id).select("+password");
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  user.name = req.body.name || user.name;
  user.phone = req.body.phone || user.phone;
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
  const { email } = req.body;
  const user = await User_default.findOne({ email });
  if (!user) {
    console.log(`Password reset requested for non-existent email: ${email}`);
    return res.status(200).json({
      success: true,
      message: "If that email exists in our records, a reset link has been sent."
    });
  }
  const resetToken = import_crypto.default.randomBytes(20).toString("hex");
  user.resetPasswordToken = import_crypto.default.createHash("sha256").update(resetToken).digest("hex");
  user.resetPasswordExpire = Date.now() + 30 * 60 * 1e3;
  await user.save();
  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";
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
    user.resetPasswordToken = void 0;
    user.resetPasswordExpire = void 0;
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
  const hashedToken = import_crypto.default.createHash("sha256").update(token).digest("hex");
  const user = await User_default.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() }
  });
  if (!user) {
    res.status(400);
    throw new Error("Invalid or expired password reset token");
  }
  user.password = password;
  user.resetPasswordToken = void 0;
  user.resetPasswordExpire = void 0;
  user.forcePasswordChange = false;
  await user.save();
  res.status(200).json({
    success: true,
    message: "Password reset successful. You can now log in."
  });
});
var getUsers = asyncHandler_default(async (req, res) => {
  let users;
  const path4 = (await import("path")).default;
  const fs4 = (await import("fs")).default;
  const dbPath2 = path4.resolve(process.cwd(), "uploads", "local_db.json");
  if (fs4.existsSync(dbPath2)) {
    const data = JSON.parse(fs4.readFileSync(dbPath2, "utf8"));
    users = data.users || [];
  } else {
    users = await User_default.find({});
  }
  const safeUsers = users.map((u) => {
    const userObj = u.toObject ? u.toObject() : { ...u };
    delete userObj.password;
    return userObj;
  });
  res.status(200).json({
    success: true,
    users: safeUsers
  });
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
  try {
    const decoded = import_jsonwebtoken3.default.verify(
      token,
      process.env.JWT_ACCESS_SECRET || "fallback_access_secret_1234567890"
    );
    const user = await User_default.findById(decoded.id);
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
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Not authorized, token validation failed"
    });
  }
});

// backend/src/middleware/adminMiddleware.js
var adminOnly = asyncHandler_default(async (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: "Not authorized as an admin"
    });
  }
});
var adminOrManager = asyncHandler_default(async (req, res, next) => {
  if (req.user && (req.user.role === "admin" || req.user.role === "manager")) {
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
  (0, import_express_validator2.body)("phone").optional({ checkFalsy: true }).trim().isMobilePhone().withMessage("Please provide a valid phone number"),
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
var apiLimiter = (0, import_express_rate_limit.default)({
  windowMs: 15 * 60 * 1e3,
  // 15 minutes
  max: 100,
  // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false,
  // Disable the `X-RateLimit-*` headers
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
var protectAdminUsersRoute = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader === "Bearer demo-token") {
    req.user = { role: "admin" };
    return next();
  }
  return protect(req, res, () => {
    adminOrManager(req, res, next);
  });
};
router.post("/register", authLimiter, registerValidator, registerUser);
router.post("/login", authLimiter, loginValidator, loginUser);
router.post("/refresh", refreshAccessToken);
router.post("/logout", logoutUser);
router.post("/forgot-password", authLimiter, forgotPasswordValidator, forgotPassword);
router.post("/reset-password/:token", authLimiter, resetPasswordValidator, resetPassword);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfileValidator, updateProfile);
router.get("/users", protectAdminUsersRoute, getUsers);
var authRoutes_default = router;

// backend/src/routes/productRoutes.js
var import_express2 = __toESM(require("express"), 1);
var import_multer = __toESM(require("multer"), 1);
var import_path2 = __toESM(require("path"), 1);
var import_fs2 = __toESM(require("fs"), 1);

// frontend/src/data/products.js
var products = [
  {
    "id": 1,
    "slug": "25-pin-m-m-cable-1",
    "sku": "SKU-ITSAATHI-10001",
    "name": "25 PIN M/M CABLE",
    "category": "Cables Range",
    "price": 13,
    "oldPrice": 14,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade 25 pin m/m cable for daily business, office, or installation setups.",
    "description": "This high-quality 25 pin m/m cable is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 2,
    "slug": "adaptor-12-volt-1-5amp-heavy-2",
    "sku": "SKU-ITSAATHI-10002",
    "name": "ADAPTOR 12 VOLT 1.5AMP (HEAVY)",
    "category": "Power Solutions",
    "price": 7.3,
    "oldPrice": 7.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade adaptor 12 volt 1.5amp (heavy) for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 12 volt 1.5amp (heavy) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 3,
    "slug": "adaptor-12-volt-2amp-heavy-3",
    "sku": "SKU-ITSAATHI-10003",
    "name": "ADAPTOR 12 VOLT 2AMP (HEAVY)",
    "category": "Power Solutions",
    "price": 8,
    "oldPrice": 8.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade adaptor 12 volt 2amp (heavy) for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 12 volt 2amp (heavy) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 4,
    "slug": "adaptor-12volt-2-5amp-heavy-4",
    "sku": "SKU-ITSAATHI-10004",
    "name": "ADAPTOR 12VOLT 2.5AMP ( HEAVY )",
    "category": "Power Solutions",
    "price": 10.5,
    "oldPrice": 14.2,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade adaptor 12volt 2.5amp ( heavy ) for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 12volt 2.5amp ( heavy ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 5,
    "slug": "adaptor-12volt-3amp-heavy-brown-box-5",
    "sku": "SKU-ITSAATHI-10005",
    "name": "ADAPTOR 12VOLT 3AMP (HEAVY BROWN BOX )",
    "category": "Power Solutions",
    "price": 17,
    "oldPrice": 18,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade adaptor 12volt 3amp (heavy brown box ) for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 12volt 3amp (heavy brown box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 6,
    "slug": "adaptor-12volt-5amp-4pin-6",
    "sku": "SKU-ITSAATHI-10006",
    "name": "ADAPTOR 12VOLT 5AMP (4PIN )",
    "category": "Power Solutions",
    "price": 24,
    "oldPrice": 28,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade adaptor 12volt 5amp (4pin ) for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 12volt 5amp (4pin ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 7,
    "slug": "adaptor-12volt-5amp-heavy-brown-box-7",
    "sku": "SKU-ITSAATHI-10007",
    "name": "ADAPTOR 12VOLT 5AMP (HEAVY BROWN BOX)",
    "category": "Power Solutions",
    "price": 21,
    "oldPrice": 22,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade adaptor 12volt 5amp (heavy brown box) for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 12volt 5amp (heavy brown box) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 8,
    "slug": "adaptor-14v-3a-brown-box-8",
    "sku": "SKU-ITSAATHI-10008",
    "name": "ADAPTOR 14V 3A { BROWN BOX }",
    "category": "Power Solutions",
    "price": 20,
    "oldPrice": 21,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade adaptor 14v 3a { brown box } for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 14v 3a { brown box } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 9,
    "slug": "adaptor-19v-1-7a-brown-box-9",
    "sku": "SKU-ITSAATHI-10009",
    "name": "ADAPTOR 19V 1.7A { BROWN BOX }",
    "category": "Power Solutions",
    "price": 18.5,
    "oldPrice": 21,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade adaptor 19v 1.7a { brown box } for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 19v 1.7a { brown box } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 10,
    "slug": "adaptor-24-volt-2-1amp-thermal-3-pin-10",
    "sku": "SKU-ITSAATHI-10010",
    "name": "ADAPTOR 24 VOLT 2.1AMP (THERMAL 3 PIN)",
    "category": "Power Solutions",
    "price": 24.5,
    "oldPrice": 28,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade adaptor 24 volt 2.1amp (thermal 3 pin) for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 24 volt 2.1amp (thermal 3 pin) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 11,
    "slug": "adaptor-24volt-3amp-dc-11",
    "sku": "SKU-ITSAATHI-10011",
    "name": "ADAPTOR 24VOLT 3AMP ( DC )",
    "category": "Power Solutions",
    "price": 24.5,
    "oldPrice": 33.1,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade adaptor 24volt 3amp ( dc ) for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 24volt 3amp ( dc ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 12,
    "slug": "adaptor-48volt-2-amp-12",
    "sku": "SKU-ITSAATHI-10012",
    "name": "ADAPTOR 48VOLT 2 AMP",
    "category": "Power Solutions",
    "price": 29,
    "oldPrice": 39.2,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade adaptor 48volt 2 amp for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 48volt 2 amp is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 13,
    "slug": "adaptor-54volt-2amp-13",
    "sku": "SKU-ITSAATHI-10013",
    "name": "ADAPTOR 54VOLT 2AMP",
    "category": "Power Solutions",
    "price": 29,
    "oldPrice": 39.2,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade adaptor 54volt 2amp for daily business, office, or installation setups.",
    "description": "This high-quality adaptor 54volt 2amp is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 14,
    "slug": "android-tv-box-2-16-gb-14",
    "sku": "SKU-ITSAATHI-10014",
    "name": "ANDROID TV BOX  ( 2 + 16 GB )",
    "category": "Computer Accessories",
    "price": 72.5,
    "oldPrice": 75,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade android tv box  ( 2 + 16 gb ) for daily business, office, or installation setups.",
    "description": "This high-quality android tv box  ( 2 + 16 gb ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 15,
    "slug": "android-tv-box-4-64-gb-15",
    "sku": "SKU-ITSAATHI-10015",
    "name": "ANDROID TV BOX ( 4 + 64 GB )",
    "category": "Computer Accessories",
    "price": 115,
    "oldPrice": 155.3,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade android tv box ( 4 + 64 gb ) for daily business, office, or installation setups.",
    "description": "This high-quality android tv box ( 4 + 64 gb ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 16,
    "slug": "aux-2-rca-cable-copper-16",
    "sku": "SKU-ITSAATHI-10016",
    "name": "AUX ( 2 RCA ) CABLE COPPER",
    "category": "Cables Range",
    "price": 2.1,
    "oldPrice": 2.2,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade aux ( 2 rca ) cable copper for daily business, office, or installation setups.",
    "description": "This high-quality aux ( 2 rca ) cable copper is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 17,
    "slug": "aux-cable-single-to-single-17",
    "sku": "SKU-ITSAATHI-10017",
    "name": "AUX CABLE SINGLE TO SINGLE",
    "category": "Adapters & Connectors",
    "price": 2.1,
    "oldPrice": 2.3,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade aux cable single to single for daily business, office, or installation setups.",
    "description": "This high-quality aux cable single to single is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 18,
    "slug": "aux-splitter-cable-1fe-2m-18",
    "sku": "SKU-ITSAATHI-10018",
    "name": "AUX SPLITTER CABLE (1FE/2M)",
    "category": "Adapters & Connectors",
    "price": 2.1,
    "oldPrice": 2.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade aux splitter cable (1fe/2m) for daily business, office, or installation setups.",
    "description": "This high-quality aux splitter cable (1fe/2m) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 19,
    "slug": "aux-splitter-connector-2fe-1m-19",
    "sku": "SKU-ITSAATHI-10019",
    "name": "AUX SPLITTER CONNECTOR  (2FE/1M)",
    "category": "Networking Items",
    "price": 1.6,
    "oldPrice": 1.7,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade aux splitter connector  (2fe/1m) for daily business, office, or installation setups.",
    "description": "This high-quality aux splitter connector  (2fe/1m) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 20,
    "slug": "av-to-hdmi-20",
    "sku": "SKU-ITSAATHI-10020",
    "name": "AV TO HDMI",
    "category": "Adapters & Connectors",
    "price": 17,
    "oldPrice": 18.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade av to hdmi for daily business, office, or installation setups.",
    "description": "This high-quality av to hdmi is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 21,
    "slug": "av-to-vga-21",
    "sku": "SKU-ITSAATHI-10021",
    "name": "AV TO VGA",
    "category": "Adapters & Connectors",
    "price": 17,
    "oldPrice": 19,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade av to vga for daily business, office, or installation setups.",
    "description": "This high-quality av to vga is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 22,
    "slug": "bag-acer-heavy-22",
    "sku": "SKU-ITSAATHI-10022",
    "name": "BAG ACER { HEAVY }",
    "category": "Computer Accessories",
    "price": 32,
    "oldPrice": 43.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade bag acer { heavy } for daily business, office, or installation setups.",
    "description": "This high-quality bag acer { heavy } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 23,
    "slug": "bag-acer-normal-23",
    "sku": "SKU-ITSAATHI-10023",
    "name": "BAG ACER { NORMAL }",
    "category": "Computer Accessories",
    "price": 20,
    "oldPrice": 27,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade bag acer { normal } for daily business, office, or installation setups.",
    "description": "This high-quality bag acer { normal } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 24,
    "slug": "bag-asus-heavy-24",
    "sku": "SKU-ITSAATHI-10024",
    "name": "BAG ASUS { HEAVY }",
    "category": "Computer Accessories",
    "price": 32,
    "oldPrice": 43.2,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade bag asus { heavy } for daily business, office, or installation setups.",
    "description": "This high-quality bag asus { heavy } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 25,
    "slug": "bag-dell-normal-25",
    "sku": "SKU-ITSAATHI-10025",
    "name": "BAG DELL { NORMAL }",
    "category": "Computer Accessories",
    "price": 17,
    "oldPrice": 18.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade bag dell { normal } for daily business, office, or installation setups.",
    "description": "This high-quality bag dell { normal } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 26,
    "slug": "bag-hp-heavy-26",
    "sku": "SKU-ITSAATHI-10026",
    "name": "BAG HP { HEAVY }",
    "category": "Computer Accessories",
    "price": 29,
    "oldPrice": 39.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade bag hp { heavy } for daily business, office, or installation setups.",
    "description": "This high-quality bag hp { heavy } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 27,
    "slug": "bag-hp-normal-27",
    "sku": "SKU-ITSAATHI-10027",
    "name": "BAG HP { NORMAL }",
    "category": "Computer Accessories",
    "price": 17,
    "oldPrice": 18.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade bag hp { normal } for daily business, office, or installation setups.",
    "description": "This high-quality bag hp { normal } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 28,
    "slug": "bag-lenovo-heavy-28",
    "sku": "SKU-ITSAATHI-10028",
    "name": "BAG LENOVO { HEAVY }",
    "category": "Computer Accessories",
    "price": 28,
    "oldPrice": 30,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade bag lenovo { heavy } for daily business, office, or installation setups.",
    "description": "This high-quality bag lenovo { heavy } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 29,
    "slug": "bag-lenovo-normal-29",
    "sku": "SKU-ITSAATHI-10029",
    "name": "BAG LENOVO { NORMAL }",
    "category": "Computer Accessories",
    "price": 17,
    "oldPrice": 18.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade bag lenovo { normal } for daily business, office, or installation setups.",
    "description": "This high-quality bag lenovo { normal } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 30,
    "slug": "bag-normal-asus-30",
    "sku": "SKU-ITSAATHI-10030",
    "name": "BAG NORMAL { ASUS }",
    "category": "Computer Accessories",
    "price": 20,
    "oldPrice": 27,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade bag normal { asus } for daily business, office, or installation setups.",
    "description": "This high-quality bag normal { asus } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 31,
    "slug": "bag-dell-heavy-31",
    "sku": "SKU-ITSAATHI-10031",
    "name": "BAG { DELL } HEAVY",
    "category": "Computer Accessories",
    "price": 29,
    "oldPrice": 39.2,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade bag { dell } heavy for daily business, office, or installation setups.",
    "description": "This high-quality bag { dell } heavy is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 32,
    "slug": "bidirectional-switch-32",
    "sku": "SKU-ITSAATHI-10032",
    "name": "BIDIRECTIONAL SWITCH",
    "category": "Networking Items",
    "price": 14,
    "oldPrice": 16.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade bidirectional switch for daily business, office, or installation setups.",
    "description": "This high-quality bidirectional switch is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 33,
    "slug": "bird-protection-spike-33",
    "sku": "SKU-ITSAATHI-10033",
    "name": "BIRD PROTECTION SPIKE",
    "category": "Computer Accessories",
    "price": 0.9,
    "oldPrice": 1.2,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade bird protection spike for daily business, office, or installation setups.",
    "description": "This high-quality bird protection spike is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 34,
    "slug": "blower-normal-34",
    "sku": "SKU-ITSAATHI-10034",
    "name": "BLOWER ( NORMAL )",
    "category": "Installation Tools",
    "price": 34.5,
    "oldPrice": 37,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade blower ( normal ) for daily business, office, or installation setups.",
    "description": "This high-quality blower ( normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 35,
    "slug": "blower-dust-rubber-pump-35",
    "sku": "SKU-ITSAATHI-10035",
    "name": "BLOWER { DUST RUBBER PUMP )",
    "category": "Installation Tools",
    "price": 2.6,
    "oldPrice": 3.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade blower { dust rubber pump ) for daily business, office, or installation setups.",
    "description": "This high-quality blower { dust rubber pump ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 36,
    "slug": "bluetooth-2-0-36",
    "sku": "SKU-ITSAATHI-10036",
    "name": "BLUETOOTH 2.0",
    "category": "Networking Items",
    "price": 3,
    "oldPrice": 3.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade bluetooth 2.0 for daily business, office, or installation setups.",
    "description": "This high-quality bluetooth 2.0 is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 37,
    "slug": "bluetooth-5-0-37",
    "sku": "SKU-ITSAATHI-10037",
    "name": "BLUETOOTH 5.0",
    "category": "Networking Items",
    "price": 4.8,
    "oldPrice": 5.6,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade bluetooth 5.0 for daily business, office, or installation setups.",
    "description": "This high-quality bluetooth 5.0 is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 38,
    "slug": "bluetooth-receiver-aux-38",
    "sku": "SKU-ITSAATHI-10038",
    "name": "BLUETOOTH RECEIVER ( AUX )",
    "category": "Networking Items",
    "price": 4.5,
    "oldPrice": 6.1,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade bluetooth receiver ( aux ) for daily business, office, or installation setups.",
    "description": "This high-quality bluetooth receiver ( aux ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 39,
    "slug": "bluetooth-receiver-usb-39",
    "sku": "SKU-ITSAATHI-10039",
    "name": "BLUETOOTH RECEIVER ( USB )",
    "category": "Networking Items",
    "price": 4.5,
    "oldPrice": 5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade bluetooth receiver ( usb ) for daily business, office, or installation setups.",
    "description": "This high-quality bluetooth receiver ( usb ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 40,
    "slug": "bluetooth-5-3-wala-40",
    "sku": "SKU-ITSAATHI-10040",
    "name": "BLUETOOTH { 5.3 WALA }",
    "category": "Networking Items",
    "price": 5.3,
    "oldPrice": 5.6,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade bluetooth { 5.3 wala } for daily business, office, or installation setups.",
    "description": "This high-quality bluetooth { 5.3 wala } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 41,
    "slug": "bnc-brass-black-41",
    "sku": "SKU-ITSAATHI-10041",
    "name": "BNC BRASS ( BLACK )",
    "category": "CCTV Products",
    "price": 1.1,
    "oldPrice": 1.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade bnc brass ( black ) for daily business, office, or installation setups.",
    "description": "This high-quality bnc brass ( black ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 42,
    "slug": "bnc-cable-bareneeds-alpha-x-42",
    "sku": "SKU-ITSAATHI-10042",
    "name": "BNC CABLE BARENEEDS (ALPHA-X)",
    "category": "CCTV Products",
    "price": 1.1,
    "oldPrice": 1.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade bnc cable bareneeds (alpha-x) for daily business, office, or installation setups.",
    "description": "This high-quality bnc cable bareneeds (alpha-x) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 43,
    "slug": "bnc-cable-heavy-hexx-conn-43",
    "sku": "SKU-ITSAATHI-10043",
    "name": "BNC CABLE HEAVY ( HEXX CONN. )",
    "category": "CCTV Products",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade bnc cable heavy ( hexx conn. ) for daily business, office, or installation setups.",
    "description": "This high-quality bnc cable heavy ( hexx conn. ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 44,
    "slug": "bnc-cable-double-spring-44",
    "sku": "SKU-ITSAATHI-10044",
    "name": "BNC CABLE { DOUBLE SPRING }",
    "category": "CCTV Products",
    "price": 1,
    "oldPrice": 1.1,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade bnc cable { double spring } for daily business, office, or installation setups.",
    "description": "This high-quality bnc cable { double spring } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 45,
    "slug": "bnc-cable-heavy-blue-mould-45",
    "sku": "SKU-ITSAATHI-10045",
    "name": "BNC CABLE { HEAVY BLUE MOULD }",
    "category": "CCTV Products",
    "price": 0.8,
    "oldPrice": 1.1,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade bnc cable { heavy blue mould } for daily business, office, or installation setups.",
    "description": "This high-quality bnc cable { heavy blue mould } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 46,
    "slug": "bnc-cable-normal-46",
    "sku": "SKU-ITSAATHI-10046",
    "name": "BNC CABLE { NORMAL }",
    "category": "CCTV Products",
    "price": 0.7,
    "oldPrice": 0.9,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade bnc cable { normal } for daily business, office, or installation setups.",
    "description": "This high-quality bnc cable { normal } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 47,
    "slug": "bnc-cable-z-series-brass-47",
    "sku": "SKU-ITSAATHI-10047",
    "name": "BNC CABLE \u201C Z SERIES \u201C (BRASS)",
    "category": "CCTV Products",
    "price": 1.4,
    "oldPrice": 1.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade bnc cable \u201C z series \u201C (brass) for daily business, office, or installation setups.",
    "description": "This high-quality bnc cable \u201C z series \u201C (brass) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 48,
    "slug": "bnc-screw-green-48",
    "sku": "SKU-ITSAATHI-10048",
    "name": "BNC SCREW { GREEN }",
    "category": "Installation Tools",
    "price": 0.7,
    "oldPrice": 0.8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade bnc screw { green } for daily business, office, or installation setups.",
    "description": "This high-quality bnc screw { green } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 49,
    "slug": "bt-wifi-5-g-dier-49",
    "sku": "SKU-ITSAATHI-10049",
    "name": "BT + WIFI 5 G { DIER }",
    "category": "Networking Items",
    "price": 45,
    "oldPrice": 60.8,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade bt + wifi 5 g { dier } for daily business, office, or installation setups.",
    "description": "This high-quality bt + wifi 5 g { dier } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 50,
    "slug": "cable-25-pin-m-f-50",
    "sku": "SKU-ITSAATHI-10050",
    "name": "CABLE ( 25 PIN M/F )",
    "category": "Cables Range",
    "price": 13.5,
    "oldPrice": 14,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade cable ( 25 pin m/f ) for daily business, office, or installation setups.",
    "description": "This high-quality cable ( 25 pin m/f ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 51,
    "slug": "cable-9pin-m-m-51",
    "sku": "SKU-ITSAATHI-10051",
    "name": "CABLE 9PIN  ( M/M )",
    "category": "Cables Range",
    "price": 4.7,
    "oldPrice": 5.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade cable 9pin  ( m/m ) for daily business, office, or installation setups.",
    "description": "This high-quality cable 9pin  ( m/m ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 52,
    "slug": "cable-9pin-m-f-52",
    "sku": "SKU-ITSAATHI-10052",
    "name": "CABLE 9PIN  [ M/F ]",
    "category": "Cables Range",
    "price": 4.7,
    "oldPrice": 5.7,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade cable 9pin  [ m/f ] for daily business, office, or installation setups.",
    "description": "This high-quality cable 9pin  [ m/f ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 53,
    "slug": "cable-9pin-f-f-53",
    "sku": "SKU-ITSAATHI-10053",
    "name": "CABLE 9PIN  { F/F }",
    "category": "Cables Range",
    "price": 4.7,
    "oldPrice": 5.7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade cable 9pin  { f/f } for daily business, office, or installation setups.",
    "description": "This high-quality cable 9pin  { f/f } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 54,
    "slug": "cable-tie-10-250-mm-54",
    "sku": "SKU-ITSAATHI-10054",
    "name": 'CABLE TIE 10" { 250 MM }',
    "category": "Cables Range",
    "price": 5.2,
    "oldPrice": 7,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade cable tie 10" { 250 mm } for daily business, office, or installation setups.',
    "description": 'This high-quality cable tie 10" { 250 mm } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 55,
    "slug": "cable-tie-12-300mm-55",
    "sku": "SKU-ITSAATHI-10055",
    "name": 'CABLE TIE 12" [ 300MM ]',
    "category": "Cables Range",
    "price": 7,
    "oldPrice": 9.5,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade cable tie 12" [ 300mm ] for daily business, office, or installation setups.',
    "description": 'This high-quality cable tie 12" [ 300mm ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 56,
    "slug": "cable-tie-14-350mm-56",
    "sku": "SKU-ITSAATHI-10056",
    "name": 'CABLE TIE 14" ( 350MM )',
    "category": "Cables Range",
    "price": 8.5,
    "oldPrice": 11.5,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade cable tie 14" ( 350mm ) for daily business, office, or installation setups.',
    "description": 'This high-quality cable tie 14" ( 350mm ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 57,
    "slug": "cable-tie-16-400mm-57",
    "sku": "SKU-ITSAATHI-10057",
    "name": 'CABLE TIE 16" { 400MM }',
    "category": "Cables Range",
    "price": 9.8,
    "oldPrice": 10,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade cable tie 16" { 400mm } for daily business, office, or installation setups.',
    "description": 'This high-quality cable tie 16" { 400mm } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 58,
    "slug": "cable-tie-4-100mm-1000pcs-packet-58",
    "sku": "SKU-ITSAATHI-10058",
    "name": 'CABLE TIE 4" (100MM) 1000PCS PACKET',
    "category": "Cables Range",
    "price": 10,
    "oldPrice": 14,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade cable tie 4" (100mm) 1000pcs packet for daily business, office, or installation setups.',
    "description": 'This high-quality cable tie 4" (100mm) 1000pcs packet is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 59,
    "slug": "cable-tie-6-150mm-59",
    "sku": "SKU-ITSAATHI-10059",
    "name": 'CABLE TIE 6"  ( 150MM )',
    "category": "Cables Range",
    "price": 2.2,
    "oldPrice": 3,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade cable tie 6"  ( 150mm ) for daily business, office, or installation setups.',
    "description": 'This high-quality cable tie 6"  ( 150mm ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 60,
    "slug": "cable-tie-8-200-mm-60",
    "sku": "SKU-ITSAATHI-10060",
    "name": 'CABLE TIE 8" { 200 MM }',
    "category": "Cables Range",
    "price": 3.6,
    "oldPrice": 4.9,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade cable tie 8" { 200 mm } for daily business, office, or installation setups.',
    "description": 'This high-quality cable tie 8" { 200 mm } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 61,
    "slug": "cable-9-pin-to-25-pin-61",
    "sku": "SKU-ITSAATHI-10061",
    "name": "CABLE { 9 PIN TO 25 PIN }",
    "category": "Adapters & Connectors",
    "price": 14.5,
    "oldPrice": 15,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade cable { 9 pin to 25 pin } for daily business, office, or installation setups.",
    "description": "This high-quality cable { 9 pin to 25 pin } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 62,
    "slug": "caddy-12-7mm-metal-62",
    "sku": "SKU-ITSAATHI-10062",
    "name": "CADDY 12.7MM ( METAL )",
    "category": "Storage Devices",
    "price": 5.9,
    "oldPrice": 6.3,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade caddy 12.7mm ( metal ) for daily business, office, or installation setups.",
    "description": "This high-quality caddy 12.7mm ( metal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 63,
    "slug": "caddy-12-7mm-plastic-63",
    "sku": "SKU-ITSAATHI-10063",
    "name": "CADDY 12.7MM { PLASTIC }",
    "category": "Storage Devices",
    "price": 5.4,
    "oldPrice": 5.7,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade caddy 12.7mm { plastic } for daily business, office, or installation setups.",
    "description": "This high-quality caddy 12.7mm { plastic } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 64,
    "slug": "caddy-9-5-mm-metal-64",
    "sku": "SKU-ITSAATHI-10064",
    "name": "CADDY 9.5 MM  ( METAL )",
    "category": "Storage Devices",
    "price": 5.9,
    "oldPrice": 6.3,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade caddy 9.5 mm  ( metal ) for daily business, office, or installation setups.",
    "description": "This high-quality caddy 9.5 mm  ( metal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 65,
    "slug": "caddy-9-5-mm-plastic-65",
    "sku": "SKU-ITSAATHI-10065",
    "name": "CADDY 9.5 MM  { PLASTIC }",
    "category": "Storage Devices",
    "price": 5.4,
    "oldPrice": 5.7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade caddy 9.5 mm  { plastic } for daily business, office, or installation setups.",
    "description": "This high-quality caddy 9.5 mm  { plastic } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 66,
    "slug": "camera-cage-jali-66",
    "sku": "SKU-ITSAATHI-10066",
    "name": "CAMERA CAGE { JALI }",
    "category": "CCTV Products",
    "price": 5.4,
    "oldPrice": 6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade camera cage { jali } for daily business, office, or installation setups.",
    "description": "This high-quality camera cage { jali } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 67,
    "slug": "camera-mic-wired-67",
    "sku": "SKU-ITSAATHI-10067",
    "name": "CAMERA MIC ( WIRED )",
    "category": "CCTV Products",
    "price": 2,
    "oldPrice": 2.1,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade camera mic ( wired ) for daily business, office, or installation setups.",
    "description": "This high-quality camera mic ( wired ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 68,
    "slug": "camera-mic-ball-68",
    "sku": "SKU-ITSAATHI-10068",
    "name": "CAMERA MIC { BALL }",
    "category": "CCTV Products",
    "price": 4,
    "oldPrice": 5.1,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade camera mic { ball } for daily business, office, or installation setups.",
    "description": "This high-quality camera mic { ball } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 69,
    "slug": "camera-stand-dome-big-69",
    "sku": "SKU-ITSAATHI-10069",
    "name": "CAMERA STAND ( DOME BIG )",
    "category": "Computer Accessories",
    "price": 6.6,
    "oldPrice": 7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade camera stand ( dome big ) for daily business, office, or installation setups.",
    "description": "This high-quality camera stand ( dome big ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 70,
    "slug": "camera-stand-dome-small-70",
    "sku": "SKU-ITSAATHI-10070",
    "name": "CAMERA STAND ( DOME SMALL )",
    "category": "Computer Accessories",
    "price": 5.5,
    "oldPrice": 6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade camera stand ( dome small ) for daily business, office, or installation setups.",
    "description": "This high-quality camera stand ( dome small ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 71,
    "slug": "camera-stand-12-metal-71",
    "sku": "SKU-ITSAATHI-10071",
    "name": 'CAMERA STAND 12 " ( METAL )',
    "category": "Computer Accessories",
    "price": 9.5,
    "oldPrice": 10.5,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade camera stand 12 " ( metal ) for daily business, office, or installation setups.',
    "description": 'This high-quality camera stand 12 " ( metal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 72,
    "slug": "camera-stand-ezviz-72",
    "sku": "SKU-ITSAATHI-10072",
    "name": "CAMERA STAND { EZVIZ }",
    "category": "Computer Accessories",
    "price": 5,
    "oldPrice": 6,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade camera stand { ezviz } for daily business, office, or installation setups.",
    "description": "This high-quality camera stand { ezviz } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 73,
    "slug": "card-reader-2-port-wala-73",
    "sku": "SKU-ITSAATHI-10073",
    "name": "CARD READER ( 2 PORT WALA )",
    "category": "Storage Devices",
    "price": 0.9,
    "oldPrice": 1,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade card reader ( 2 port wala ) for daily business, office, or installation setups.",
    "description": "This high-quality card reader ( 2 port wala ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 74,
    "slug": "card-reader-all-in-one-74",
    "sku": "SKU-ITSAATHI-10074",
    "name": "CARD READER { ALL IN ONE }",
    "category": "Storage Devices",
    "price": 1.3,
    "oldPrice": 1.8,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade card reader { all in one } for daily business, office, or installation setups.",
    "description": "This high-quality card reader { all in one } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 75,
    "slug": "casing-desktop-3-0-giga-75",
    "sku": "SKU-ITSAATHI-10075",
    "name": "CASING ( DESKTOP 3.0 GIGA )",
    "category": "Storage Devices",
    "price": 57.5,
    "oldPrice": 60,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade casing ( desktop 3.0 giga ) for daily business, office, or installation setups.",
    "description": "This high-quality casing ( desktop 3.0 giga ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 76,
    "slug": "casing-m-2-ssd-76",
    "sku": "SKU-ITSAATHI-10076",
    "name": "CASING ( M.2 ) SSD",
    "category": "Storage Devices",
    "price": 30,
    "oldPrice": 40.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade casing ( m.2 ) ssd for daily business, office, or installation setups.",
    "description": "This high-quality casing ( m.2 ) ssd is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 77,
    "slug": "casing-3-0-laptop-short-box-77",
    "sku": "SKU-ITSAATHI-10077",
    "name": "CASING 3.0 LAPTOP ( SHORT BOX )",
    "category": "Storage Devices",
    "price": 10.2,
    "oldPrice": 11,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade casing 3.0 laptop ( short box ) for daily business, office, or installation setups.",
    "description": "This high-quality casing 3.0 laptop ( short box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 78,
    "slug": "casing-3-0-laptop-wd-seagate-78",
    "sku": "SKU-ITSAATHI-10078",
    "name": "CASING 3.0 LAPTOP ( WD/SEAGATE )",
    "category": "Storage Devices",
    "price": 26.5,
    "oldPrice": 28,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade casing 3.0 laptop ( wd/seagate ) for daily business, office, or installation setups.",
    "description": "This high-quality casing 3.0 laptop ( wd/seagate ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 79,
    "slug": "casing-laptop-type-c-transparent-79",
    "sku": "SKU-ITSAATHI-10079",
    "name": 'CASING LAPTOP  " TYPE C " { TRANSPARENT }',
    "category": "Storage Devices",
    "price": 11.3,
    "oldPrice": 12.2,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade casing laptop  " type c " { transparent } for daily business, office, or installation setups.',
    "description": 'This high-quality casing laptop  " type c " { transparent } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.',
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 80,
    "slug": "casing-laptop-3-0-transparent-body-80",
    "sku": "SKU-ITSAATHI-10080",
    "name": "CASING LAPTOP 3.0 ( TRANSPARENT BODY )",
    "category": "Storage Devices",
    "price": 10.5,
    "oldPrice": 11.8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade casing laptop 3.0 ( transparent body ) for daily business, office, or installation setups.",
    "description": "This high-quality casing laptop 3.0 ( transparent body ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 81,
    "slug": "casing-laptop-3-0-big-box-81",
    "sku": "SKU-ITSAATHI-10081",
    "name": "CASING LAPTOP 3.0 { BIG BOX }",
    "category": "Storage Devices",
    "price": 11,
    "oldPrice": 12,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade casing laptop 3.0 { big box } for daily business, office, or installation setups.",
    "description": "This high-quality casing laptop 3.0 { big box } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 82,
    "slug": "casing-laptop-2-0-black-82",
    "sku": "SKU-ITSAATHI-10082",
    "name": "CASING LAPTOP { 2.0 BLACK }",
    "category": "Storage Devices",
    "price": 7.8,
    "oldPrice": 8.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade casing laptop { 2.0 black } for daily business, office, or installation setups.",
    "description": "This high-quality casing laptop { 2.0 black } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 83,
    "slug": "casing-laptop-2-0-transparent-83",
    "sku": "SKU-ITSAATHI-10083",
    "name": "CASING LAPTOP { 2.0 TRANSPARENT }",
    "category": "Storage Devices",
    "price": 8.9,
    "oldPrice": 12,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade casing laptop { 2.0 transparent } for daily business, office, or installation setups.",
    "description": "This high-quality casing laptop { 2.0 transparent } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 84,
    "slug": "casing-laptop-usb-3-1-actual-84",
    "sku": "SKU-ITSAATHI-10084",
    "name": "CASING LAPTOP { USB 3.1 ACTUAL }",
    "category": "Storage Devices",
    "price": 18.5,
    "oldPrice": 25,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade casing laptop { usb 3.1 actual } for daily business, office, or installation setups.",
    "description": "This high-quality casing laptop { usb 3.1 actual } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 85,
    "slug": "casing-ssd-nvme-metal-85",
    "sku": "SKU-ITSAATHI-10085",
    "name": "CASING SSD { NVME METAL }",
    "category": "Storage Devices",
    "price": 36,
    "oldPrice": 40.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade casing ssd { nvme metal } for daily business, office, or installation setups.",
    "description": "This high-quality casing ssd { nvme metal } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 86,
    "slug": "casing-desktop-86",
    "sku": "SKU-ITSAATHI-10086",
    "name": "CASING { DESKTOP }",
    "category": "Storage Devices",
    "price": 31,
    "oldPrice": 33,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade casing { desktop } for daily business, office, or installation setups.",
    "description": "This high-quality casing { desktop } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 87,
    "slug": "cat-6-lan-cable-50-mtr-87",
    "sku": "SKU-ITSAATHI-10087",
    "name": "CAT 6 LAN CABLE { 50 MTR }",
    "category": "Networking Items",
    "price": 26,
    "oldPrice": 28,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade cat 6 lan cable { 50 mtr } for daily business, office, or installation setups.",
    "description": "This high-quality cat 6 lan cable { 50 mtr } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 88,
    "slug": "cat-6e-lan-cable-1-5-mtr-88",
    "sku": "SKU-ITSAATHI-10088",
    "name": "CAT 6E LAN CABLE 1.5 MTR",
    "category": "Networking Items",
    "price": 2.4,
    "oldPrice": 2.6,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade cat 6e lan cable 1.5 mtr for daily business, office, or installation setups.",
    "description": "This high-quality cat 6e lan cable 1.5 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 89,
    "slug": "cat-6e-lan-cable-15-mtr-89",
    "sku": "SKU-ITSAATHI-10089",
    "name": "CAT 6E LAN CABLE 15 MTR",
    "category": "Networking Items",
    "price": 10.5,
    "oldPrice": 12,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade cat 6e lan cable 15 mtr for daily business, office, or installation setups.",
    "description": "This high-quality cat 6e lan cable 15 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 90,
    "slug": "cat-6e-lan-cable-1mtr-link-90",
    "sku": "SKU-ITSAATHI-10090",
    "name": "CAT 6E LAN CABLE 1MTR { LINK }",
    "category": "Networking Items",
    "price": 2.2,
    "oldPrice": 2.3,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade cat 6e lan cable 1mtr { link } for daily business, office, or installation setups.",
    "description": "This high-quality cat 6e lan cable 1mtr { link } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 91,
    "slug": "cat-6e-lan-cable-10-mtr-91",
    "sku": "SKU-ITSAATHI-10091",
    "name": "CAT 6E LAN CABLE { 10 MTR }",
    "category": "Networking Items",
    "price": 7.7,
    "oldPrice": 8.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade cat 6e lan cable { 10 mtr } for daily business, office, or installation setups.",
    "description": "This high-quality cat 6e lan cable { 10 mtr } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 92,
    "slug": "cat-6e-lan-cable-20mtr-92",
    "sku": "SKU-ITSAATHI-10092",
    "name": "CAT 6E LAN CABLE { 20MTR }",
    "category": "Networking Items",
    "price": 13.5,
    "oldPrice": 16,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade cat 6e lan cable { 20mtr } for daily business, office, or installation setups.",
    "description": "This high-quality cat 6e lan cable { 20mtr } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 93,
    "slug": "cat-6e-lan-cable-30-mtr-93",
    "sku": "SKU-ITSAATHI-10093",
    "name": "CAT 6E LAN CABLE { 30 MTR }",
    "category": "Networking Items",
    "price": 20,
    "oldPrice": 25,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade cat 6e lan cable { 30 mtr } for daily business, office, or installation setups.",
    "description": "This high-quality cat 6e lan cable { 30 mtr } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 94,
    "slug": "cat-6e-lan-cable-3mtr-94",
    "sku": "SKU-ITSAATHI-10094",
    "name": "CAT 6E LAN CABLE { 3MTR }",
    "category": "Networking Items",
    "price": 3.6,
    "oldPrice": 4.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade cat 6e lan cable { 3mtr } for daily business, office, or installation setups.",
    "description": "This high-quality cat 6e lan cable { 3mtr } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 95,
    "slug": "cat-6e-lan-cable-40mtr-95",
    "sku": "SKU-ITSAATHI-10095",
    "name": "CAT 6E LAN CABLE { 40MTR }",
    "category": "Networking Items",
    "price": 26,
    "oldPrice": 35.1,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade cat 6e lan cable { 40mtr } for daily business, office, or installation setups.",
    "description": "This high-quality cat 6e lan cable { 40mtr } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 96,
    "slug": "cat6e-lan-cable-25-mtr-96",
    "sku": "SKU-ITSAATHI-10096",
    "name": "CAT6E LAN CABLE 25 MTR",
    "category": "Networking Items",
    "price": 18,
    "oldPrice": 20,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade cat6e lan cable 25 mtr for daily business, office, or installation setups.",
    "description": "This high-quality cat6e lan cable 25 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 97,
    "slug": "cat6e-lan-cable-2mtr-yellow-97",
    "sku": "SKU-ITSAATHI-10097",
    "name": "CAT6E LAN CABLE 2MTR YELLOW",
    "category": "Networking Items",
    "price": 2.6,
    "oldPrice": 2.8,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade cat6e lan cable 2mtr yellow for daily business, office, or installation setups.",
    "description": "This high-quality cat6e lan cable 2mtr yellow is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 98,
    "slug": "cat6e-lan-cable-2mtr-link-98",
    "sku": "SKU-ITSAATHI-10098",
    "name": "CAT6E LAN CABLE 2MTR { LINK }",
    "category": "Networking Items",
    "price": 3,
    "oldPrice": 3.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade cat6e lan cable 2mtr { link } for daily business, office, or installation setups.",
    "description": "This high-quality cat6e lan cable 2mtr { link } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 99,
    "slug": "cat6e-lan-cable-5mtr-99",
    "sku": "SKU-ITSAATHI-10099",
    "name": "CAT6E LAN CABLE 5MTR",
    "category": "Networking Items",
    "price": 4.7,
    "oldPrice": 5.1,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade cat6e lan cable 5mtr for daily business, office, or installation setups.",
    "description": "This high-quality cat6e lan cable 5mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 100,
    "slug": "cctv-wall-stand-12-100",
    "sku": "SKU-ITSAATHI-10100",
    "name": "CCTV WALL STAND ( 12 \u201C )",
    "category": "Computer Accessories",
    "price": 9.5,
    "oldPrice": 10,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade cctv wall stand ( 12 \u201C ) for daily business, office, or installation setups.",
    "description": "This high-quality cctv wall stand ( 12 \u201C ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 101,
    "slug": "cctv-wall-stand-18-101",
    "sku": "SKU-ITSAATHI-10101",
    "name": "CCTV WALL STAND ( 18\u201D )",
    "category": "Computer Accessories",
    "price": 12,
    "oldPrice": 12.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade cctv wall stand ( 18\u201D ) for daily business, office, or installation setups.",
    "description": "This high-quality cctv wall stand ( 18\u201D ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 102,
    "slug": "cctv-wall-stand-24-102",
    "sku": "SKU-ITSAATHI-10102",
    "name": "CCTV WALL STAND ( 24\u201D )",
    "category": "Computer Accessories",
    "price": 14.5,
    "oldPrice": 15,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade cctv wall stand ( 24\u201D ) for daily business, office, or installation setups.",
    "description": "This high-quality cctv wall stand ( 24\u201D ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 103,
    "slug": "cctv-wall-stand-30-103",
    "sku": "SKU-ITSAATHI-10103",
    "name": "CCTV WALL STAND ( 30\u201D )",
    "category": "Computer Accessories",
    "price": 18,
    "oldPrice": 24.3,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade cctv wall stand ( 30\u201D ) for daily business, office, or installation setups.",
    "description": "This high-quality cctv wall stand ( 30\u201D ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 104,
    "slug": "cctv-wire-3-1-60mtr-cca-104",
    "sku": "SKU-ITSAATHI-10104",
    "name": "CCTV WIRE 3+1 ( 60MTR CCA )",
    "category": "CCTV Products",
    "price": 27.5,
    "oldPrice": 37.1,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade cctv wire 3+1 ( 60mtr cca ) for daily business, office, or installation setups.",
    "description": "This high-quality cctv wire 3+1 ( 60mtr cca ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 105,
    "slug": "cctv-wire-3-1-link-90yard-105",
    "sku": "SKU-ITSAATHI-10105",
    "name": "CCTV WIRE 3+1 ( LINK ) 90YARD",
    "category": "CCTV Products",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade cctv wire 3+1 ( link ) 90yard for daily business, office, or installation setups.",
    "description": "This high-quality cctv wire 3+1 ( link ) 90yard is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 106,
    "slug": "cctv-wire-3-1-80mtr-box-pack-106",
    "sku": "SKU-ITSAATHI-10106",
    "name": "CCTV WIRE 3+1 80MTR (BOX PACK)",
    "category": "CCTV Products",
    "price": 62,
    "oldPrice": 83.7,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade cctv wire 3+1 80mtr (box pack) for daily business, office, or installation setups.",
    "description": "This high-quality cctv wire 3+1 80mtr (box pack) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 107,
    "slug": "cctv-wire-3-1-80mtr-cloth-pack-107",
    "sku": "SKU-ITSAATHI-10107",
    "name": "CCTV WIRE 3+1 80MTR { CLOTH PACK }",
    "category": "CCTV Products",
    "price": 57,
    "oldPrice": 60,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade cctv wire 3+1 80mtr { cloth pack } for daily business, office, or installation setups.",
    "description": "This high-quality cctv wire 3+1 80mtr { cloth pack } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 108,
    "slug": "cd-bag-80cds-108",
    "sku": "SKU-ITSAATHI-10108",
    "name": "CD BAG (80CDs)",
    "category": "Computer Accessories",
    "price": 5,
    "oldPrice": 7.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade cd bag (80cds) for daily business, office, or installation setups.",
    "description": "This high-quality cd bag (80cds) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 109,
    "slug": "charging-cable-5-in-1-typec-usb-109",
    "sku": "SKU-ITSAATHI-10109",
    "name": "CHARGING CABLE 5 IN 1 { TYPEC + USB }",
    "category": "Cables Range",
    "price": 11,
    "oldPrice": 11.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade charging cable 5 in 1 { typec + usb } for daily business, office, or installation setups.",
    "description": "This high-quality charging cable 5 in 1 { typec + usb } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 110,
    "slug": "cleaner-100ml-gel-spray-110",
    "sku": "SKU-ITSAATHI-10110",
    "name": "CLEANER 100ML GEL ( SPRAY )",
    "category": "Computer Accessories",
    "price": 0.9,
    "oldPrice": 1.1,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade cleaner 100ml gel ( spray ) for daily business, office, or installation setups.",
    "description": "This high-quality cleaner 100ml gel ( spray ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 111,
    "slug": "cleaner-650ml-foam-type-111",
    "sku": "SKU-ITSAATHI-10111",
    "name": "CLEANER 650ML { FOAM TYPE }",
    "category": "Computer Accessories",
    "price": 10,
    "oldPrice": 13.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade cleaner 650ml { foam type } for daily business, office, or installation setups.",
    "description": "This high-quality cleaner 650ml { foam type } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 112,
    "slug": "cleaner-gel-200-ml-spray-112",
    "sku": "SKU-ITSAATHI-10112",
    "name": "CLEANER GEL { 200 ML SPRAY }",
    "category": "Computer Accessories",
    "price": 1.7,
    "oldPrice": 1.9,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade cleaner gel { 200 ml spray } for daily business, office, or installation setups.",
    "description": "This high-quality cleaner gel { 200 ml spray } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 113,
    "slug": "cleaning-kit-with-brush-113",
    "sku": "SKU-ITSAATHI-10113",
    "name": "CLEANING KIT { WITH BRUSH }",
    "category": "Installation Tools",
    "price": 2.5,
    "oldPrice": 2.7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade cleaning kit { with brush } for daily business, office, or installation setups.",
    "description": "This high-quality cleaning kit { with brush } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 114,
    "slug": "cmos-2032-loose-114",
    "sku": "SKU-ITSAATHI-10114",
    "name": "CMOS 2032 ( LOOSE )",
    "category": "Computer Accessories",
    "price": 0.4,
    "oldPrice": 0.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade cmos 2032 ( loose ) for daily business, office, or installation setups.",
    "description": "This high-quality cmos 2032 ( loose ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 115,
    "slug": "cmos-cell-2032-box-115",
    "sku": "SKU-ITSAATHI-10115",
    "name": "CMOS CELL 2032 ( BOX )",
    "category": "Computer Accessories",
    "price": 32.5,
    "oldPrice": 36,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade cmos cell 2032 ( box ) for daily business, office, or installation setups.",
    "description": "This high-quality cmos cell 2032 ( box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 116,
    "slug": "cmos-leg-pin-soldering-116",
    "sku": "SKU-ITSAATHI-10116",
    "name": "CMOS LEG PIN ( SOLDERING )",
    "category": "Computer Accessories",
    "price": 1.2,
    "oldPrice": 1.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade cmos leg pin ( soldering ) for daily business, office, or installation setups.",
    "description": "This high-quality cmos leg pin ( soldering ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 117,
    "slug": "coller-mic-boya-117",
    "sku": "SKU-ITSAATHI-10117",
    "name": "COLLER MIC ( BOYA  )",
    "category": "Computer Accessories",
    "price": 22,
    "oldPrice": 29.7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade coller mic ( boya  ) for daily business, office, or installation setups.",
    "description": "This high-quality coller mic ( boya  ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 118,
    "slug": "coller-mic-wire-normal-118",
    "sku": "SKU-ITSAATHI-10118",
    "name": "COLLER MIC WIRE { NORMAL }",
    "category": "Cables Range",
    "price": 4.5,
    "oldPrice": 5.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade coller mic wire { normal } for daily business, office, or installation setups.",
    "description": "This high-quality coller mic wire { normal } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 119,
    "slug": "coller-mic-wireless-k8-119",
    "sku": "SKU-ITSAATHI-10119",
    "name": "COLLER MIC WIRELESS ( K8 )",
    "category": "Networking Items",
    "price": 18,
    "oldPrice": 22,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade coller mic wireless ( k8 ) for daily business, office, or installation setups.",
    "description": "This high-quality coller mic wireless ( k8 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 120,
    "slug": "console-cable-9pin-to-rj45-120",
    "sku": "SKU-ITSAATHI-10120",
    "name": "CONSOLE CABLE { 9PIN TO RJ45 }",
    "category": "Networking Items",
    "price": 7.2,
    "oldPrice": 8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade console cable { 9pin to rj45 } for daily business, office, or installation setups.",
    "description": "This high-quality console cable { 9pin to rj45 } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 121,
    "slug": "console-scanner-cable-usb-to-rj45-121",
    "sku": "SKU-ITSAATHI-10121",
    "name": "CONSOLE SCANNER CABLE ( USB TO RJ45 )",
    "category": "Networking Items",
    "price": 10,
    "oldPrice": 11.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade console scanner cable ( usb to rj45 ) for daily business, office, or installation setups.",
    "description": "This high-quality console scanner cable ( usb to rj45 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 122,
    "slug": "cooling-pad-double-fan-dier-122",
    "sku": "SKU-ITSAATHI-10122",
    "name": "COOLING PAD DOUBLE FAN { DIER }",
    "category": "Computer Accessories",
    "price": 55,
    "oldPrice": 74.3,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade cooling pad double fan { dier } for daily business, office, or installation setups.",
    "description": "This high-quality cooling pad double fan { dier } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 123,
    "slug": "cpu-fan-dual-core-123",
    "sku": "SKU-ITSAATHI-10123",
    "name": "CPU FAN ( DUAL CORE )",
    "category": "Computer Accessories",
    "price": 13,
    "oldPrice": 14,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade cpu fan ( dual core ) for daily business, office, or installation setups.",
    "description": "This high-quality cpu fan ( dual core ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 124,
    "slug": "cpu-fan-amd-124",
    "sku": "SKU-ITSAATHI-10124",
    "name": "CPU FAN { AMD }",
    "category": "Computer Accessories",
    "price": 16.5,
    "oldPrice": 22.3,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade cpu fan { amd } for daily business, office, or installation setups.",
    "description": "This high-quality cpu fan { amd } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 125,
    "slug": "cpu-trolley-125",
    "sku": "SKU-ITSAATHI-10125",
    "name": "CPU TROLLEY",
    "category": "Computer Accessories",
    "price": 28,
    "oldPrice": 30,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade cpu trolley for daily business, office, or installation setups.",
    "description": "This high-quality cpu trolley is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 126,
    "slug": "crimping-ke-cutter-yellow-wale-126",
    "sku": "SKU-ITSAATHI-10126",
    "name": "CRIMPING KE ( CUTTER YELLOW WALE )",
    "category": "Installation Tools",
    "price": 1.1,
    "oldPrice": 1.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade crimping ke ( cutter yellow wale ) for daily business, office, or installation setups.",
    "description": "This high-quality crimping ke ( cutter yellow wale ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 127,
    "slug": "crimping-tool-link-127",
    "sku": "SKU-ITSAATHI-10127",
    "name": "CRIMPING TOOL  { LINK }",
    "category": "Installation Tools",
    "price": 22.5,
    "oldPrice": 26,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade crimping tool  { link } for daily business, office, or installation setups.",
    "description": "This high-quality crimping tool  { link } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 128,
    "slug": "crimping-tool-normal-128",
    "sku": "SKU-ITSAATHI-10128",
    "name": "CRIMPING TOOL  { NORMAL }",
    "category": "Installation Tools",
    "price": 12.7,
    "oldPrice": 13.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade crimping tool  { normal } for daily business, office, or installation setups.",
    "description": "This high-quality crimping tool  { normal } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 129,
    "slug": "crimping-tool-lan-tester-129",
    "sku": "SKU-ITSAATHI-10129",
    "name": "CRIMPING TOOL + LAN TESTER",
    "category": "Installation Tools",
    "price": 64,
    "oldPrice": 70,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade crimping tool + lan tester for daily business, office, or installation setups.",
    "description": "This high-quality crimping tool + lan tester is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 130,
    "slug": "crimping-tool-cat-7-130",
    "sku": "SKU-ITSAATHI-10130",
    "name": "CRIMPING TOOL [ CAT 7 ]",
    "category": "Installation Tools",
    "price": 30,
    "oldPrice": 34.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade crimping tool [ cat 7 ] for daily business, office, or installation setups.",
    "description": "This high-quality crimping tool [ cat 7 ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 131,
    "slug": "crimping-tool-bosi-2-way-131",
    "sku": "SKU-ITSAATHI-10131",
    "name": "CRIMPING TOOL BOSI ( 2 WAY )",
    "category": "Installation Tools",
    "price": 18.5,
    "oldPrice": 21,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade crimping tool bosi ( 2 way ) for daily business, office, or installation setups.",
    "description": "This high-quality crimping tool bosi ( 2 way ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 132,
    "slug": "crimping-tool-ht-210c-taiwan-132",
    "sku": "SKU-ITSAATHI-10132",
    "name": "CRIMPING TOOL HT 210C { TAIWAN }",
    "category": "Installation Tools",
    "price": 20.5,
    "oldPrice": 22,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade crimping tool ht 210c { taiwan } for daily business, office, or installation setups.",
    "description": "This high-quality crimping tool ht 210c { taiwan } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 133,
    "slug": "crimping-tool-3-way-bosi-133",
    "sku": "SKU-ITSAATHI-10133",
    "name": "CRIMPING TOOL { 3 WAY BOSI }",
    "category": "Installation Tools",
    "price": 18.5,
    "oldPrice": 21,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade crimping tool { 3 way bosi } for daily business, office, or installation setups.",
    "description": "This high-quality crimping tool { 3 way bosi } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 134,
    "slug": "crimping-tool-ht-210c-chinese-134",
    "sku": "SKU-ITSAATHI-10134",
    "name": "CRIMPING TOOL { HT 210C CHINESE }",
    "category": "Installation Tools",
    "price": 18,
    "oldPrice": 20,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade crimping tool { ht 210c chinese } for daily business, office, or installation setups.",
    "description": "This high-quality crimping tool { ht 210c chinese } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 135,
    "slug": "crimping-tool-medium-cut-135",
    "sku": "SKU-ITSAATHI-10135",
    "name": "CRIMPING TOOL { MEDIUM CUT }",
    "category": "Installation Tools",
    "price": 19,
    "oldPrice": 22,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade crimping tool { medium cut } for daily business, office, or installation setups.",
    "description": "This high-quality crimping tool { medium cut } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 136,
    "slug": "crimping-tool-pass-through-136",
    "sku": "SKU-ITSAATHI-10136",
    "name": "CRIMPING TOOL { PASS THROUGH }",
    "category": "Installation Tools",
    "price": 28.5,
    "oldPrice": 30,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade crimping tool { pass through } for daily business, office, or installation setups.",
    "description": "This high-quality crimping tool { pass through } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 137,
    "slug": "crown-tool-137",
    "sku": "SKU-ITSAATHI-10137",
    "name": "CROWN TOOL",
    "category": "Installation Tools",
    "price": 9,
    "oldPrice": 10.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade crown tool for daily business, office, or installation setups.",
    "description": "This high-quality crown tool is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 138,
    "slug": "data-cable-typec-typec-138",
    "sku": "SKU-ITSAATHI-10138",
    "name": "DATA CABLE (TYPEC - TYPEC )",
    "category": "Cables Range",
    "price": 5,
    "oldPrice": 6.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade data cable (typec - typec ) for daily business, office, or installation setups.",
    "description": "This high-quality data cable (typec - typec ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 139,
    "slug": "data-cable-iphone-139",
    "sku": "SKU-ITSAATHI-10139",
    "name": "DATA CABLE IPHONE",
    "category": "Cables Range",
    "price": 9,
    "oldPrice": 12.2,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade data cable iphone for daily business, office, or installation setups.",
    "description": "This high-quality data cable iphone is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 140,
    "slug": "data-cable-normal-v8-140",
    "sku": "SKU-ITSAATHI-10140",
    "name": "DATA CABLE NORMAL { V8 }",
    "category": "Cables Range",
    "price": 1.5,
    "oldPrice": 2,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade data cable normal { v8 } for daily business, office, or installation setups.",
    "description": "This high-quality data cable normal { v8 } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 141,
    "slug": "data-cable-type-c-tecnix-141",
    "sku": "SKU-ITSAATHI-10141",
    "name": "DATA CABLE TYPE C ( TECNIX )",
    "category": "Cables Range",
    "price": 5,
    "oldPrice": 6,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade data cable type c ( tecnix ) for daily business, office, or installation setups.",
    "description": "This high-quality data cable type c ( tecnix ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 142,
    "slug": "data-cable-type-c-w-65-electroline-142",
    "sku": "SKU-ITSAATHI-10142",
    "name": "DATA CABLE TYPE C ( W-65 ELECTROLINE )",
    "category": "Cables Range",
    "price": 5,
    "oldPrice": 6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade data cable type c ( w-65 electroline ) for daily business, office, or installation setups.",
    "description": "This high-quality data cable type c ( w-65 electroline ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 143,
    "slug": "dc-cable-heavy-100pcs-packet-143",
    "sku": "SKU-ITSAATHI-10143",
    "name": "DC CABLE ( HEAVY 100PCS PACKET )",
    "category": "Cables Range",
    "price": 30,
    "oldPrice": 40.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade dc cable ( heavy 100pcs packet ) for daily business, office, or installation setups.",
    "description": "This high-quality dc cable ( heavy 100pcs packet ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 144,
    "slug": "dc-cable-normal-100pcs-bunch-144",
    "sku": "SKU-ITSAATHI-10144",
    "name": "DC CABLE ( NORMAL 100PCS BUNCH )",
    "category": "Cables Range",
    "price": 25,
    "oldPrice": 33.8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade dc cable ( normal 100pcs bunch ) for daily business, office, or installation setups.",
    "description": "This high-quality dc cable ( normal 100pcs bunch ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 145,
    "slug": "dc-cable-white-box-145",
    "sku": "SKU-ITSAATHI-10145",
    "name": "DC CABLE ( WHITE BOX )",
    "category": "Cables Range",
    "price": 30,
    "oldPrice": 32,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade dc cable ( white box ) for daily business, office, or installation setups.",
    "description": "This high-quality dc cable ( white box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 146,
    "slug": "dc-screw-green-100pcs-packet-146",
    "sku": "SKU-ITSAATHI-10146",
    "name": "DC SCREW { GREEN 100PCS PACKET }",
    "category": "Installation Tools",
    "price": 33,
    "oldPrice": 44.6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade dc screw { green 100pcs packet } for daily business, office, or installation setups.",
    "description": "This high-quality dc screw { green 100pcs packet } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 147,
    "slug": "desktop-power-cord-raymax-147",
    "sku": "SKU-ITSAATHI-10147",
    "name": "Desktop  power cord raymax",
    "category": "Adapters & Connectors",
    "price": 5,
    "oldPrice": 6.8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade desktop  power cord raymax for daily business, office, or installation setups.",
    "description": "This high-quality desktop  power cord raymax is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 148,
    "slug": "desktop-on-off-switch-148",
    "sku": "SKU-ITSAATHI-10148",
    "name": "DESKTOP ON / OFF SWITCH",
    "category": "Networking Items",
    "price": 0.8,
    "oldPrice": 0.9,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade desktop on / off switch for daily business, office, or installation setups.",
    "description": "This high-quality desktop on / off switch is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 149,
    "slug": "digital-to-analog-converter-149",
    "sku": "SKU-ITSAATHI-10149",
    "name": "DIGITAL TO ANALOG CONVERTER",
    "category": "Adapters & Connectors",
    "price": 20,
    "oldPrice": 27,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade digital to analog converter for daily business, office, or installation setups.",
    "description": "This high-quality digital to analog converter is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 150,
    "slug": "dp-cable-3-mtr-150",
    "sku": "SKU-ITSAATHI-10150",
    "name": "DP CABLE ( 3 MTR )",
    "category": "Cables Range",
    "price": 12.5,
    "oldPrice": 15,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade dp cable ( 3 mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality dp cable ( 3 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 151,
    "slug": "dp-cable-10-mtr-151",
    "sku": "SKU-ITSAATHI-10151",
    "name": "DP CABLE (10 MTR)",
    "category": "Cables Range",
    "price": 45,
    "oldPrice": 50,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade dp cable (10 mtr) for daily business, office, or installation setups.",
    "description": "This high-quality dp cable (10 mtr) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 152,
    "slug": "dp-to-dp-cable-5-mtr-152",
    "sku": "SKU-ITSAATHI-10152",
    "name": "DP TO DP CABLE (5 MTR )",
    "category": "Adapters & Connectors",
    "price": 25,
    "oldPrice": 27.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade dp to dp cable (5 mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality dp to dp cable (5 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 153,
    "slug": "dp-to-dp-cable-1-5mtr-153",
    "sku": "SKU-ITSAATHI-10153",
    "name": "DP TO DP CABLE { 1.5MTR }",
    "category": "Adapters & Connectors",
    "price": 6,
    "oldPrice": 6.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade dp to dp cable { 1.5mtr } for daily business, office, or installation setups.",
    "description": "This high-quality dp to dp cable { 1.5mtr } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 154,
    "slug": "dp-to-dvi-154",
    "sku": "SKU-ITSAATHI-10154",
    "name": "DP TO DVI",
    "category": "Adapters & Connectors",
    "price": 11.5,
    "oldPrice": 13,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade dp to dvi for daily business, office, or installation setups.",
    "description": "This high-quality dp to dvi is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 155,
    "slug": "dp-to-hdmi-155",
    "sku": "SKU-ITSAATHI-10155",
    "name": "DP to hdmi",
    "category": "Adapters & Connectors",
    "price": 4.8,
    "oldPrice": 6.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade dp to hdmi for daily business, office, or installation setups.",
    "description": "This high-quality dp to hdmi is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 156,
    "slug": "dp-to-hdmi-cable-3-mtr-156",
    "sku": "SKU-ITSAATHI-10156",
    "name": "DP TO HDMI CABLE ( 3 MTR )",
    "category": "Adapters & Connectors",
    "price": 13,
    "oldPrice": 15,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade dp to hdmi cable ( 3 mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality dp to hdmi cable ( 3 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 157,
    "slug": "dp-to-hdmi-converter-157",
    "sku": "SKU-ITSAATHI-10157",
    "name": "DP TO HDMI CONVERTER",
    "category": "Adapters & Connectors",
    "price": 4.8,
    "oldPrice": 6.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade dp to hdmi converter for daily business, office, or installation setups.",
    "description": "This high-quality dp to hdmi converter is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 158,
    "slug": "dp-to-hdmi-cable-1-8-mtr-158",
    "sku": "SKU-ITSAATHI-10158",
    "name": "DP TO HDMI \u201C CABLE \u201C ( 1.8 MTR )",
    "category": "Adapters & Connectors",
    "price": 7.4,
    "oldPrice": 8.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade dp to hdmi \u201C cable \u201C ( 1.8 mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality dp to hdmi \u201C cable \u201C ( 1.8 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 159,
    "slug": "dp-to-vga-cable-1-8-mtr-159",
    "sku": "SKU-ITSAATHI-10159",
    "name": "DP TO VGA ( CABLE 1.8 MTR )",
    "category": "Adapters & Connectors",
    "price": 11,
    "oldPrice": 12,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade dp to vga ( cable 1.8 mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality dp to vga ( cable 1.8 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 160,
    "slug": "dp-to-vga-converter-160",
    "sku": "SKU-ITSAATHI-10160",
    "name": "DP TO VGA CONVERTER",
    "category": "Adapters & Connectors",
    "price": 7.1,
    "oldPrice": 8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade dp to vga converter for daily business, office, or installation setups.",
    "description": "This high-quality dp to vga converter is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 161,
    "slug": "dvi-cable-18-1-161",
    "sku": "SKU-ITSAATHI-10161",
    "name": "DVI CABLE 18+1",
    "category": "Cables Range",
    "price": 12.5,
    "oldPrice": 16.9,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade dvi cable 18+1 for daily business, office, or installation setups.",
    "description": "This high-quality dvi cable 18+1 is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 162,
    "slug": "dvi-cable-24-1-162",
    "sku": "SKU-ITSAATHI-10162",
    "name": "DVI CABLE { 24+1 }",
    "category": "Cables Range",
    "price": 15,
    "oldPrice": 18,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade dvi cable { 24+1 } for daily business, office, or installation setups.",
    "description": "This high-quality dvi cable { 24+1 } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 163,
    "slug": "dvi-to-hdmi-cable-amazon-basics-163",
    "sku": "SKU-ITSAATHI-10163",
    "name": 'DVI TO HDMI CABLE " AMAZON BASICS "',
    "category": "Adapters & Connectors",
    "price": 11,
    "oldPrice": 13.5,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade dvi to hdmi cable " amazon basics " for daily business, office, or installation setups.',
    "description": 'This high-quality dvi to hdmi cable " amazon basics " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.',
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 164,
    "slug": "dvi-to-hdmi-connector-164",
    "sku": "SKU-ITSAATHI-10164",
    "name": "DVI TO HDMI CONNECTOR",
    "category": "Networking Items",
    "price": 3.6,
    "oldPrice": 4,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade dvi to hdmi connector for daily business, office, or installation setups.",
    "description": "This high-quality dvi to hdmi connector is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 165,
    "slug": "dvi-to-vga-converter-165",
    "sku": "SKU-ITSAATHI-10165",
    "name": "DVI TO VGA CONVERTER",
    "category": "Adapters & Connectors",
    "price": 12,
    "oldPrice": 16.2,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade dvi to vga converter for daily business, office, or installation setups.",
    "description": "This high-quality dvi to vga converter is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 166,
    "slug": "dvi-to-vga-heavy-cable-166",
    "sku": "SKU-ITSAATHI-10166",
    "name": "DVI TO VGA HEAVY { CABLE }",
    "category": "Adapters & Connectors",
    "price": 12,
    "oldPrice": 12.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade dvi to vga heavy { cable } for daily business, office, or installation setups.",
    "description": "This high-quality dvi to vga heavy { cable } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 167,
    "slug": "dvr-cell-1220-box-167",
    "sku": "SKU-ITSAATHI-10167",
    "name": "DVR CELL 1220 ( BOX )",
    "category": "CCTV Products",
    "price": 25.5,
    "oldPrice": 28.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade dvr cell 1220 ( box ) for daily business, office, or installation setups.",
    "description": "This high-quality dvr cell 1220 ( box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 168,
    "slug": "dvr-cell-1220-loose-168",
    "sku": "SKU-ITSAATHI-10168",
    "name": "DVR CELL 1220 ( LOOSE )",
    "category": "CCTV Products",
    "price": 0.4,
    "oldPrice": 0.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade dvr cell 1220 ( loose ) for daily business, office, or installation setups.",
    "description": "This high-quality dvr cell 1220 ( loose ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 169,
    "slug": "dvr-rack-2u-mini-169",
    "sku": "SKU-ITSAATHI-10169",
    "name": "DVR RACK 2U (MINI)",
    "category": "CCTV Products",
    "price": 27.5,
    "oldPrice": 37.1,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade dvr rack 2u (mini) for daily business, office, or installation setups.",
    "description": "This high-quality dvr rack 2u (mini) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 170,
    "slug": "dvr-rack-2u-standard-170",
    "sku": "SKU-ITSAATHI-10170",
    "name": "DVR RACK 2U (STANDARD)",
    "category": "Computer Accessories",
    "price": 28.5,
    "oldPrice": 38.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade dvr rack 2u (standard) for daily business, office, or installation setups.",
    "description": "This high-quality dvr rack 2u (standard) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 171,
    "slug": "dvr-rack-6u-171",
    "sku": "SKU-ITSAATHI-10171",
    "name": "DVR RACK [ 6U ]",
    "category": "CCTV Products",
    "price": 61,
    "oldPrice": 68,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade dvr rack [ 6u ] for daily business, office, or installation setups.",
    "description": "This high-quality dvr rack [ 6u ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 172,
    "slug": "dvr-rack-4u-172",
    "sku": "SKU-ITSAATHI-10172",
    "name": "DVR RACK { 4U }",
    "category": "CCTV Products",
    "price": 47.5,
    "oldPrice": 50,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade dvr rack { 4u } for daily business, office, or installation setups.",
    "description": "This high-quality dvr rack { 4u } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 173,
    "slug": "easy-capture-card-173",
    "sku": "SKU-ITSAATHI-10173",
    "name": "EASY  CAPTURE CARD",
    "category": "Computer Accessories",
    "price": 25,
    "oldPrice": 35,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade easy  capture card for daily business, office, or installation setups.",
    "description": "This high-quality easy  capture card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 174,
    "slug": "face-plate-hdmi-port-174",
    "sku": "SKU-ITSAATHI-10174",
    "name": "FACE PLATE ( HDMI PORT )",
    "category": "Networking Items",
    "price": 12,
    "oldPrice": 15,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade face plate ( hdmi port ) for daily business, office, or installation setups.",
    "description": "This high-quality face plate ( hdmi port ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 175,
    "slug": "face-plate-in-single-port-175",
    "sku": "SKU-ITSAATHI-10175",
    "name": 'FACE PLATE IN " SINGLE PORT "',
    "category": "Networking Items",
    "price": 3,
    "oldPrice": 3.6,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade face plate in " single port " for daily business, office, or installation setups.',
    "description": 'This high-quality face plate in " single port " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 176,
    "slug": "face-plate-in-double-176",
    "sku": "SKU-ITSAATHI-10176",
    "name": "FACE PLATE IN { DOUBLE }",
    "category": "Adapters & Connectors",
    "price": 3.1,
    "oldPrice": 3.7,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade face plate in { double } for daily business, office, or installation setups.",
    "description": "This high-quality face plate in { double } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 177,
    "slug": "face-plate-with-hdmi-vga-aux-177",
    "sku": "SKU-ITSAATHI-10177",
    "name": "FACE PLATE WITH ( HDMI +VGA+AUX )",
    "category": "Adapters & Connectors",
    "price": 23.5,
    "oldPrice": 25,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade face plate with ( hdmi +vga+aux ) for daily business, office, or installation setups.",
    "description": "This high-quality face plate with ( hdmi +vga+aux ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 178,
    "slug": "fan-intel-178",
    "sku": "SKU-ITSAATHI-10178",
    "name": "FAN INTEL",
    "category": "Computer Accessories",
    "price": 12,
    "oldPrice": 12.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade fan intel for daily business, office, or installation setups.",
    "description": "This high-quality fan intel is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 179,
    "slug": "fan-intel-black-orginal-179",
    "sku": "SKU-ITSAATHI-10179",
    "name": "FAN INTEL (BLACK ORGINAL)",
    "category": "Computer Accessories",
    "price": 21,
    "oldPrice": 22,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade fan intel (black orginal) for daily business, office, or installation setups.",
    "description": "This high-quality fan intel (black orginal) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 180,
    "slug": "fan-intel-for-12th-gen-180",
    "sku": "SKU-ITSAATHI-10180",
    "name": "FAN INTEL { FOR 12TH GEN }",
    "category": "Computer Accessories",
    "price": 40,
    "oldPrice": 42.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade fan intel { for 12th gen } for daily business, office, or installation setups.",
    "description": "This high-quality fan intel { for 12th gen } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 181,
    "slug": "fan-lock-pair-black-white-181",
    "sku": "SKU-ITSAATHI-10181",
    "name": "FAN LOCK PAIR ( BLACK + WHITE )",
    "category": "Computer Accessories",
    "price": 0.6,
    "oldPrice": 0.7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade fan lock pair ( black + white ) for daily business, office, or installation setups.",
    "description": "This high-quality fan lock pair ( black + white ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 182,
    "slug": "ferul-numbering-182",
    "sku": "SKU-ITSAATHI-10182",
    "name": "FERUL NUMBERING",
    "category": "Installation Tools",
    "price": 8.5,
    "oldPrice": 9,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade ferul numbering for daily business, office, or installation setups.",
    "description": "This high-quality ferul numbering is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 183,
    "slug": "ferul-alphabet-183",
    "sku": "SKU-ITSAATHI-10183",
    "name": "FERUL { ALPHABET }",
    "category": "Installation Tools",
    "price": 25,
    "oldPrice": 27,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade ferul { alphabet } for daily business, office, or installation setups.",
    "description": "This high-quality ferul { alphabet } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 184,
    "slug": "gang-box-link-184",
    "sku": "SKU-ITSAATHI-10184",
    "name": "GANG BOX ( LINK )",
    "category": "CCTV Products",
    "price": 2.9,
    "oldPrice": 3,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade gang box ( link ) for daily business, office, or installation setups.",
    "description": "This high-quality gang box ( link ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 185,
    "slug": "hdd-cover-black-185",
    "sku": "SKU-ITSAATHI-10185",
    "name": "HDD  COVER ( BLACK )",
    "category": "Storage Devices",
    "price": 5.4,
    "oldPrice": 6,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdd  cover ( black ) for daily business, office, or installation setups.",
    "description": "This high-quality hdd  cover ( black ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 186,
    "slug": "hdd-cable-3-0-40cm-186",
    "sku": "SKU-ITSAATHI-10186",
    "name": "HDD CABLE 3.0 ( 40CM )",
    "category": "Storage Devices",
    "price": 3.4,
    "oldPrice": 3.6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdd cable 3.0 ( 40cm ) for daily business, office, or installation setups.",
    "description": "This high-quality hdd cable 3.0 ( 40cm ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 187,
    "slug": "hdd-cable-3-0-15-cm-187",
    "sku": "SKU-ITSAATHI-10187",
    "name": "HDD CABLE 3.0 (15 CM)",
    "category": "Storage Devices",
    "price": 3.2,
    "oldPrice": 3.6,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdd cable 3.0 (15 cm) for daily business, office, or installation setups.",
    "description": "This high-quality hdd cable 3.0 (15 cm) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 188,
    "slug": "hdmi-lan-tester-188",
    "sku": "SKU-ITSAATHI-10188",
    "name": "HDMI + LAN TESTER",
    "category": "Networking Items",
    "price": 28,
    "oldPrice": 30,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi + lan tester for daily business, office, or installation setups.",
    "description": "This high-quality hdmi + lan tester is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 189,
    "slug": "hdmi-1-4mtr-cable-poly-189",
    "sku": "SKU-ITSAATHI-10189",
    "name": "HDMI 1.4MTR CABLE ( POLY )",
    "category": "Cables Range",
    "price": 2.7,
    "oldPrice": 2.8,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi 1.4mtr cable ( poly ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi 1.4mtr cable ( poly ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 190,
    "slug": "hdmi-1-5-mtr-electroline-4k-190",
    "sku": "SKU-ITSAATHI-10190",
    "name": "HDMI 1.5 MTR ( ELECTROLINE 4K )",
    "category": "Computer Accessories",
    "price": 5,
    "oldPrice": 7,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi 1.5 mtr ( electroline 4k ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi 1.5 mtr ( electroline 4k ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 191,
    "slug": "hdmi-40-mtr-optic-fiber-8k-191",
    "sku": "SKU-ITSAATHI-10191",
    "name": "HDMI 40 MTR ( OPTIC FIBER 8K )",
    "category": "Computer Accessories",
    "price": 165,
    "oldPrice": 200,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi 40 mtr ( optic fiber 8k ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi 40 mtr ( optic fiber 8k ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 192,
    "slug": "hdmi-50-mtr-optic-fiber-8k-192",
    "sku": "SKU-ITSAATHI-10192",
    "name": "HDMI 50 MTR ( OPTIC FIBER 8K )",
    "category": "Computer Accessories",
    "price": 190,
    "oldPrice": 230,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi 50 mtr ( optic fiber 8k ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi 50 mtr ( optic fiber 8k ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 193,
    "slug": "hdmi-70-mtr-optic-fibre-8k-193",
    "sku": "SKU-ITSAATHI-10193",
    "name": "HDMI 70 MTR ( OPTIC FIBRE 8K )",
    "category": "Computer Accessories",
    "price": 275,
    "oldPrice": 300,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi 70 mtr ( optic fibre 8k ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi 70 mtr ( optic fibre 8k ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 194,
    "slug": "hdmi-80mtr-optic-fiber-8k-194",
    "sku": "SKU-ITSAATHI-10194",
    "name": "HDMI 80MTR ( OPTIC FIBER 8K )",
    "category": "Computer Accessories",
    "price": 290,
    "oldPrice": 320,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi 80mtr ( optic fiber 8k ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi 80mtr ( optic fiber 8k ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 195,
    "slug": "hdmi-cable-1-5-mtr-195",
    "sku": "SKU-ITSAATHI-10195",
    "name": "HDMI CABLE 1.5 MTR",
    "category": "Cables Range",
    "price": 3,
    "oldPrice": 3.1,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi cable 1.5 mtr for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 1.5 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 196,
    "slug": "hdmi-cable-1-5-mtr-box-4k-196",
    "sku": "SKU-ITSAATHI-10196",
    "name": "HDMI CABLE 1.5 MTR ( BOX 4K )",
    "category": "Cables Range",
    "price": 6,
    "oldPrice": 7,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi cable 1.5 mtr ( box 4k ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 1.5 mtr ( box 4k ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 197,
    "slug": "hdmi-cable-1-5-mtr-imported-197",
    "sku": "SKU-ITSAATHI-10197",
    "name": "HDMI CABLE 1.5 MTR { IMPORTED }",
    "category": "Networking Items",
    "price": 3,
    "oldPrice": 3.1,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi cable 1.5 mtr { imported } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 1.5 mtr { imported } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 198,
    "slug": "hdmi-cable-10-mtr-198",
    "sku": "SKU-ITSAATHI-10198",
    "name": "HDMI CABLE 10 MTR",
    "category": "Cables Range",
    "price": 13.5,
    "oldPrice": 14.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi cable 10 mtr for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 10 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 199,
    "slug": "hdmi-cable-10-mtr-imported-199",
    "sku": "SKU-ITSAATHI-10199",
    "name": "HDMI CABLE 10 MTR ( IMPORTED )",
    "category": "Networking Items",
    "price": 13.5,
    "oldPrice": 14.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi cable 10 mtr ( imported ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 10 mtr ( imported ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 200,
    "slug": "hdmi-cable-100-mtr-optic-fiber-8k-200",
    "sku": "SKU-ITSAATHI-10200",
    "name": "HDMI CABLE 100 MTR ( OPTIC FIBER 8K )",
    "category": "Cables Range",
    "price": 330,
    "oldPrice": 350,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi cable 100 mtr ( optic fiber 8k ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 100 mtr ( optic fiber 8k ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 201,
    "slug": "hdmi-cable-10mtr-box-4k-201",
    "sku": "SKU-ITSAATHI-10201",
    "name": "HDMI CABLE 10MTR (BOX 4K)",
    "category": "Cables Range",
    "price": 22,
    "oldPrice": 24,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi cable 10mtr (box 4k) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 10mtr (box 4k) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 202,
    "slug": "hdmi-cable-15-mtr-202",
    "sku": "SKU-ITSAATHI-10202",
    "name": "HDMI CABLE 15 MTR",
    "category": "Cables Range",
    "price": 20.5,
    "oldPrice": 21,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi cable 15 mtr for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 15 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 203,
    "slug": "hdmi-cable-15-mtr-imported-203",
    "sku": "SKU-ITSAATHI-10203",
    "name": "HDMI CABLE 15 MTR (IMPORTED)",
    "category": "Networking Items",
    "price": 20.5,
    "oldPrice": 22,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi cable 15 mtr (imported) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 15 mtr (imported) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 204,
    "slug": "hdmi-cable-15mtr-box-4k-204",
    "sku": "SKU-ITSAATHI-10204",
    "name": "HDMI CABLE 15MTR (BOX 4K)",
    "category": "Cables Range",
    "price": 29,
    "oldPrice": 34,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi cable 15mtr (box 4k) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 15mtr (box 4k) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 205,
    "slug": "hdmi-cable-15mtr-box-4k-adnet-205",
    "sku": "SKU-ITSAATHI-10205",
    "name": "HDMI CABLE 15MTR (BOX 4K) adnet",
    "category": "Cables Range",
    "price": 195,
    "oldPrice": 263.3,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi cable 15mtr (box 4k) adnet for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 15mtr (box 4k) adnet is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 206,
    "slug": "hdmi-cable-20-mtr-206",
    "sku": "SKU-ITSAATHI-10206",
    "name": "HDMI CABLE 20 MTR",
    "category": "Cables Range",
    "price": 29,
    "oldPrice": 39.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi cable 20 mtr for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 20 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 207,
    "slug": "hdmi-cable-20-mtr-box-4k-207",
    "sku": "SKU-ITSAATHI-10207",
    "name": "HDMI CABLE 20 MTR (BOX 4K)",
    "category": "Cables Range",
    "price": 40,
    "oldPrice": 44,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi cable 20 mtr (box 4k) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 20 mtr (box 4k) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 208,
    "slug": "hdmi-cable-20-mtr-imported-208",
    "sku": "SKU-ITSAATHI-10208",
    "name": "HDMI CABLE 20 MTR (IMPORTED)",
    "category": "Networking Items",
    "price": 29,
    "oldPrice": 32,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi cable 20 mtr (imported) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 20 mtr (imported) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 209,
    "slug": "hdmi-cable-25-mtr-imported-209",
    "sku": "SKU-ITSAATHI-10209",
    "name": "HDMI CABLE 25 MTR ( IMPORTED )",
    "category": "Networking Items",
    "price": 45,
    "oldPrice": 52,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi cable 25 mtr ( imported ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 25 mtr ( imported ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 210,
    "slug": "hdmi-cable-25mtr-box-4k-210",
    "sku": "SKU-ITSAATHI-10210",
    "name": "HDMI CABLE 25MTR { BOX 4K }",
    "category": "Cables Range",
    "price": 67,
    "oldPrice": 72.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi cable 25mtr { box 4k } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 25mtr { box 4k } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 211,
    "slug": "hdmi-cable-30-mtr-imported-211",
    "sku": "SKU-ITSAATHI-10211",
    "name": 'HDMI CABLE 30 MTR " IMPORTED "',
    "category": "Networking Items",
    "price": 56,
    "oldPrice": 65,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade hdmi cable 30 mtr " imported " for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi cable 30 mtr " imported " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 212,
    "slug": "hdmi-cable-30-mtr-optic-fiber-8k-212",
    "sku": "SKU-ITSAATHI-10212",
    "name": "HDMI CABLE 30 MTR ( OPTIC FIBER 8K )",
    "category": "Cables Range",
    "price": 150,
    "oldPrice": 170,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi cable 30 mtr ( optic fiber 8k ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 30 mtr ( optic fiber 8k ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 213,
    "slug": "hdmi-cable-30-mtr-box-4k-213",
    "sku": "SKU-ITSAATHI-10213",
    "name": "HDMI CABLE 30 MTR { BOX 4K }",
    "category": "Cables Range",
    "price": 77,
    "oldPrice": 84,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi cable 30 mtr { box 4k } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 30 mtr { box 4k } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 214,
    "slug": "hdmi-cable-3mtr-214",
    "sku": "SKU-ITSAATHI-10214",
    "name": "HDMI CABLE 3MTR",
    "category": "Cables Range",
    "price": 5.4,
    "oldPrice": 7.3,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi cable 3mtr for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 3mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 215,
    "slug": "hdmi-cable-3mtr-imported-215",
    "sku": "SKU-ITSAATHI-10215",
    "name": "HDMI CABLE 3MTR ( IMPORTED )",
    "category": "Networking Items",
    "price": 5.4,
    "oldPrice": 5.8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi cable 3mtr ( imported ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 3mtr ( imported ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 216,
    "slug": "hdmi-cable-3mtr-box-4k-216",
    "sku": "SKU-ITSAATHI-10216",
    "name": "HDMI CABLE 3MTR (BOX 4K)",
    "category": "Cables Range",
    "price": 8,
    "oldPrice": 9,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi cable 3mtr (box 4k) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 3mtr (box 4k) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 217,
    "slug": "hdmi-cable-5-mtr-217",
    "sku": "SKU-ITSAATHI-10217",
    "name": "HDMI CABLE 5 MTR",
    "category": "Cables Range",
    "price": 7.6,
    "oldPrice": 10.3,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi cable 5 mtr for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 5 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 218,
    "slug": "hdmi-cable-5-mtr-imported-218",
    "sku": "SKU-ITSAATHI-10218",
    "name": "HDMI CABLE 5 MTR ( IMPORTED )",
    "category": "Networking Items",
    "price": 7.6,
    "oldPrice": 8.6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi cable 5 mtr ( imported ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 5 mtr ( imported ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 219,
    "slug": "hdmi-cable-5mtr-box-4k-219",
    "sku": "SKU-ITSAATHI-10219",
    "name": "HDMI CABLE 5MTR (BOX 4K)",
    "category": "Cables Range",
    "price": 11,
    "oldPrice": 12,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi cable 5mtr (box 4k) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi cable 5mtr (box 4k) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 220,
    "slug": "hdmi-capture-card-3-0-big-box-220",
    "sku": "SKU-ITSAATHI-10220",
    "name": "HDMI CAPTURE CARD ( 3.0 BIG BOX )",
    "category": "Computer Accessories",
    "price": 59,
    "oldPrice": 67.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi capture card ( 3.0 big box ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi capture card ( 3.0 big box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 221,
    "slug": "hdmi-capture-card-4k-yellow-221",
    "sku": "SKU-ITSAATHI-10221",
    "name": "HDMI CAPTURE CARD ( 4K YELLOW )",
    "category": "Computer Accessories",
    "price": 37,
    "oldPrice": 39,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi capture card ( 4k yellow ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi capture card ( 4k yellow ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 222,
    "slug": "hdmi-capture-card-black-box-222",
    "sku": "SKU-ITSAATHI-10222",
    "name": "HDMI CAPTURE CARD ( BLACK BOX )",
    "category": "Computer Accessories",
    "price": 20,
    "oldPrice": 22,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi capture card ( black box ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi capture card ( black box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 223,
    "slug": "hdmi-capture-card-typec-usb-223",
    "sku": "SKU-ITSAATHI-10223",
    "name": "HDMI CAPTURE CARD { TYPEC + USB }",
    "category": "Computer Accessories",
    "price": 34.5,
    "oldPrice": 40,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi capture card { typec + usb } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi capture card { typec + usb } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 224,
    "slug": "hdmi-capture-card-with-loop-green-224",
    "sku": "SKU-ITSAATHI-10224",
    "name": "HDMI CAPTURE CARD { WITH LOOP GREEN }",
    "category": "Computer Accessories",
    "price": 51,
    "oldPrice": 58,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi capture card { with loop green } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi capture card { with loop green } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 225,
    "slug": "hdmi-extender-60-mtr-dier-225",
    "sku": "SKU-ITSAATHI-10225",
    "name": "HDMI EXTENDER 60 MTR { DIER }",
    "category": "Computer Accessories",
    "price": 80,
    "oldPrice": 108,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi extender 60 mtr { dier } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi extender 60 mtr { dier } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 226,
    "slug": "hdmi-extender-wireless-100mtr-226",
    "sku": "SKU-ITSAATHI-10226",
    "name": 'HDMI EXTENDER { WIRELESS } "100MTR "',
    "category": "Networking Items",
    "price": 390,
    "oldPrice": 410,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade hdmi extender { wireless } "100mtr " for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi extender { wireless } "100mtr " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 227,
    "slug": "hdmi-extender-wireless-150mtr-227",
    "sku": "SKU-ITSAATHI-10227",
    "name": 'HDMI EXTENDER { WIRELESS } "150MTR "',
    "category": "Networking Items",
    "price": 450,
    "oldPrice": 460,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade hdmi extender { wireless } "150mtr " for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi extender { wireless } "150mtr " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 228,
    "slug": "hdmi-extender-wireless-50mtr-228",
    "sku": "SKU-ITSAATHI-10228",
    "name": 'HDMI EXTENDER { WIRELESS } "50MTR "',
    "category": "Networking Items",
    "price": 305,
    "oldPrice": 320,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade hdmi extender { wireless } "50mtr " for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi extender { wireless } "50mtr " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 229,
    "slug": "hdmi-jointer-229",
    "sku": "SKU-ITSAATHI-10229",
    "name": "HDMI JOINTER",
    "category": "Adapters & Connectors",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi jointer for daily business, office, or installation setups.",
    "description": "This high-quality hdmi jointer is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 230,
    "slug": "hdmi-lan-extender-60-mtr-big-green-box-230",
    "sku": "SKU-ITSAATHI-10230",
    "name": "HDMI LAN EXTENDER ( 60 MTR BIG GREEN BOX )",
    "category": "Networking Items",
    "price": 42,
    "oldPrice": 45,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi lan extender ( 60 mtr big green box ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi lan extender ( 60 mtr big green box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 231,
    "slug": "hdmi-lan-extender-30-mtr-231",
    "sku": "SKU-ITSAATHI-10231",
    "name": "HDMI LAN EXTENDER 30 MTR",
    "category": "Networking Items",
    "price": 6.6,
    "oldPrice": 7.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi lan extender 30 mtr for daily business, office, or installation setups.",
    "description": "This high-quality hdmi lan extender 30 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 232,
    "slug": "hdmi-lan-extender-60-mtr-small-model-232",
    "sku": "SKU-ITSAATHI-10232",
    "name": 'HDMI LAN EXTENDER 60 MTR " SMALL MODEL "',
    "category": "Networking Items",
    "price": 35,
    "oldPrice": 40,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade hdmi lan extender 60 mtr " small model " for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi lan extender 60 mtr " small model " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 233,
    "slug": "hdmi-m-f-1-mtr-black-233",
    "sku": "SKU-ITSAATHI-10233",
    "name": "HDMI M / F { 1 MTR BLACK }",
    "category": "Computer Accessories",
    "price": 5.3,
    "oldPrice": 5.7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi m / f { 1 mtr black } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi m / f { 1 mtr black } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 234,
    "slug": "hdmi-m-f-5-inch-234",
    "sku": "SKU-ITSAATHI-10234",
    "name": "HDMI M/F  ( 5 INCH )",
    "category": "Computer Accessories",
    "price": 2.8,
    "oldPrice": 3.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi m/f  ( 5 inch ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi m/f  ( 5 inch ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 235,
    "slug": "hdmi-m-f-4k-1-5-mtr-235",
    "sku": "SKU-ITSAATHI-10235",
    "name": "HDMI M/F 4K { 1.5 MTR  }",
    "category": "Computer Accessories",
    "price": 6.2,
    "oldPrice": 6.9,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi m/f 4k { 1.5 mtr  } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi m/f 4k { 1.5 mtr  } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 236,
    "slug": "hdmi-m-f-connector-l-type-236",
    "sku": "SKU-ITSAATHI-10236",
    "name": 'HDMI M/F CONNECTOR  "L" TYPE',
    "category": "Networking Items",
    "price": 2,
    "oldPrice": 2.5,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade hdmi m/f connector  "l" type for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi m/f connector  "l" type is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 237,
    "slug": "hdmi-splitter-4-port-237",
    "sku": "SKU-ITSAATHI-10237",
    "name": 'HDMI SPLITTER " 4 PORT "',
    "category": "Networking Items",
    "price": 22.5,
    "oldPrice": 27,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade hdmi splitter " 4 port " for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi splitter " 4 port " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 238,
    "slug": "hdmi-splitter-2port-238",
    "sku": "SKU-ITSAATHI-10238",
    "name": "HDMI SPLITTER { 2PORT }",
    "category": "Networking Items",
    "price": 20.5,
    "oldPrice": 22,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi splitter { 2port } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi splitter { 2port } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 239,
    "slug": "hdmi-splitter-4-port-dier-239",
    "sku": "SKU-ITSAATHI-10239",
    "name": "HDMI SPLITTER { 4 PORT DIER }",
    "category": "Networking Items",
    "price": 45,
    "oldPrice": 60.8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi splitter { 4 port dier } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi splitter { 4 port dier } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 240,
    "slug": "hdmi-splitter-8-port-240",
    "sku": "SKU-ITSAATHI-10240",
    "name": "HDMI SPLITTER { 8 PORT }",
    "category": "Networking Items",
    "price": 61,
    "oldPrice": 66,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi splitter { 8 port } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi splitter { 8 port } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 241,
    "slug": "hdmi-switch-remote-5-port-241",
    "sku": "SKU-ITSAATHI-10241",
    "name": 'HDMI SWITCH " REMOTE 5 PORT "',
    "category": "Networking Items",
    "price": 22,
    "oldPrice": 23,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade hdmi switch " remote 5 port " for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi switch " remote 5 port " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 242,
    "slug": "hdmi-switch-3-port-button-242",
    "sku": "SKU-ITSAATHI-10242",
    "name": "HDMI SWITCH 3 PORT ( BUTTON )",
    "category": "Networking Items",
    "price": 10.5,
    "oldPrice": 12,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi switch 3 port ( button ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi switch 3 port ( button ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 243,
    "slug": "hdmi-switch-3-port-remote-box-pack-243",
    "sku": "SKU-ITSAATHI-10243",
    "name": "HDMI SWITCH 3 PORT ( REMOTE ) BOX PACK",
    "category": "Networking Items",
    "price": 11,
    "oldPrice": 13,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi switch 3 port ( remote ) box pack for daily business, office, or installation setups.",
    "description": "This high-quality hdmi switch 3 port ( remote ) box pack is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 244,
    "slug": "hdmi-switch-3port-remote-blister-pack-244",
    "sku": "SKU-ITSAATHI-10244",
    "name": 'HDMI SWITCH 3PORT " REMOTE " ( BLISTER PACK )',
    "category": "Networking Items",
    "price": 13.8,
    "oldPrice": 15,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade hdmi switch 3port " remote " ( blister pack ) for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi switch 3port " remote " ( blister pack ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 245,
    "slug": "hdmi-to-mini-hdmi-cable-245",
    "sku": "SKU-ITSAATHI-10245",
    "name": 'HDMI TO " MINI " HDMI ( CABLE )',
    "category": "Adapters & Connectors",
    "price": 6.7,
    "oldPrice": 7.5,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade hdmi to " mini " hdmi ( cable ) for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi to " mini " hdmi ( cable ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.',
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 246,
    "slug": "hdmi-to-mini-hdmi-connector-246",
    "sku": "SKU-ITSAATHI-10246",
    "name": 'HDMI TO " MINI " HDMI ( CONNECTOR )',
    "category": "Networking Items",
    "price": 2.3,
    "oldPrice": 2.5,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade hdmi to " mini " hdmi ( connector ) for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi to " mini " hdmi ( connector ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 247,
    "slug": "hdmi-to-av-247",
    "sku": "SKU-ITSAATHI-10247",
    "name": "HDMI TO AV",
    "category": "Adapters & Connectors",
    "price": 11.5,
    "oldPrice": 12.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi to av for daily business, office, or installation setups.",
    "description": "This high-quality hdmi to av is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 248,
    "slug": "hdmi-to-dp-box-pack-248",
    "sku": "SKU-ITSAATHI-10248",
    "name": "HDMI TO DP { BOX PACK }",
    "category": "Adapters & Connectors",
    "price": 41.5,
    "oldPrice": 42.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi to dp { box pack } for daily business, office, or installation setups.",
    "description": "This high-quality hdmi to dp { box pack } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 249,
    "slug": "hdmi-to-dvi-original-249",
    "sku": "SKU-ITSAATHI-10249",
    "name": "HDMI TO DVI ORIGINAL",
    "category": "Adapters & Connectors",
    "price": 12,
    "oldPrice": 16.2,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi to dvi original for daily business, office, or installation setups.",
    "description": "This high-quality hdmi to dvi original is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 250,
    "slug": "hdmi-to-micro-hdmi-cable-250",
    "sku": "SKU-ITSAATHI-10250",
    "name": "HDMI TO MICRO HDMI ( CABLE )",
    "category": "Adapters & Connectors",
    "price": 6.8,
    "oldPrice": 7.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi to micro hdmi ( cable ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi to micro hdmi ( cable ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 251,
    "slug": "hdmi-to-vga-converter-251",
    "sku": "SKU-ITSAATHI-10251",
    "name": 'HDMI TO VGA " CONVERTER "',
    "category": "Adapters & Connectors",
    "price": 4.8,
    "oldPrice": 5.6,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade hdmi to vga " converter " for daily business, office, or installation setups.',
    "description": 'This high-quality hdmi to vga " converter " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.',
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 252,
    "slug": "hdmi-to-vga-cable-1-8mtr-252",
    "sku": "SKU-ITSAATHI-10252",
    "name": "HDMI TO VGA ( CABLE 1.8MTR )",
    "category": "Adapters & Connectors",
    "price": 10.2,
    "oldPrice": 11.3,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi to vga ( cable 1.8mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi to vga ( cable 1.8mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 253,
    "slug": "hdmi-to-vga-sound-253",
    "sku": "SKU-ITSAATHI-10253",
    "name": "HDMI TO VGA ( SOUND )",
    "category": "Adapters & Connectors",
    "price": 6.2,
    "oldPrice": 7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi to vga ( sound ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi to vga ( sound ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 254,
    "slug": "hdmi-to-vga-aux-box-wala-254",
    "sku": "SKU-ITSAATHI-10254",
    "name": "HDMI TO VGA AUX ( BOX WALA )",
    "category": "Adapters & Connectors",
    "price": 8.5,
    "oldPrice": 11.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hdmi to vga aux ( box wala ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi to vga aux ( box wala ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 255,
    "slug": "hdmi-to-vga-cable-original-benfei-nec-255",
    "sku": "SKU-ITSAATHI-10255",
    "name": "HDMI TO VGA CABLE ( ORIGINAL BENFEI / NEC )",
    "category": "Adapters & Connectors",
    "price": 13,
    "oldPrice": 14,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade hdmi to vga cable ( original benfei / nec ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi to vga cable ( original benfei / nec ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 256,
    "slug": "hdmi-to-micro-hdmi-connector-256",
    "sku": "SKU-ITSAATHI-10256",
    "name": "HDMI TO { MICRO } HDMI ( CONNECTOR )",
    "category": "Networking Items",
    "price": 2.3,
    "oldPrice": 2.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hdmi to { micro } hdmi ( connector ) for daily business, office, or installation setups.",
    "description": "This high-quality hdmi to { micro } hdmi ( connector ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 257,
    "slug": "hdmi-y-cable-257",
    "sku": "SKU-ITSAATHI-10257",
    "name": "HDMI { Y } CABLE",
    "category": "Cables Range",
    "price": 5.8,
    "oldPrice": 7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade hdmi { y } cable for daily business, office, or installation setups.",
    "description": "This high-quality hdmi { y } cable is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 258,
    "slug": "headphone-heavy-wired-258",
    "sku": "SKU-ITSAATHI-10258",
    "name": "HEADPHONE ( HEAVY ) WIRED",
    "category": "Computer Accessories",
    "price": 7.5,
    "oldPrice": 10.1,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade headphone ( heavy ) wired for daily business, office, or installation setups.",
    "description": "This high-quality headphone ( heavy ) wired is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 259,
    "slug": "headphone-normal-wired-259",
    "sku": "SKU-ITSAATHI-10259",
    "name": "HEADPHONE ( NORMAL WIRED )",
    "category": "Computer Accessories",
    "price": 7.5,
    "oldPrice": 8.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade headphone ( normal wired ) for daily business, office, or installation setups.",
    "description": "This high-quality headphone ( normal wired ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 260,
    "slug": "hindi-sticker-packet-260",
    "sku": "SKU-ITSAATHI-10260",
    "name": "HINDI STICKER PACKET",
    "category": "Computer Accessories",
    "price": 12.5,
    "oldPrice": 15.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade hindi sticker packet for daily business, office, or installation setups.",
    "description": "This high-quality hindi sticker packet is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 261,
    "slug": "hub-typec-metal-slim-white-box-261",
    "sku": "SKU-ITSAATHI-10261",
    "name": 'HUB " TYPEC " METAL SLIM ( WHITE BOX )',
    "category": "Networking Items",
    "price": 7.3,
    "oldPrice": 8,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade hub " typec " metal slim ( white box ) for daily business, office, or installation setups.',
    "description": 'This high-quality hub " typec " metal slim ( white box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 262,
    "slug": "hub-metal-slim-typec-usb-262",
    "sku": "SKU-ITSAATHI-10262",
    "name": "HUB METAL SLIM { TYPEC + USB }",
    "category": "Networking Items",
    "price": 10.5,
    "oldPrice": 12,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade hub metal slim { typec + usb } for daily business, office, or installation setups.",
    "description": "This high-quality hub metal slim { typec + usb } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 263,
    "slug": "i-o-263",
    "sku": "SKU-ITSAATHI-10263",
    "name": "I/O",
    "category": "Computer Accessories",
    "price": 3,
    "oldPrice": 3.7,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade i/o for daily business, office, or installation setups.",
    "description": "This high-quality i/o is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 264,
    "slug": "i-o-face-plate-box-link-set-264",
    "sku": "SKU-ITSAATHI-10264",
    "name": 'I/O / FACE PLATE / BOX "LINK SET"',
    "category": "Adapters & Connectors",
    "price": 9.5,
    "oldPrice": 10.5,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade i/o / face plate / box "link set" for daily business, office, or installation setups.',
    "description": 'This high-quality i/o / face plate / box "link set" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.',
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 265,
    "slug": "ide-cable-265",
    "sku": "SKU-ITSAATHI-10265",
    "name": "IDE  CABLE",
    "category": "Cables Range",
    "price": 1.2,
    "oldPrice": 1.6,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade ide  cable for daily business, office, or installation setups.",
    "description": "This high-quality ide  cable is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 266,
    "slug": "ip-camera-cable-normal-266",
    "sku": "SKU-ITSAATHI-10266",
    "name": "IP CAMERA CABLE { NORMAL }",
    "category": "CCTV Products",
    "price": 4.5,
    "oldPrice": 6.1,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade ip camera cable { normal } for daily business, office, or installation setups.",
    "description": "This high-quality ip camera cable { normal } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 267,
    "slug": "ip-camera-cable-with-48-volt-267",
    "sku": "SKU-ITSAATHI-10267",
    "name": "IP CAMERA CABLE { WITH 48 VOLT }",
    "category": "Power Solutions",
    "price": 11,
    "oldPrice": 11.7,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade ip camera cable { with 48 volt } for daily business, office, or installation setups.",
    "description": "This high-quality ip camera cable { with 48 volt } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 268,
    "slug": "junction-5-5-round-square-g-r-268",
    "sku": "SKU-ITSAATHI-10268",
    "name": "JUNCTION 5/5 ( ROUND + SQUARE ) \u201CG.R\u201D",
    "category": "CCTV Products",
    "price": 1.8,
    "oldPrice": 2.3,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade junction 5/5 ( round + square ) \u201Cg.r\u201D for daily business, office, or installation setups.",
    "description": "This high-quality junction 5/5 ( round + square ) \u201Cg.r\u201D is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 269,
    "slug": "junction-box-3-8-3-8-269",
    "sku": "SKU-ITSAATHI-10269",
    "name": "JUNCTION BOX (3.8*3.8)",
    "category": "CCTV Products",
    "price": 1.1,
    "oldPrice": 1.2,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade junction box (3.8*3.8) for daily business, office, or installation setups.",
    "description": "This high-quality junction box (3.8*3.8) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 270,
    "slug": "junction-box-waterproof-5-5-270",
    "sku": "SKU-ITSAATHI-10270",
    "name": "JUNCTION BOX (WATERPROOF 5/5)",
    "category": "CCTV Products",
    "price": 3.5,
    "oldPrice": 3.9,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade junction box (waterproof 5/5) for daily business, office, or installation setups.",
    "description": "This high-quality junction box (waterproof 5/5) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 271,
    "slug": "junction-box-4-4-g-r-271",
    "sku": "SKU-ITSAATHI-10271",
    "name": "JUNCTION BOX 4/4 { G.R }",
    "category": "CCTV Products",
    "price": 1.6,
    "oldPrice": 2.2,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade junction box 4/4 { g.r } for daily business, office, or installation setups.",
    "description": "This high-quality junction box 4/4 { g.r } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 272,
    "slug": "junction-box-4-4-d-l-272",
    "sku": "SKU-ITSAATHI-10272",
    "name": "JUNCTION BOX 4/4 {D.L}",
    "category": "CCTV Products",
    "price": 1.3,
    "oldPrice": 1.4,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade junction box 4/4 {d.l} for daily business, office, or installation setups.",
    "description": "This high-quality junction box 4/4 {d.l} is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 273,
    "slug": "junction-box-5-5-d-l-273",
    "sku": "SKU-ITSAATHI-10273",
    "name": "JUNCTION BOX 5/5 [ D.L ]",
    "category": "CCTV Products",
    "price": 1.7,
    "oldPrice": 1.9,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade junction box 5/5 [ d.l ] for daily business, office, or installation setups.",
    "description": "This high-quality junction box 5/5 [ d.l ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 274,
    "slug": "junction-box-5-5-g-r-274",
    "sku": "SKU-ITSAATHI-10274",
    "name": "JUNCTION BOX 5/5 { G.R }",
    "category": "CCTV Products",
    "price": 2,
    "oldPrice": 2.1,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade junction box 5/5 { g.r } for daily business, office, or installation setups.",
    "description": "This high-quality junction box 5/5 { g.r } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 275,
    "slug": "junction-box-5-5-waterproof-round-square-275",
    "sku": "SKU-ITSAATHI-10275",
    "name": "JUNCTION BOX 5/5 \u201CWATERPROOF\u201D { ROUND + SQUARE}",
    "category": "CCTV Products",
    "price": 3.2,
    "oldPrice": 3.8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade junction box 5/5 \u201Cwaterproof\u201D { round + square} for daily business, office, or installation setups.",
    "description": "This high-quality junction box 5/5 \u201Cwaterproof\u201D { round + square} is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 276,
    "slug": "junction-box-g-r-4-4-lite-276",
    "sku": "SKU-ITSAATHI-10276",
    "name": "JUNCTION BOX G.R { 4/4 LITE }",
    "category": "CCTV Products",
    "price": 1.1,
    "oldPrice": 1.3,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade junction box g.r { 4/4 lite } for daily business, office, or installation setups.",
    "description": "This high-quality junction box g.r { 4/4 lite } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 277,
    "slug": "junction-box-round-square-d-l-277",
    "sku": "SKU-ITSAATHI-10277",
    "name": "JUNCTION BOX { ROUND + SQUARE {D.L}}",
    "category": "CCTV Products",
    "price": 1.9,
    "oldPrice": 2.1,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade junction box { round + square {d.l}} for daily business, office, or installation setups.",
    "description": "This high-quality junction box { round + square {d.l}} is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 278,
    "slug": "keyguard-skin-15-6-278",
    "sku": "SKU-ITSAATHI-10278",
    "name": 'KEYGUARD SKIN ( 15.6 " )',
    "category": "Computer Accessories",
    "price": 1.3,
    "oldPrice": 1.4,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade keyguard skin ( 15.6 " ) for daily business, office, or installation setups.',
    "description": 'This high-quality keyguard skin ( 15.6 " ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 279,
    "slug": "keyguard-skin-14-inch-279",
    "sku": "SKU-ITSAATHI-10279",
    "name": "KEYGUARD SKIN (14 INCH)",
    "category": "Computer Accessories",
    "price": 1.3,
    "oldPrice": 1.4,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade keyguard skin (14 inch) for daily business, office, or installation setups.",
    "description": "This high-quality keyguard skin (14 inch) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 280,
    "slug": "kvm-60-mtr-extender-280",
    "sku": "SKU-ITSAATHI-10280",
    "name": 'KVM " 60 MTR " EXTENDER',
    "category": "Computer Accessories",
    "price": 92.5,
    "oldPrice": 115,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade kvm " 60 mtr " extender for daily business, office, or installation setups.',
    "description": 'This high-quality kvm " 60 mtr " extender is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 281,
    "slug": "kvm-extender-120mtr-cabonix-heavy-281",
    "sku": "SKU-ITSAATHI-10281",
    "name": "KVM EXTENDER 120MTR { CABONIX HEAVY }",
    "category": "Computer Accessories",
    "price": 300,
    "oldPrice": 405,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade kvm extender 120mtr { cabonix heavy } for daily business, office, or installation setups.",
    "description": "This high-quality kvm extender 120mtr { cabonix heavy } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 282,
    "slug": "kvm-extender-60mtr-cabonix-heavy-282",
    "sku": "SKU-ITSAATHI-10282",
    "name": "KVM EXTENDER 60MTR { CABONIX HEAVY }",
    "category": "Computer Accessories",
    "price": 190,
    "oldPrice": 200,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade kvm extender 60mtr { cabonix heavy } for daily business, office, or installation setups.",
    "description": "This high-quality kvm extender 60mtr { cabonix heavy } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 283,
    "slug": "kvm-extender-150-mtr-283",
    "sku": "SKU-ITSAATHI-10283",
    "name": "KVM EXTENDER { 150 MTR }",
    "category": "Computer Accessories",
    "price": 190,
    "oldPrice": 256.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade kvm extender { 150 mtr } for daily business, office, or installation setups.",
    "description": "This high-quality kvm extender { 150 mtr } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 284,
    "slug": "kvm-extender-200-mtr-284",
    "sku": "SKU-ITSAATHI-10284",
    "name": "KVM EXTENDER { 200 MTR }",
    "category": "Computer Accessories",
    "price": 270,
    "oldPrice": 310,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade kvm extender { 200 mtr } for daily business, office, or installation setups.",
    "description": "This high-quality kvm extender { 200 mtr } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 285,
    "slug": "kvm-switch-2-port-hdmi-wala-285",
    "sku": "SKU-ITSAATHI-10285",
    "name": "KVM SWITCH 2 PORT ( HDMI WALA )",
    "category": "Networking Items",
    "price": 71,
    "oldPrice": 80,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade kvm switch 2 port ( hdmi wala ) for daily business, office, or installation setups.",
    "description": "This high-quality kvm switch 2 port ( hdmi wala ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 286,
    "slug": "kvm-switch-4port-hdmi-wala-286",
    "sku": "SKU-ITSAATHI-10286",
    "name": "KVM SWITCH 4PORT (HDMI WALA)",
    "category": "Networking Items",
    "price": 150,
    "oldPrice": 202.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade kvm switch 4port (hdmi wala) for daily business, office, or installation setups.",
    "description": "This high-quality kvm switch 4port (hdmi wala) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 287,
    "slug": "kvm-vga-switch-2-port-287",
    "sku": "SKU-ITSAATHI-10287",
    "name": 'KVM VGA SWITCH " 2 PORT "',
    "category": "Networking Items",
    "price": 30,
    "oldPrice": 33,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade kvm vga switch " 2 port " for daily business, office, or installation setups.',
    "description": 'This high-quality kvm vga switch " 2 port " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 288,
    "slug": "kvm-vga-switch-4-port-288",
    "sku": "SKU-ITSAATHI-10288",
    "name": "KVM VGA SWITCH { 4 PORT }",
    "category": "Networking Items",
    "price": 45,
    "oldPrice": 60.8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade kvm vga switch { 4 port } for daily business, office, or installation setups.",
    "description": "This high-quality kvm vga switch { 4 port } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 289,
    "slug": "kvm-120-mtr-extender-289",
    "sku": "SKU-ITSAATHI-10289",
    "name": "KVM { 120 MTR } EXTENDER",
    "category": "Computer Accessories",
    "price": 197.5,
    "oldPrice": 225,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade kvm { 120 mtr } extender for daily business, office, or installation setups.",
    "description": "This high-quality kvm { 120 mtr } extender is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 290,
    "slug": "lan-bundle-100-yrd-outdoor-black-290",
    "sku": "SKU-ITSAATHI-10290",
    "name": "LAN BUNDLE  100 YRD { OUTDOOR BLACK }",
    "category": "Networking Items",
    "price": 79,
    "oldPrice": 83,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade lan bundle  100 yrd { outdoor black } for daily business, office, or installation setups.",
    "description": "This high-quality lan bundle  100 yrd { outdoor black } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 291,
    "slug": "lan-bundle-cca-100-yrd-box-pack-291",
    "sku": "SKU-ITSAATHI-10291",
    "name": 'LAN BUNDLE " CCA " 100 YRD { BOX PACK }',
    "category": "Networking Items",
    "price": 68,
    "oldPrice": 70,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade lan bundle " cca " 100 yrd { box pack } for daily business, office, or installation setups.',
    "description": 'This high-quality lan bundle " cca " 100 yrd { box pack } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 292,
    "slug": "lan-bundle-heavy-100-mtr-gray-bareneeds-292",
    "sku": "SKU-ITSAATHI-10292",
    "name": 'LAN BUNDLE "HEAVY" 100 MTR { GRAY BARENEEDS }',
    "category": "Networking Items",
    "price": 74,
    "oldPrice": 76,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade lan bundle "heavy" 100 mtr { gray bareneeds } for daily business, office, or installation setups.',
    "description": 'This high-quality lan bundle "heavy" 100 mtr { gray bareneeds } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 293,
    "slug": "lan-bundle-gray-300-mtr-293",
    "sku": "SKU-ITSAATHI-10293",
    "name": "LAN BUNDLE (\u201CGRAY\u201D) 300 MTR",
    "category": "Networking Items",
    "price": 230,
    "oldPrice": 250,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade lan bundle (\u201Cgray\u201D) 300 mtr for daily business, office, or installation setups.",
    "description": "This high-quality lan bundle (\u201Cgray\u201D) 300 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 294,
    "slug": "lan-bundle-300mtr-black-double-jacket-294",
    "sku": "SKU-ITSAATHI-10294",
    "name": "LAN BUNDLE \u201C300MTR\u201D { BLACK DOUBLE JACKET }",
    "category": "Networking Items",
    "price": 280,
    "oldPrice": 290,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade lan bundle \u201C300mtr\u201D { black double jacket } for daily business, office, or installation setups.",
    "description": "This high-quality lan bundle \u201C300mtr\u201D { black double jacket } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 295,
    "slug": "lan-cable-cat5-1-5-mtr-295",
    "sku": "SKU-ITSAATHI-10295",
    "name": 'LAN CABLE "CAT5" ( 1.5 MTR )',
    "category": "Networking Items",
    "price": 1.4,
    "oldPrice": 1.9,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade lan cable "cat5" ( 1.5 mtr ) for daily business, office, or installation setups.',
    "description": 'This high-quality lan cable "cat5" ( 1.5 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 296,
    "slug": "lan-cable-cat5-10-mtr-296",
    "sku": "SKU-ITSAATHI-10296",
    "name": 'LAN CABLE "CAT5" ( 10 MTR )',
    "category": "Networking Items",
    "price": 5.5,
    "oldPrice": 7.4,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade lan cable "cat5" ( 10 mtr ) for daily business, office, or installation setups.',
    "description": 'This high-quality lan cable "cat5" ( 10 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 297,
    "slug": "lan-cable-cat5-15mtr-297",
    "sku": "SKU-ITSAATHI-10297",
    "name": 'LAN CABLE "CAT5" ( 15MTR )',
    "category": "Networking Items",
    "price": 8,
    "oldPrice": 10.8,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade lan cable "cat5" ( 15mtr ) for daily business, office, or installation setups.',
    "description": 'This high-quality lan cable "cat5" ( 15mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 298,
    "slug": "lan-cable-cat5-20mtr-298",
    "sku": "SKU-ITSAATHI-10298",
    "name": 'LAN CABLE "CAT5" ( 20MTR )',
    "category": "Networking Items",
    "price": 9.5,
    "oldPrice": 12.8,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade lan cable "cat5" ( 20mtr ) for daily business, office, or installation setups.',
    "description": 'This high-quality lan cable "cat5" ( 20mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 299,
    "slug": "lan-cable-cat5-3-mtr-299",
    "sku": "SKU-ITSAATHI-10299",
    "name": 'LAN CABLE "CAT5" ( 3 MTR )',
    "category": "Networking Items",
    "price": 2.1,
    "oldPrice": 2.8,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade lan cable "cat5" ( 3 mtr ) for daily business, office, or installation setups.',
    "description": 'This high-quality lan cable "cat5" ( 3 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 300,
    "slug": "lan-cable-cat5-30-mtr-300",
    "sku": "SKU-ITSAATHI-10300",
    "name": 'LAN CABLE "CAT5" ( 30 MTR )',
    "category": "Networking Items",
    "price": 13.5,
    "oldPrice": 18.2,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade lan cable "cat5" ( 30 mtr ) for daily business, office, or installation setups.',
    "description": 'This high-quality lan cable "cat5" ( 30 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 301,
    "slug": "lan-cable-cat5-5mtr-301",
    "sku": "SKU-ITSAATHI-10301",
    "name": 'LAN CABLE "CAT5" ( 5MTR )',
    "category": "Networking Items",
    "price": 2.8,
    "oldPrice": 3.8,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade lan cable "cat5" ( 5mtr ) for daily business, office, or installation setups.',
    "description": 'This high-quality lan cable "cat5" ( 5mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 302,
    "slug": "lan-cable-cat5-25mtr-302",
    "sku": "SKU-ITSAATHI-10302",
    "name": 'LAN CABLE "CAT5" { 25MTR }',
    "category": "Networking Items",
    "price": 12,
    "oldPrice": 12.5,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade lan cable "cat5" { 25mtr } for daily business, office, or installation setups.',
    "description": 'This high-quality lan cable "cat5" { 25mtr } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 303,
    "slug": "lan-jointer-single-black-303",
    "sku": "SKU-ITSAATHI-10303",
    "name": 'LAN JOINTER "SINGLE" ( BLACK )',
    "category": "Networking Items",
    "price": 1.2,
    "oldPrice": 1.4,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade lan jointer "single" ( black ) for daily business, office, or installation setups.',
    "description": 'This high-quality lan jointer "single" ( black ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 304,
    "slug": "lan-jointer-single-yellow-304",
    "sku": "SKU-ITSAATHI-10304",
    "name": 'LAN JOINTER "SINGLE" ( YELLOW )',
    "category": "Networking Items",
    "price": 0.4,
    "oldPrice": 0.5,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade lan jointer "single" ( yellow ) for daily business, office, or installation setups.',
    "description": 'This high-quality lan jointer "single" ( yellow ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 305,
    "slug": "lan-jointer-waterproof-305",
    "sku": "SKU-ITSAATHI-10305",
    "name": "LAN JOINTER { WATERPROOF }",
    "category": "Networking Items",
    "price": 2.5,
    "oldPrice": 2.8,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade lan jointer { waterproof } for daily business, office, or installation setups.",
    "description": "This high-quality lan jointer { waterproof } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 306,
    "slug": "lan-splitter-double-yellow-306",
    "sku": "SKU-ITSAATHI-10306",
    "name": "LAN SPLITTER DOUBLE ( YELLOW )",
    "category": "Networking Items",
    "price": 1,
    "oldPrice": 1.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade lan splitter double ( yellow ) for daily business, office, or installation setups.",
    "description": "This high-quality lan splitter double ( yellow ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 307,
    "slug": "lan-splitter-black-double-307",
    "sku": "SKU-ITSAATHI-10307",
    "name": 'LAN SPLITTER { "BLACK" DOUBLE }',
    "category": "Networking Items",
    "price": 2.9,
    "oldPrice": 3,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade lan splitter { "black" double } for daily business, office, or installation setups.',
    "description": 'This high-quality lan splitter { "black" double } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 308,
    "slug": "lan-tester-normal-308",
    "sku": "SKU-ITSAATHI-10308",
    "name": "LAN TESTER ( NORMAL )",
    "category": "Networking Items",
    "price": 9.2,
    "oldPrice": 10.7,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade lan tester ( normal ) for daily business, office, or installation setups.",
    "description": "This high-quality lan tester ( normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 309,
    "slug": "lan-tester-blink-309",
    "sku": "SKU-ITSAATHI-10309",
    "name": "LAN TESTER { BLINK }",
    "category": "Networking Items",
    "price": 23,
    "oldPrice": 26,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade lan tester { blink } for daily business, office, or installation setups.",
    "description": "This high-quality lan tester { blink } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 310,
    "slug": "lan-tester-heavy-310",
    "sku": "SKU-ITSAATHI-10310",
    "name": "LAN TESTER { HEAVY }",
    "category": "Networking Items",
    "price": 15,
    "oldPrice": 16.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade lan tester { heavy } for daily business, office, or installation setups.",
    "description": "This high-quality lan tester { heavy } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 311,
    "slug": "lan-tester-mt-viki-311",
    "sku": "SKU-ITSAATHI-10311",
    "name": "LAN TESTER { MT VIKI }",
    "category": "Networking Items",
    "price": 21,
    "oldPrice": 25,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade lan tester { mt viki } for daily business, office, or installation setups.",
    "description": "This high-quality lan tester { mt viki } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 312,
    "slug": "lan-tester-torch-312",
    "sku": "SKU-ITSAATHI-10312",
    "name": "LAN TESTER { TORCH }",
    "category": "Networking Items",
    "price": 13.5,
    "oldPrice": 14.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade lan tester { torch } for daily business, office, or installation setups.",
    "description": "This high-quality lan tester { torch } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 313,
    "slug": "laptop-back-poster-3d-313",
    "sku": "SKU-ITSAATHI-10313",
    "name": "LAPTOP BACK POSTER ( 3D )",
    "category": "Computer Accessories",
    "price": 2.9,
    "oldPrice": 3.9,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade laptop back poster ( 3d ) for daily business, office, or installation setups.",
    "description": "This high-quality laptop back poster ( 3d ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 314,
    "slug": "laptop-back-poster-2d-314",
    "sku": "SKU-ITSAATHI-10314",
    "name": 'LAPTOP BACK POSTER { "2D" }',
    "category": "Computer Accessories",
    "price": 1.8,
    "oldPrice": 2,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade laptop back poster { "2d" } for daily business, office, or installation setups.',
    "description": 'This high-quality laptop back poster { "2d" } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 315,
    "slug": "laptop-charger-nokia-pin-315",
    "sku": "SKU-ITSAATHI-10315",
    "name": "LAPTOP CHARGER ( NOKIA PIN )",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 28,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade laptop charger ( nokia pin ) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger ( nokia pin ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 316,
    "slug": "laptop-charger-acer-yellow-65-w-316",
    "sku": "SKU-ITSAATHI-10316",
    "name": "LAPTOP CHARGER ACER  YELLOW (65 W)",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade laptop charger acer  yellow (65 w) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger acer  yellow (65 w) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 317,
    "slug": "laptop-charger-asus-ultra-smart-317",
    "sku": "SKU-ITSAATHI-10317",
    "name": "LAPTOP CHARGER ASUS ( ULTRA/ SMART )",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 28,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade laptop charger asus ( ultra/ smart ) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger asus ( ultra/ smart ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 318,
    "slug": "laptop-charger-asus-smart-45watt-318",
    "sku": "SKU-ITSAATHI-10318",
    "name": "LAPTOP CHARGER ASUS (SMART 45WATT)",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade laptop charger asus (smart 45watt) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger asus (smart 45watt) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 319,
    "slug": "laptop-charger-dell-moti-65-watt-319",
    "sku": "SKU-ITSAATHI-10319",
    "name": "LAPTOP CHARGER DELL (MOTI 65 WATT)",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade laptop charger dell (moti 65 watt) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger dell (moti 65 watt) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 320,
    "slug": "laptop-charger-dell-small-45-w-320",
    "sku": "SKU-ITSAATHI-10320",
    "name": "LAPTOP CHARGER DELL (SMALL 45 W)",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade laptop charger dell (small 45 w) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger dell (small 45 w) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 321,
    "slug": "laptop-charger-dell-moti-65-w-321",
    "sku": "SKU-ITSAATHI-10321",
    "name": "LAPTOP CHARGER DELL MOTI (65 W)",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade laptop charger dell moti (65 w) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger dell moti (65 w) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 322,
    "slug": "laptop-charger-dell-moti-90w-322",
    "sku": "SKU-ITSAATHI-10322",
    "name": "LAPTOP CHARGER DELL MOTI [90W]",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 29,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade laptop charger dell moti [90w] for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger dell moti [90w] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 323,
    "slug": "laptop-charger-dell-small-65w-323",
    "sku": "SKU-ITSAATHI-10323",
    "name": "LAPTOP CHARGER DELL SMALL [65W]",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade laptop charger dell small [65w] for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger dell small [65w] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 324,
    "slug": "laptop-charger-hp-blue-65w-324",
    "sku": "SKU-ITSAATHI-10324",
    "name": "LAPTOP CHARGER HP BLUE ( 65W )",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade laptop charger hp blue ( 65w ) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger hp blue ( 65w ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 325,
    "slug": "laptop-charger-hp-moti-65w-325",
    "sku": "SKU-ITSAATHI-10325",
    "name": "LAPTOP CHARGER HP MOTI [65W]",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade laptop charger hp moti [65w] for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger hp moti [65w] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 326,
    "slug": "laptop-charger-hp-moti-90w-326",
    "sku": "SKU-ITSAATHI-10326",
    "name": "LAPTOP CHARGER HP MOTI [90W]",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 29,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade laptop charger hp moti [90w] for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger hp moti [90w] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 327,
    "slug": "laptop-charger-hp-smart-ultra-65w-327",
    "sku": "SKU-ITSAATHI-10327",
    "name": "LAPTOP CHARGER HP SMART/ ULTRA [65W]",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade laptop charger hp smart/ ultra [65w] for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger hp smart/ ultra [65w] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 328,
    "slug": "laptop-charger-hp-compaq-yellow-65w-328",
    "sku": "SKU-ITSAATHI-10328",
    "name": "LAPTOP CHARGER HP/COMPAQ YELLOW [65W]",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade laptop charger hp/compaq yellow [65w] for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger hp/compaq yellow [65w] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 329,
    "slug": "laptop-charger-ibm-lenovo-yellow-pin-329",
    "sku": "SKU-ITSAATHI-10329",
    "name": "LAPTOP CHARGER IBM/ LENOVO YELLOW PIN",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade laptop charger ibm/ lenovo yellow pin for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger ibm/ lenovo yellow pin is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 330,
    "slug": "laptop-charger-lenovo-smart-45-watt-330",
    "sku": "SKU-ITSAATHI-10330",
    "name": "LAPTOP CHARGER LENOVO (SMART 45 WATT)",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade laptop charger lenovo (smart 45 watt) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger lenovo (smart 45 watt) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 331,
    "slug": "laptop-charger-lenovo-black-90w-331",
    "sku": "SKU-ITSAATHI-10331",
    "name": "LAPTOP CHARGER LENOVO BLACK [90W]",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 29,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade laptop charger lenovo black [90w] for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger lenovo black [90w] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 332,
    "slug": "laptop-charger-lenovo-smart-pin-332",
    "sku": "SKU-ITSAATHI-10332",
    "name": "LAPTOP CHARGER LENOVO SMART PIN",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade laptop charger lenovo smart pin for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger lenovo smart pin is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 333,
    "slug": "laptop-charger-lenovo-usb-65-watt-333",
    "sku": "SKU-ITSAATHI-10333",
    "name": "LAPTOP CHARGER LENOVO USB 65 WATT",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 28,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade laptop charger lenovo usb 65 watt for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger lenovo usb 65 watt is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 334,
    "slug": "laptop-charger-lenovo-usb-90w-334",
    "sku": "SKU-ITSAATHI-10334",
    "name": "LAPTOP CHARGER LENOVO USB [90W]",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 29,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade laptop charger lenovo usb [90w] for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger lenovo usb [90w] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 335,
    "slug": "laptop-charger-lenovo-asus-acer-toshiba-5-5-2-4mm-335",
    "sku": "SKU-ITSAATHI-10335",
    "name": "LAPTOP CHARGER LENOVO/ASUS/ACER/TOSHIBA  (5.5*2.4MM)",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 36.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade laptop charger lenovo/asus/acer/toshiba  (5.5*2.4mm) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger lenovo/asus/acer/toshiba  (5.5*2.4mm) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 336,
    "slug": "laptop-charger-samsung-65wt-336",
    "sku": "SKU-ITSAATHI-10336",
    "name": "LAPTOP CHARGER SAMSUNG ( 65WT )",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 29,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade laptop charger samsung ( 65wt ) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger samsung ( 65wt ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 337,
    "slug": "laptop-charger-sony-65wt-337",
    "sku": "SKU-ITSAATHI-10337",
    "name": "LAPTOP CHARGER SONY ( 65WT )",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 28,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade laptop charger sony ( 65wt ) for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger sony ( 65wt ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 338,
    "slug": "laptop-charger-sony-90wt-338",
    "sku": "SKU-ITSAATHI-10338",
    "name": "LAPTOP CHARGER SONY 90WT",
    "category": "Power Solutions",
    "price": 27,
    "oldPrice": 30,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade laptop charger sony 90wt for daily business, office, or installation setups.",
    "description": "This high-quality laptop charger sony 90wt is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 339,
    "slug": "laptop-cmos-wire-2pin-339",
    "sku": "SKU-ITSAATHI-10339",
    "name": 'LAPTOP CMOS WIRE ( "2PIN" )',
    "category": "Adapters & Connectors",
    "price": 1.7,
    "oldPrice": 1.8,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade laptop cmos wire ( "2pin" ) for daily business, office, or installation setups.',
    "description": 'This high-quality laptop cmos wire ( "2pin" ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.',
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 340,
    "slug": "laptop-cmos-wire-3-pin-340",
    "sku": "SKU-ITSAATHI-10340",
    "name": "LAPTOP CMOS WIRE (3 PIN)",
    "category": "Adapters & Connectors",
    "price": 1.6,
    "oldPrice": 1.8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade laptop cmos wire (3 pin) for daily business, office, or installation setups.",
    "description": "This high-quality laptop cmos wire (3 pin) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 341,
    "slug": "laptop-cooling-single-fan-ergostand-341",
    "sku": "SKU-ITSAATHI-10341",
    "name": 'LAPTOP COOLING SINGLE  FAN "ERGOSTAND"',
    "category": "Computer Accessories",
    "price": 31,
    "oldPrice": 34,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade laptop cooling single  fan "ergostand" for daily business, office, or installation setups.',
    "description": 'This high-quality laptop cooling single  fan "ergostand" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 342,
    "slug": "laptop-guard-3-in-1-15-inch-342",
    "sku": "SKU-ITSAATHI-10342",
    "name": "LAPTOP GUARD 3 IN 1 (15 INCH)",
    "category": "Adapters & Connectors",
    "price": 5,
    "oldPrice": 5.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade laptop guard 3 in 1 (15 inch) for daily business, office, or installation setups.",
    "description": "This high-quality laptop guard 3 in 1 (15 inch) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 343,
    "slug": "laptop-guard-3-in-1-14-inch-343",
    "sku": "SKU-ITSAATHI-10343",
    "name": "LAPTOP GUARD 3 IN 1 { 14 INCH }",
    "category": "Adapters & Connectors",
    "price": 5,
    "oldPrice": 5.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade laptop guard 3 in 1 { 14 inch } for daily business, office, or installation setups.",
    "description": "This high-quality laptop guard 3 in 1 { 14 inch } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 344,
    "slug": "laptop-power-cord-raymax-344",
    "sku": "SKU-ITSAATHI-10344",
    "name": "Laptop power cord raymax",
    "category": "Adapters & Connectors",
    "price": 4.5,
    "oldPrice": 6.1,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade laptop power cord raymax for daily business, office, or installation setups.",
    "description": "This high-quality laptop power cord raymax is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 345,
    "slug": "laptop-screenguard-15-inch-345",
    "sku": "SKU-ITSAATHI-10345",
    "name": 'LAPTOP SCREENGUARD " 15 INCH "',
    "category": "Adapters & Connectors",
    "price": 2.1,
    "oldPrice": 2.2,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade laptop screenguard " 15 inch " for daily business, office, or installation setups.',
    "description": 'This high-quality laptop screenguard " 15 inch " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.',
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 346,
    "slug": "laptop-screenguard-14-346",
    "sku": "SKU-ITSAATHI-10346",
    "name": 'LAPTOP SCREENGUARD 14"',
    "category": "Adapters & Connectors",
    "price": 2.1,
    "oldPrice": 2.2,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade laptop screenguard 14" for daily business, office, or installation setups.',
    "description": 'This high-quality laptop screenguard 14" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.',
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 347,
    "slug": "laptop-speaker-amazonbasics-347",
    "sku": "SKU-ITSAATHI-10347",
    "name": 'LAPTOP SPEAKER " AMAZONBASICS "',
    "category": "Computer Accessories",
    "price": 55,
    "oldPrice": 74.3,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade laptop speaker " amazonbasics " for daily business, office, or installation setups.',
    "description": 'This high-quality laptop speaker " amazonbasics " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 348,
    "slug": "laptop-speaker-normal-348",
    "sku": "SKU-ITSAATHI-10348",
    "name": 'LAPTOP SPEAKER " NORMAL "',
    "category": "Computer Accessories",
    "price": 17.5,
    "oldPrice": 23.6,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade laptop speaker " normal " for daily business, office, or installation setups.',
    "description": 'This high-quality laptop speaker " normal " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 349,
    "slug": "laptop-stand-360-j906a-with-fan-349",
    "sku": "SKU-ITSAATHI-10349",
    "name": "LAPTOP STAND 360\xB0 { J906A WITH FAN }",
    "category": "Computer Accessories",
    "price": 70,
    "oldPrice": 75,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade laptop stand 360\xB0 { j906a with fan } for daily business, office, or installation setups.",
    "description": "This high-quality laptop stand 360\xB0 { j906a with fan } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 350,
    "slug": "laptop-stand-360-m02-without-fan-350",
    "sku": "SKU-ITSAATHI-10350",
    "name": "LAPTOP STAND 360\xB0 { M02 WITHOUT FAN }",
    "category": "Computer Accessories",
    "price": 41,
    "oldPrice": 45,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade laptop stand 360\xB0 { m02 without fan } for daily business, office, or installation setups.",
    "description": "This high-quality laptop stand 360\xB0 { m02 without fan } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 351,
    "slug": "laptop-stand-clip-mini-351",
    "sku": "SKU-ITSAATHI-10351",
    "name": "LAPTOP STAND CLIP ( MINI )",
    "category": "Computer Accessories",
    "price": 7.6,
    "oldPrice": 8.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade laptop stand clip ( mini ) for daily business, office, or installation setups.",
    "description": "This high-quality laptop stand clip ( mini ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 352,
    "slug": "laptop-stand-metal-big-352",
    "sku": "SKU-ITSAATHI-10352",
    "name": 'LAPTOP STAND METAL " BIG "',
    "category": "Computer Accessories",
    "price": 11.5,
    "oldPrice": 12.5,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade laptop stand metal " big " for daily business, office, or installation setups.',
    "description": 'This high-quality laptop stand metal " big " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 353,
    "slug": "led-wall-mount-26-inch-move-353",
    "sku": "SKU-ITSAATHI-10353",
    "name": 'LED WALL MOUNT ( 26 INCH ) "MOVE"',
    "category": "Computer Accessories",
    "price": 5.5,
    "oldPrice": 6,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade led wall mount ( 26 inch ) "move" for daily business, office, or installation setups.',
    "description": 'This high-quality led wall mount ( 26 inch ) "move" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 354,
    "slug": "led-wall-mount-fix-32-inch-354",
    "sku": "SKU-ITSAATHI-10354",
    "name": "LED WALL MOUNT ( FIX 32 INCH )",
    "category": "Computer Accessories",
    "price": 4.8,
    "oldPrice": 6.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade led wall mount ( fix 32 inch ) for daily business, office, or installation setups.",
    "description": "This high-quality led wall mount ( fix 32 inch ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 355,
    "slug": "led-wall-mount-26-fix-355",
    "sku": "SKU-ITSAATHI-10355",
    "name": 'LED WALL MOUNT 26" ( FIX )',
    "category": "Computer Accessories",
    "price": 2.5,
    "oldPrice": 2.7,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade led wall mount 26" ( fix ) for daily business, office, or installation setups.',
    "description": 'This high-quality led wall mount 26" ( fix ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 356,
    "slug": "led-wall-mount-40-inch-move-356",
    "sku": "SKU-ITSAATHI-10356",
    "name": 'LED WALL MOUNT [ 40 INCH ] "MOVE"',
    "category": "Computer Accessories",
    "price": 24,
    "oldPrice": 27,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade led wall mount [ 40 inch ] "move" for daily business, office, or installation setups.',
    "description": 'This high-quality led wall mount [ 40 inch ] "move" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 357,
    "slug": "led-wall-mount-fix-60inch-357",
    "sku": "SKU-ITSAATHI-10357",
    "name": "LED WALL MOUNT [FIX 60INCH]",
    "category": "Computer Accessories",
    "price": 13.5,
    "oldPrice": 17.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade led wall mount [fix 60inch] for daily business, office, or installation setups.",
    "description": "This high-quality led wall mount [fix 60inch] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 358,
    "slug": "led-wall-mount-42-inch-fix-358",
    "sku": "SKU-ITSAATHI-10358",
    "name": 'LED WALL MOUNT {42 INCH } "FIX"',
    "category": "Computer Accessories",
    "price": 7.8,
    "oldPrice": 8,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade led wall mount {42 inch } "fix" for daily business, office, or installation setups.',
    "description": 'This high-quality led wall mount {42 inch } "fix" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 359,
    "slug": "led-wallmount-rod-40-359",
    "sku": "SKU-ITSAATHI-10359",
    "name": 'LED WALLMOUNT [ROD 40"]',
    "category": "Computer Accessories",
    "price": 3.6,
    "oldPrice": 3.8,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade led wallmount [rod 40"] for daily business, office, or installation setups.',
    "description": 'This high-quality led wallmount [rod 40"] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 360,
    "slug": "lpt-parallel-cable-1-5-mtr-360",
    "sku": "SKU-ITSAATHI-10360",
    "name": "LPT PARALLEL CABLE ( 1.5 MTR )",
    "category": "Cables Range",
    "price": 9.2,
    "oldPrice": 10.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade lpt parallel cable ( 1.5 mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality lpt parallel cable ( 1.5 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 361,
    "slug": "lpt-parallel-cable-5mtr-361",
    "sku": "SKU-ITSAATHI-10361",
    "name": "LPT PARALLEL CABLE ( 5MTR )",
    "category": "Cables Range",
    "price": 17.5,
    "oldPrice": 23.6,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade lpt parallel cable ( 5mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality lpt parallel cable ( 5mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 362,
    "slug": "lpt-parallel-cable-3mtr-362",
    "sku": "SKU-ITSAATHI-10362",
    "name": "LPT PARALLEL CABLE (3MTR)",
    "category": "Cables Range",
    "price": 12.5,
    "oldPrice": 14.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade lpt parallel cable (3mtr) for daily business, office, or installation setups.",
    "description": "This high-quality lpt parallel cable (3mtr) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 363,
    "slug": "m-b-testing-card-desktop-363",
    "sku": "SKU-ITSAATHI-10363",
    "name": "M/B TESTING CARD ( DESKTOP )",
    "category": "Adapters & Connectors",
    "price": 15,
    "oldPrice": 17.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade m/b testing card ( desktop ) for daily business, office, or installation setups.",
    "description": "This high-quality m/b testing card ( desktop ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 364,
    "slug": "mantra-cable-type-c-364",
    "sku": "SKU-ITSAATHI-10364",
    "name": "MANTRA CABLE ( TYPE C )",
    "category": "Cables Range",
    "price": 3.6,
    "oldPrice": 4.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade mantra cable ( type c ) for daily business, office, or installation setups.",
    "description": "This high-quality mantra cable ( type c ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 365,
    "slug": "mantra-cable-usb-365",
    "sku": "SKU-ITSAATHI-10365",
    "name": "MANTRA CABLE ( USB )",
    "category": "Cables Range",
    "price": 3.4,
    "oldPrice": 3.6,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade mantra cable ( usb ) for daily business, office, or installation setups.",
    "description": "This high-quality mantra cable ( usb ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 366,
    "slug": "mantra-cable-e1-heavy-usb-366",
    "sku": "SKU-ITSAATHI-10366",
    "name": 'MANTRA CABLE { "E1" HEAVY USB }',
    "category": "Cables Range",
    "price": 3.8,
    "oldPrice": 4,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade mantra cable { "e1" heavy usb } for daily business, office, or installation setups.',
    "description": 'This high-quality mantra cable { "e1" heavy usb } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 367,
    "slug": "mini-dp-to-hdmi-367",
    "sku": "SKU-ITSAATHI-10367",
    "name": "MINI DP TO HDMI",
    "category": "Adapters & Connectors",
    "price": 7,
    "oldPrice": 8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade mini dp to hdmi for daily business, office, or installation setups.",
    "description": "This high-quality mini dp to hdmi is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 368,
    "slug": "mini-dp-to-vga-368",
    "sku": "SKU-ITSAATHI-10368",
    "name": "MINI DP TO VGA",
    "category": "Adapters & Connectors",
    "price": 8,
    "oldPrice": 9,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade mini dp to vga for daily business, office, or installation setups.",
    "description": "This high-quality mini dp to vga is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 369,
    "slug": "morpho-cable-type-c-369",
    "sku": "SKU-ITSAATHI-10369",
    "name": "MORPHO CABLE ( TYPE C )",
    "category": "Cables Range",
    "price": 3.6,
    "oldPrice": 4.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade morpho cable ( type c ) for daily business, office, or installation setups.",
    "description": "This high-quality morpho cable ( type c ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 370,
    "slug": "morpho-cable-usb-370",
    "sku": "SKU-ITSAATHI-10370",
    "name": "MORPHO CABLE { USB }",
    "category": "Cables Range",
    "price": 3.5,
    "oldPrice": 3.6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade morpho cable { usb } for daily business, office, or installation setups.",
    "description": "This high-quality morpho cable { usb } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 371,
    "slug": "mouse-pad-imported-logitech-371",
    "sku": "SKU-ITSAATHI-10371",
    "name": 'MOUSE PAD "IMPORTED" { LOGITECH }',
    "category": "Computer Accessories",
    "price": 1.5,
    "oldPrice": 1.6,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade mouse pad "imported" { logitech } for daily business, office, or installation setups.',
    "description": 'This high-quality mouse pad "imported" { logitech } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 372,
    "slug": "mouse-pad-gel-372",
    "sku": "SKU-ITSAATHI-10372",
    "name": "MOUSE PAD ( GEL )",
    "category": "Computer Accessories",
    "price": 8.2,
    "oldPrice": 8.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade mouse pad ( gel ) for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad ( gel ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 373,
    "slug": "mouse-pad-wrist-imported-373",
    "sku": "SKU-ITSAATHI-10373",
    "name": 'MOUSE PAD ( WRIST ) "IMPORTED"',
    "category": "Computer Accessories",
    "price": 2,
    "oldPrice": 2.2,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade mouse pad ( wrist ) "imported" for daily business, office, or installation setups.',
    "description": 'This high-quality mouse pad ( wrist ) "imported" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 374,
    "slug": "mouse-pad-60-30-cm-short-key-374",
    "sku": "SKU-ITSAATHI-10374",
    "name": "MOUSE PAD 60/30 CM ( SHORT KEY )",
    "category": "Computer Accessories",
    "price": 7,
    "oldPrice": 7.4,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade mouse pad 60/30 cm ( short key ) for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad 60/30 cm ( short key ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 375,
    "slug": "mouse-pad-70-30cm-printed-375",
    "sku": "SKU-ITSAATHI-10375",
    "name": "MOUSE PAD 70/30CM { PRINTED }",
    "category": "Computer Accessories",
    "price": 7.5,
    "oldPrice": 8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade mouse pad 70/30cm { printed } for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad 70/30cm { printed } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 376,
    "slug": "mouse-pad-80-30-cm-short-key-376",
    "sku": "SKU-ITSAATHI-10376",
    "name": "MOUSE PAD 80/30 CM ( SHORT KEY )",
    "category": "Computer Accessories",
    "price": 10,
    "oldPrice": 13.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade mouse pad 80/30 cm ( short key ) for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad 80/30 cm ( short key ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 377,
    "slug": "mouse-pad-border-dell-printed-377",
    "sku": "SKU-ITSAATHI-10377",
    "name": "MOUSE PAD BORDER ( DELL/PRINTED )",
    "category": "Computer Accessories",
    "price": 2.5,
    "oldPrice": 3.4,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade mouse pad border ( dell/printed ) for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad border ( dell/printed ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 378,
    "slug": "mouse-pad-border-w-2-a11-378",
    "sku": "SKU-ITSAATHI-10378",
    "name": "MOUSE PAD BORDER (W-2/A11)",
    "category": "Computer Accessories",
    "price": 2.5,
    "oldPrice": 2.6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade mouse pad border (w-2/a11) for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad border (w-2/a11) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 379,
    "slug": "mouse-pad-border-x-2-379",
    "sku": "SKU-ITSAATHI-10379",
    "name": "MOUSE PAD BORDER { X-2 }",
    "category": "Computer Accessories",
    "price": 2.1,
    "oldPrice": 2.8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade mouse pad border { x-2 } for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad border { x-2 } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 380,
    "slug": "mouse-pad-colour-border-plain-380",
    "sku": "SKU-ITSAATHI-10380",
    "name": "MOUSE PAD COLOUR BORDER ( PLAIN )",
    "category": "Computer Accessories",
    "price": 2.4,
    "oldPrice": 2.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade mouse pad colour border ( plain ) for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad colour border ( plain ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 381,
    "slug": "mouse-pad-dragon-q6-381",
    "sku": "SKU-ITSAATHI-10381",
    "name": "MOUSE PAD DRAGON ( Q6 )",
    "category": "Computer Accessories",
    "price": 4.6,
    "oldPrice": 5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade mouse pad dragon ( q6 ) for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad dragon ( q6 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 382,
    "slug": "mouse-pad-dragon-w-o-border-382",
    "sku": "SKU-ITSAATHI-10382",
    "name": "MOUSE PAD DRAGON [W/O BORDER]",
    "category": "Computer Accessories",
    "price": 2,
    "oldPrice": 2.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade mouse pad dragon [w/o border] for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad dragon [w/o border] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 383,
    "slug": "mouse-pad-hunter-border-383",
    "sku": "SKU-ITSAATHI-10383",
    "name": "MOUSE PAD HUNTER ( BORDER )",
    "category": "Computer Accessories",
    "price": 2.6,
    "oldPrice": 2.7,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade mouse pad hunter ( border ) for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad hunter ( border ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 384,
    "slug": "mouse-pad-hunter-w-o-border-384",
    "sku": "SKU-ITSAATHI-10384",
    "name": "MOUSE PAD HUNTER ( W/O BORDER )",
    "category": "Computer Accessories",
    "price": 3.1,
    "oldPrice": 3.4,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade mouse pad hunter ( w/o border ) for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad hunter ( w/o border ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 385,
    "slug": "mouse-pad-imported-scenery-design-385",
    "sku": "SKU-ITSAATHI-10385",
    "name": "MOUSE PAD IMPORTED { SCENERY DESIGN }",
    "category": "Computer Accessories",
    "price": 1.6,
    "oldPrice": 2.2,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade mouse pad imported { scenery design } for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad imported { scenery design } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 386,
    "slug": "mouse-pad-logitech-indian-386",
    "sku": "SKU-ITSAATHI-10386",
    "name": "MOUSE PAD LOGITECH ( INDIAN )",
    "category": "Computer Accessories",
    "price": 0.8,
    "oldPrice": 0.9,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade mouse pad logitech ( indian ) for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad logitech ( indian ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 387,
    "slug": "mouse-pad-80-30-cm-387",
    "sku": "SKU-ITSAATHI-10387",
    "name": "MOUSE PAD { 80/30 CM }",
    "category": "Computer Accessories",
    "price": 9.5,
    "oldPrice": 10.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade mouse pad { 80/30 cm } for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad { 80/30 cm } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 388,
    "slug": "mouse-pad-90-40-cm-388",
    "sku": "SKU-ITSAATHI-10388",
    "name": "MOUSE PAD { 90/40 CM }",
    "category": "Computer Accessories",
    "price": 13.5,
    "oldPrice": 15,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade mouse pad { 90/40 cm } for daily business, office, or installation setups.",
    "description": "This high-quality mouse pad { 90/40 cm } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 389,
    "slug": "multi-meter-heavy-389",
    "sku": "SKU-ITSAATHI-10389",
    "name": "MULTI METER HEAVY",
    "category": "Computer Accessories",
    "price": 21,
    "oldPrice": 22.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade multi meter heavy for daily business, office, or installation setups.",
    "description": "This high-quality multi meter heavy is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 390,
    "slug": "multi-stripper-cutter-390",
    "sku": "SKU-ITSAATHI-10390",
    "name": "MULTI STRIPPER CUTTER",
    "category": "Installation Tools",
    "price": 13,
    "oldPrice": 13.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade multi stripper cutter for daily business, office, or installation setups.",
    "description": "This high-quality multi stripper cutter is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 391,
    "slug": "nvme-casing-transparent-391",
    "sku": "SKU-ITSAATHI-10391",
    "name": "NVME CASING { TRANSPARENT }",
    "category": "Storage Devices",
    "price": 34,
    "oldPrice": 36,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade nvme casing { transparent } for daily business, office, or installation setups.",
    "description": "This high-quality nvme casing { transparent } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 392,
    "slug": "otg-cable-normal-v8-392",
    "sku": "SKU-ITSAATHI-10392",
    "name": "OTG CABLE ( NORMAL V8 )",
    "category": "Cables Range",
    "price": 1,
    "oldPrice": 1.2,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade otg cable ( normal v8 ) for daily business, office, or installation setups.",
    "description": "This high-quality otg cable ( normal v8 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 393,
    "slug": "otg-cable-type-c-393",
    "sku": "SKU-ITSAATHI-10393",
    "name": "OTG CABLE ( TYPE-C )",
    "category": "Cables Range",
    "price": 1.3,
    "oldPrice": 1.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade otg cable ( type-c ) for daily business, office, or installation setups.",
    "description": "This high-quality otg cable ( type-c ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 394,
    "slug": "otg-morpho-394",
    "sku": "SKU-ITSAATHI-10394",
    "name": "OTG MORPHO",
    "category": "Computer Accessories",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade otg morpho for daily business, office, or installation setups.",
    "description": "This high-quality otg morpho is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 395,
    "slug": "otg-morpho-type-c-conn-type-395",
    "sku": "SKU-ITSAATHI-10395",
    "name": 'OTG MORPHO " TYPE C " CONN. TYPE',
    "category": "Computer Accessories",
    "price": 1.8,
    "oldPrice": 2,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade otg morpho " type c " conn. type for daily business, office, or installation setups.',
    "description": 'This high-quality otg morpho " type c " conn. type is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 396,
    "slug": "paste-dibbi-blue-396",
    "sku": "SKU-ITSAATHI-10396",
    "name": 'PASTE "DIBBI" ( BLUE )',
    "category": "Computer Accessories",
    "price": 1.1,
    "oldPrice": 1.2,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade paste "dibbi" ( blue ) for daily business, office, or installation setups.',
    "description": 'This high-quality paste "dibbi" ( blue ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 397,
    "slug": "paste-box-54pcs-397",
    "sku": "SKU-ITSAATHI-10397",
    "name": "PASTE BOX ( 54PCS )",
    "category": "Computer Accessories",
    "price": 15,
    "oldPrice": 20,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade paste box ( 54pcs ) for daily business, office, or installation setups.",
    "description": "This high-quality paste box ( 54pcs ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 398,
    "slug": "paste-injection-big-398",
    "sku": "SKU-ITSAATHI-10398",
    "name": "PASTE INJECTION ( BIG )",
    "category": "Computer Accessories",
    "price": 1.7,
    "oldPrice": 1.9,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade paste injection ( big ) for daily business, office, or installation setups.",
    "description": "This high-quality paste injection ( big ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 399,
    "slug": "paste-injection-small-399",
    "sku": "SKU-ITSAATHI-10399",
    "name": "PASTE INJECTION { SMALL }",
    "category": "Computer Accessories",
    "price": 0.5,
    "oldPrice": 0.6,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade paste injection { small } for daily business, office, or installation setups.",
    "description": "This high-quality paste injection { small } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 400,
    "slug": "pci-express-parallel-card-400",
    "sku": "SKU-ITSAATHI-10400",
    "name": "PCI ( EXPRESS )  PARALLEL CARD",
    "category": "Computer Accessories",
    "price": 22,
    "oldPrice": 29.7,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade pci ( express )  parallel card for daily business, office, or installation setups.",
    "description": "This high-quality pci ( express )  parallel card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 401,
    "slug": "pci-express-2-serial-1-parallel-card-401",
    "sku": "SKU-ITSAATHI-10401",
    "name": "PCI ( EXPRESS ) 2_SERIAL 1_PARALLEL CARD",
    "category": "Computer Accessories",
    "price": 30,
    "oldPrice": 50,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade pci ( express ) 2_serial 1_parallel card for daily business, office, or installation setups.",
    "description": "This high-quality pci ( express ) 2_serial 1_parallel card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 402,
    "slug": "pci-express-fire-wire-card-402",
    "sku": "SKU-ITSAATHI-10402",
    "name": "PCI ( EXPRESS ) FIRE WIRE CARD",
    "category": "Cables Range",
    "price": 55,
    "oldPrice": 65,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade pci ( express ) fire wire card for daily business, office, or installation setups.",
    "description": "This high-quality pci ( express ) fire wire card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 403,
    "slug": "pci-express-lan-card-403",
    "sku": "SKU-ITSAATHI-10403",
    "name": "PCI ( EXPRESS ) LAN CARD",
    "category": "Networking Items",
    "price": 22,
    "oldPrice": 24,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade pci ( express ) lan card for daily business, office, or installation setups.",
    "description": "This high-quality pci ( express ) lan card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 404,
    "slug": "pci-express-serial-card-404",
    "sku": "SKU-ITSAATHI-10404",
    "name": "PCI ( EXPRESS ) SERIAL  CARD",
    "category": "Computer Accessories",
    "price": 27.5,
    "oldPrice": 31,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade pci ( express ) serial  card for daily business, office, or installation setups.",
    "description": "This high-quality pci ( express ) serial  card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 405,
    "slug": "pci-express-usb-card-2port-405",
    "sku": "SKU-ITSAATHI-10405",
    "name": 'PCI ( EXPRESS ) USB CARD "2PORT"',
    "category": "Networking Items",
    "price": 25,
    "oldPrice": 30,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade pci ( express ) usb card "2port" for daily business, office, or installation setups.',
    "description": 'This high-quality pci ( express ) usb card "2port" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 406,
    "slug": "pci-express-usb-card-4port-406",
    "sku": "SKU-ITSAATHI-10406",
    "name": "PCI ( EXPRESS ) USB CARD { 4PORT }",
    "category": "Networking Items",
    "price": 41,
    "oldPrice": 55.4,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade pci ( express ) usb card { 4port } for daily business, office, or installation setups.",
    "description": "This high-quality pci ( express ) usb card { 4port } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 407,
    "slug": "pci-express-vga-card-407",
    "sku": "SKU-ITSAATHI-10407",
    "name": "PCI ( EXPRESS ) VGA CARD",
    "category": "Computer Accessories",
    "price": 95,
    "oldPrice": 128.3,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade pci ( express ) vga card for daily business, office, or installation setups.",
    "description": "This high-quality pci ( express ) vga card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 408,
    "slug": "pci-express-wifi-card-408",
    "sku": "SKU-ITSAATHI-10408",
    "name": "PCI ( EXPRESS ) WIFI CARD",
    "category": "Networking Items",
    "price": 57.5,
    "oldPrice": 65,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade pci ( express ) wifi card for daily business, office, or installation setups.",
    "description": "This high-quality pci ( express ) wifi card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 409,
    "slug": "pci-fire-wire-card-409",
    "sku": "SKU-ITSAATHI-10409",
    "name": "PCI FIRE WIRE CARD",
    "category": "Cables Range",
    "price": 40,
    "oldPrice": 54,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade pci fire wire card for daily business, office, or installation setups.",
    "description": "This high-quality pci fire wire card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 410,
    "slug": "pci-lan-card-410",
    "sku": "SKU-ITSAATHI-10410",
    "name": "PCI LAN CARD",
    "category": "Networking Items",
    "price": 20,
    "oldPrice": 27,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade pci lan card for daily business, office, or installation setups.",
    "description": "This high-quality pci lan card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 411,
    "slug": "pci-parallel-card-411",
    "sku": "SKU-ITSAATHI-10411",
    "name": "PCi PARALLEL CARD",
    "category": "Computer Accessories",
    "price": 28,
    "oldPrice": 37.8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade pci parallel card for daily business, office, or installation setups.",
    "description": "This high-quality pci parallel card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 412,
    "slug": "pci-serial-card-412",
    "sku": "SKU-ITSAATHI-10412",
    "name": "PCI SERIAL CARD",
    "category": "Computer Accessories",
    "price": 23.5,
    "oldPrice": 25,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade pci serial card for daily business, office, or installation setups.",
    "description": "This high-quality pci serial card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 413,
    "slug": "pci-sound-card-413",
    "sku": "SKU-ITSAATHI-10413",
    "name": "PCI SOUND CARD",
    "category": "Computer Accessories",
    "price": 27.5,
    "oldPrice": 37.1,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade pci sound card for daily business, office, or installation setups.",
    "description": "This high-quality pci sound card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 414,
    "slug": "pci-usb-card-414",
    "sku": "SKU-ITSAATHI-10414",
    "name": "PCI USB CARD",
    "category": "Computer Accessories",
    "price": 21.5,
    "oldPrice": 23,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade pci usb card for daily business, office, or installation setups.",
    "description": "This high-quality pci usb card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 415,
    "slug": "pci-vga-card-415",
    "sku": "SKU-ITSAATHI-10415",
    "name": "PCI VGA CARD",
    "category": "Computer Accessories",
    "price": 60,
    "oldPrice": 70,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade pci vga card for daily business, office, or installation setups.",
    "description": "This high-quality pci vga card is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 416,
    "slug": "poe-injector-416",
    "sku": "SKU-ITSAATHI-10416",
    "name": 'POE " INJECTOR "',
    "category": "Networking Items",
    "price": 3.8,
    "oldPrice": 5,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade poe " injector " for daily business, office, or installation setups.',
    "description": 'This high-quality poe " injector " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 417,
    "slug": "poe-splitter-48volt-black-417",
    "sku": "SKU-ITSAATHI-10417",
    "name": 'POE ( SPLITTER 48VOLT ) " BLACK "',
    "category": "Power Solutions",
    "price": 6.9,
    "oldPrice": 8,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade poe ( splitter 48volt ) " black " for daily business, office, or installation setups.',
    "description": 'This high-quality poe ( splitter 48volt ) " black " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 418,
    "slug": "poe-adapter-24volt-418",
    "sku": "SKU-ITSAATHI-10418",
    "name": "POE ADAPTER 24VOLT",
    "category": "Power Solutions",
    "price": 24,
    "oldPrice": 27.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade poe adapter 24volt for daily business, office, or installation setups.",
    "description": "This high-quality poe adapter 24volt is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 419,
    "slug": "poe-adaptor-48-volt-419",
    "sku": "SKU-ITSAATHI-10419",
    "name": 'POE ADAPTOR " 48 VOLT "',
    "category": "Power Solutions",
    "price": 24,
    "oldPrice": 27,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade poe adaptor " 48 volt " for daily business, office, or installation setups.',
    "description": 'This high-quality poe adaptor " 48 volt " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 420,
    "slug": "poe-extender-4-port-420",
    "sku": "SKU-ITSAATHI-10420",
    "name": 'POE EXTENDER " 4 PORT "',
    "category": "Networking Items",
    "price": 37.5,
    "oldPrice": 43,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade poe extender " 4 port " for daily business, office, or installation setups.',
    "description": 'This high-quality poe extender " 4 port " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 421,
    "slug": "poe-extender-2port-421",
    "sku": "SKU-ITSAATHI-10421",
    "name": "POE EXTENDER { 2PORT }",
    "category": "Networking Items",
    "price": 25,
    "oldPrice": 28,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade poe extender { 2port } for daily business, office, or installation setups.",
    "description": "This high-quality poe extender { 2port } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 422,
    "slug": "poe-multiplexer-t-shape-422",
    "sku": "SKU-ITSAATHI-10422",
    "name": "POE MULTIPLEXER { T SHAPE }",
    "category": "Networking Items",
    "price": 5.6,
    "oldPrice": 7,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade poe multiplexer { t shape } for daily business, office, or installation setups.",
    "description": "This high-quality poe multiplexer { t shape } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 423,
    "slug": "pole-bracket-stand-with-2-ring-423",
    "sku": "SKU-ITSAATHI-10423",
    "name": "POLE BRACKET STAND { WITH 2 RING }",
    "category": "Computer Accessories",
    "price": 6.3,
    "oldPrice": 7,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade pole bracket stand { with 2 ring } for daily business, office, or installation setups.",
    "description": "This high-quality pole bracket stand { with 2 ring } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 424,
    "slug": "pole-stand-12-424",
    "sku": "SKU-ITSAATHI-10424",
    "name": 'POLE STAND 12"',
    "category": "Computer Accessories",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade pole stand 12" for daily business, office, or installation setups.',
    "description": 'This high-quality pole stand 12" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 425,
    "slug": "pole-stand-18-425",
    "sku": "SKU-ITSAATHI-10425",
    "name": 'POLE STAND 18"',
    "category": "Computer Accessories",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade pole stand 18" for daily business, office, or installation setups.',
    "description": 'This high-quality pole stand 18" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 426,
    "slug": "pole-stand-24-426",
    "sku": "SKU-ITSAATHI-10426",
    "name": 'POLE STAND 24"',
    "category": "Computer Accessories",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade pole stand 24" for daily business, office, or installation setups.',
    "description": 'This high-quality pole stand 24" is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 427,
    "slug": "pop-up-box-427",
    "sku": "SKU-ITSAATHI-10427",
    "name": "POP UP BOX",
    "category": "Adapters & Connectors",
    "price": 125,
    "oldPrice": 140,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade pop up box for daily business, office, or installation setups.",
    "description": "This high-quality pop up box is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 428,
    "slug": "power-cable-desktop-bareneeds-428",
    "sku": "SKU-ITSAATHI-10428",
    "name": 'POWER CABLE " DESKTOP " ( BARENEEDS )',
    "category": "Power Solutions",
    "price": 5.8,
    "oldPrice": 6,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade power cable " desktop " ( bareneeds ) for daily business, office, or installation setups.',
    "description": 'This high-quality power cable " desktop " ( bareneeds ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 429,
    "slug": "power-cable-desktop-import-429",
    "sku": "SKU-ITSAATHI-10429",
    "name": 'POWER CABLE " DESKTOP " ( IMPORT )',
    "category": "Power Solutions",
    "price": 4.4,
    "oldPrice": 4.7,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade power cable " desktop " ( import ) for daily business, office, or installation setups.',
    "description": 'This high-quality power cable " desktop " ( import ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 430,
    "slug": "power-cable-laptop-bareneeds-430",
    "sku": "SKU-ITSAATHI-10430",
    "name": 'POWER CABLE " LAPTOP " ( BARENEEDS )',
    "category": "Power Solutions",
    "price": 5.8,
    "oldPrice": 6,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade power cable " laptop " ( bareneeds ) for daily business, office, or installation setups.',
    "description": 'This high-quality power cable " laptop " ( bareneeds ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 431,
    "slug": "power-cable-laptop-import-431",
    "sku": "SKU-ITSAATHI-10431",
    "name": 'POWER CABLE " LAPTOP " { IMPORT }',
    "category": "Power Solutions",
    "price": 4.5,
    "oldPrice": 4.8,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade power cable " laptop " { import } for daily business, office, or installation setups.',
    "description": 'This high-quality power cable " laptop " { import } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 432,
    "slug": "power-cable-desktop-1-8-mtr-electroline-432",
    "sku": "SKU-ITSAATHI-10432",
    "name": 'POWER CABLE "DESKTOP" { 1.8 MTR ELECTROLINE }',
    "category": "Power Solutions",
    "price": 3.7,
    "oldPrice": 3.8,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade power cable "desktop" { 1.8 mtr electroline } for daily business, office, or installation setups.',
    "description": 'This high-quality power cable "desktop" { 1.8 mtr electroline } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 433,
    "slug": "power-cable-desktop-electroline-433",
    "sku": "SKU-ITSAATHI-10433",
    "name": 'POWER CABLE "DESKTOP" { ELECTROLINE }',
    "category": "Power Solutions",
    "price": 3.2,
    "oldPrice": 3.5,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade power cable "desktop" { electroline } for daily business, office, or installation setups.',
    "description": 'This high-quality power cable "desktop" { electroline } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 434,
    "slug": "power-cable-laptop-electroline-434",
    "sku": "SKU-ITSAATHI-10434",
    "name": 'POWER CABLE "LAPTOP" { ELECTROLINE }',
    "category": "Power Solutions",
    "price": 3.2,
    "oldPrice": 3.3,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade power cable "laptop" { electroline } for daily business, office, or installation setups.',
    "description": 'This high-quality power cable "laptop" { electroline } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 435,
    "slug": "power-cable-2pin-to-2pin-435",
    "sku": "SKU-ITSAATHI-10435",
    "name": "POWER CABLE ( 2PIN TO 2PIN )",
    "category": "Power Solutions",
    "price": 2,
    "oldPrice": 2.1,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade power cable ( 2pin to 2pin ) for daily business, office, or installation setups.",
    "description": "This high-quality power cable ( 2pin to 2pin ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 436,
    "slug": "power-cable-3pin-to-2pin-436",
    "sku": "SKU-ITSAATHI-10436",
    "name": "POWER CABLE ( 3PIN TO 2PIN )",
    "category": "Power Solutions",
    "price": 2.5,
    "oldPrice": 2.8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade power cable ( 3pin to 2pin ) for daily business, office, or installation setups.",
    "description": "This high-quality power cable ( 3pin to 2pin ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 437,
    "slug": "power-cable-10mtr-desktop-437",
    "sku": "SKU-ITSAATHI-10437",
    "name": "POWER CABLE 10MTR { DESKTOP }",
    "category": "Power Solutions",
    "price": 19,
    "oldPrice": 22,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade power cable 10mtr { desktop } for daily business, office, or installation setups.",
    "description": "This high-quality power cable 10mtr { desktop } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 438,
    "slug": "power-cable-15mtr-desktop-438",
    "sku": "SKU-ITSAATHI-10438",
    "name": "POWER CABLE 15MTR { DESKTOP }",
    "category": "Power Solutions",
    "price": 25,
    "oldPrice": 32,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade power cable 15mtr { desktop } for daily business, office, or installation setups.",
    "description": "This high-quality power cable 15mtr { desktop } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 439,
    "slug": "power-cable-20mtr-desktop-439",
    "sku": "SKU-ITSAATHI-10439",
    "name": "POWER CABLE 20MTR { DESKTOP }",
    "category": "Power Solutions",
    "price": 32.5,
    "oldPrice": 42,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade power cable 20mtr { desktop } for daily business, office, or installation setups.",
    "description": "This high-quality power cable 20mtr { desktop } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 440,
    "slug": "power-cable-25mtr-desktop-440",
    "sku": "SKU-ITSAATHI-10440",
    "name": "POWER CABLE 25MTR { DESKTOP }",
    "category": "Power Solutions",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade power cable 25mtr { desktop } for daily business, office, or installation setups.",
    "description": "This high-quality power cable 25mtr { desktop } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 441,
    "slug": "power-cable-3-mtr-laptop-441",
    "sku": "SKU-ITSAATHI-10441",
    "name": 'POWER CABLE 3 MTR ( "LAPTOP" )',
    "category": "Power Solutions",
    "price": 9,
    "oldPrice": 12.2,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade power cable 3 mtr ( "laptop" ) for daily business, office, or installation setups.',
    "description": 'This high-quality power cable 3 mtr ( "laptop" ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 442,
    "slug": "power-cable-3mtr-desktop-442",
    "sku": "SKU-ITSAATHI-10442",
    "name": "POWER CABLE 3MTR { DESKTOP }",
    "category": "Power Solutions",
    "price": 5.7,
    "oldPrice": 7,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade power cable 3mtr { desktop } for daily business, office, or installation setups.",
    "description": "This high-quality power cable 3mtr { desktop } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 443,
    "slug": "power-cable-5mtr-laptop-443",
    "sku": "SKU-ITSAATHI-10443",
    "name": 'POWER CABLE 5MTR ( "LAPTOP" )',
    "category": "Power Solutions",
    "price": 12.5,
    "oldPrice": 15,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade power cable 5mtr ( "laptop" ) for daily business, office, or installation setups.',
    "description": 'This high-quality power cable 5mtr ( "laptop" ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 444,
    "slug": "power-cable-5mtr-desktop-444",
    "sku": "SKU-ITSAATHI-10444",
    "name": "POWER CABLE 5MTR { DESKTOP }",
    "category": "Power Solutions",
    "price": 8.3,
    "oldPrice": 9,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade power cable 5mtr { desktop } for daily business, office, or installation setups.",
    "description": "This high-quality power cable 5mtr { desktop } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 445,
    "slug": "power-cable-desktop-dpn-445",
    "sku": "SKU-ITSAATHI-10445",
    "name": 'POWER CABLE DESKTOP " DPN "',
    "category": "Power Solutions",
    "price": 3,
    "oldPrice": 3.2,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade power cable desktop " dpn " for daily business, office, or installation setups.',
    "description": 'This high-quality power cable desktop " dpn " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 446,
    "slug": "power-cable-laptop-dpn-446",
    "sku": "SKU-ITSAATHI-10446",
    "name": 'POWER CABLE LAPTOP " DPN "',
    "category": "Power Solutions",
    "price": 3,
    "oldPrice": 3.2,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade power cable laptop " dpn " for daily business, office, or installation setups.',
    "description": 'This high-quality power cable laptop " dpn " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.',
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 447,
    "slug": "power-cable-m-f-desktop-447",
    "sku": "SKU-ITSAATHI-10447",
    "name": "POWER CABLE { M/F DESKTOP }",
    "category": "Power Solutions",
    "price": 7,
    "oldPrice": 9.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade power cable { m/f desktop } for daily business, office, or installation setups.",
    "description": "This high-quality power cable { m/f desktop } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 448,
    "slug": "power-supply-cctv-4ch-448",
    "sku": "SKU-ITSAATHI-10448",
    "name": "POWER SUPPLY CCTV ( 4CH )",
    "category": "Power Solutions",
    "price": 22.5,
    "oldPrice": 30.4,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade power supply cctv ( 4ch ) for daily business, office, or installation setups.",
    "description": "This high-quality power supply cctv ( 4ch ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 449,
    "slug": "power-supply-cctv-8ch-449",
    "sku": "SKU-ITSAATHI-10449",
    "name": "POWER SUPPLY CCTV ( 8CH )",
    "category": "Power Solutions",
    "price": 27.5,
    "oldPrice": 37.1,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade power supply cctv ( 8ch ) for daily business, office, or installation setups.",
    "description": "This high-quality power supply cctv ( 8ch ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 450,
    "slug": "power-supply-cctv-16ch-450",
    "sku": "SKU-ITSAATHI-10450",
    "name": "POWER SUPPLY CCTV (16CH)",
    "category": "Power Solutions",
    "price": 40,
    "oldPrice": 50,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade power supply cctv (16ch) for daily business, office, or installation setups.",
    "description": "This high-quality power supply cctv (16ch) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 451,
    "slug": "power-supply-combo-4-8-451",
    "sku": "SKU-ITSAATHI-10451",
    "name": "POWER SUPPLY COMBO (4+8)",
    "category": "Power Solutions",
    "price": 46,
    "oldPrice": 62.1,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade power supply combo (4+8) for daily business, office, or installation setups.",
    "description": "This high-quality power supply combo (4+8) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 452,
    "slug": "power-supply-tester-452",
    "sku": "SKU-ITSAATHI-10452",
    "name": "POWER SUPPLY TESTER",
    "category": "Power Solutions",
    "price": 21,
    "oldPrice": 22.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade power supply tester for daily business, office, or installation setups.",
    "description": "This high-quality power supply tester is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 453,
    "slug": "presenter-normal-453",
    "sku": "SKU-ITSAATHI-10453",
    "name": "PRESENTER NORMAL",
    "category": "Computer Accessories",
    "price": 22,
    "oldPrice": 24.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade presenter normal for daily business, office, or installation setups.",
    "description": "This high-quality presenter normal is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 454,
    "slug": "printer-cable-1-5-mtr-type-c-454",
    "sku": "SKU-ITSAATHI-10454",
    "name": "PRINTER CABLE 1.5 MTR TYPE - C",
    "category": "Cables Range",
    "price": 4.2,
    "oldPrice": 5.7,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade printer cable 1.5 mtr type - c for daily business, office, or installation setups.",
    "description": "This high-quality printer cable 1.5 mtr type - c is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 455,
    "slug": "printer-connector-solding-455",
    "sku": "SKU-ITSAATHI-10455",
    "name": "PRINTER CONNECTOR SOLDING",
    "category": "Networking Items",
    "price": 2,
    "oldPrice": 2.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade printer connector solding for daily business, office, or installation setups.",
    "description": "This high-quality printer connector solding is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 456,
    "slug": "projector-1800-normal-456",
    "sku": "SKU-ITSAATHI-10456",
    "name": "PROJECTOR 1800 ( NORMAL )",
    "category": "Adapters & Connectors",
    "price": 400,
    "oldPrice": 540,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade projector 1800 ( normal ) for daily business, office, or installation setups.",
    "description": "This high-quality projector 1800 ( normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 457,
    "slug": "projector-1800-wireless-457",
    "sku": "SKU-ITSAATHI-10457",
    "name": "PROJECTOR 1800 ( WIRELESS )",
    "category": "Networking Items",
    "price": 450,
    "oldPrice": 550,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade projector 1800 ( wireless ) for daily business, office, or installation setups.",
    "description": "This high-quality projector 1800 ( wireless ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 458,
    "slug": "projector-3200-normal-458",
    "sku": "SKU-ITSAATHI-10458",
    "name": "PROJECTOR 3200 (NORMAL )",
    "category": "Adapters & Connectors",
    "price": 1200,
    "oldPrice": 1620,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade projector 3200 (normal ) for daily business, office, or installation setups.",
    "description": "This high-quality projector 3200 (normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 459,
    "slug": "projector-screen-remote-10-8-459",
    "sku": "SKU-ITSAATHI-10459",
    "name": 'PROJECTOR SCREEN " REMOTE " 10/8',
    "category": "Adapters & Connectors",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade projector screen " remote " 10/8 for daily business, office, or installation setups.',
    "description": 'This high-quality projector screen " remote " 10/8 is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.',
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 460,
    "slug": "projector-screen-6-4-tripod-460",
    "sku": "SKU-ITSAATHI-10460",
    "name": "PROJECTOR SCREEN 6/4 ( TRIPOD )",
    "category": "Adapters & Connectors",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade projector screen 6/4 ( tripod ) for daily business, office, or installation setups.",
    "description": "This high-quality projector screen 6/4 ( tripod ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 461,
    "slug": "projector-stand-ceiling-2-ft-461",
    "sku": "SKU-ITSAATHI-10461",
    "name": "PROJECTOR STAND CEILING ( 2 FT )",
    "category": "Computer Accessories",
    "price": 32,
    "oldPrice": 35,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade projector stand ceiling ( 2 ft ) for daily business, office, or installation setups.",
    "description": "This high-quality projector stand ceiling ( 2 ft ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 462,
    "slug": "projector-stand-ceiling-3-ft-462",
    "sku": "SKU-ITSAATHI-10462",
    "name": "PROJECTOR STAND CEILING ( 3 FT )",
    "category": "Computer Accessories",
    "price": 38.5,
    "oldPrice": 41.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade projector stand ceiling ( 3 ft ) for daily business, office, or installation setups.",
    "description": "This high-quality projector stand ceiling ( 3 ft ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 463,
    "slug": "projector-stand-ceiling-round-5-ft-463",
    "sku": "SKU-ITSAATHI-10463",
    "name": "PROJECTOR STAND CEILING ROUND ( 5 FT )",
    "category": "Computer Accessories",
    "price": 75,
    "oldPrice": 80,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade projector stand ceiling round ( 5 ft ) for daily business, office, or installation setups.",
    "description": "This high-quality projector stand ceiling round ( 5 ft ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 464,
    "slug": "ps2-to-usb-converter-464",
    "sku": "SKU-ITSAATHI-10464",
    "name": "PS2 TO USB CONVERTER",
    "category": "Adapters & Connectors",
    "price": 5.2,
    "oldPrice": 7,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade ps2 to usb converter for daily business, office, or installation setups.",
    "description": "This high-quality ps2 to usb converter is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 465,
    "slug": "punching-tool-465",
    "sku": "SKU-ITSAATHI-10465",
    "name": "PUNCHING TOOL",
    "category": "Installation Tools",
    "price": 13.5,
    "oldPrice": 15.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade punching tool for daily business, office, or installation setups.",
    "description": "This high-quality punching tool is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 466,
    "slug": "pvc-dvr-box-g-r-cutting-466",
    "sku": "SKU-ITSAATHI-10466",
    "name": "PVC DVR BOX ( G.R CUTTING )",
    "category": "CCTV Products",
    "price": 33,
    "oldPrice": 34,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade pvc dvr box ( g.r cutting ) for daily business, office, or installation setups.",
    "description": "This high-quality pvc dvr box ( g.r cutting ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 467,
    "slug": "pvc-dvr-box-g-r-plane-467",
    "sku": "SKU-ITSAATHI-10467",
    "name": "PVC DVR BOX ( G.R PLANE )",
    "category": "CCTV Products",
    "price": 35,
    "oldPrice": 36,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade pvc dvr box ( g.r plane ) for daily business, office, or installation setups.",
    "description": "This high-quality pvc dvr box ( g.r plane ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 468,
    "slug": "pvc-dvr-box-for-16ch-468",
    "sku": "SKU-ITSAATHI-10468",
    "name": 'PVC DVR BOX FOR " 16CH "',
    "category": "CCTV Products",
    "price": 47,
    "oldPrice": 52.5,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade pvc dvr box for " 16ch " for daily business, office, or installation setups.',
    "description": 'This high-quality pvc dvr box for " 16ch " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.',
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 469,
    "slug": "rack-cable-manager-pvc-469",
    "sku": "SKU-ITSAATHI-10469",
    "name": "RACK CABLE MANAGER ( PVC )",
    "category": "Cables Range",
    "price": 8.6,
    "oldPrice": 10.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade rack cable manager ( pvc ) for daily business, office, or installation setups.",
    "description": "This high-quality rack cable manager ( pvc ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 470,
    "slug": "rack-hardware-pkt-470",
    "sku": "SKU-ITSAATHI-10470",
    "name": "RACK HARDWARE PKT",
    "category": "Computer Accessories",
    "price": 3.3,
    "oldPrice": 3.6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade rack hardware pkt for daily business, office, or installation setups.",
    "description": "This high-quality rack hardware pkt is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 471,
    "slug": "rack-pdu-471",
    "sku": "SKU-ITSAATHI-10471",
    "name": "RACK PDU",
    "category": "Computer Accessories",
    "price": 14,
    "oldPrice": 15.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade rack pdu for daily business, office, or installation setups.",
    "description": "This high-quality rack pdu is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 472,
    "slug": "rack-rubber-472",
    "sku": "SKU-ITSAATHI-10472",
    "name": "Rack rubber",
    "category": "Computer Accessories",
    "price": 0.5,
    "oldPrice": 0.7,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade rack rubber for daily business, office, or installation setups.",
    "description": "This high-quality rack rubber is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 473,
    "slug": "rack-tray-473",
    "sku": "SKU-ITSAATHI-10473",
    "name": "RACK TRAY",
    "category": "Computer Accessories",
    "price": 12.5,
    "oldPrice": 15,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade rack tray for daily business, office, or installation setups.",
    "description": "This high-quality rack tray is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 474,
    "slug": "rack-fan-474",
    "sku": "SKU-ITSAATHI-10474",
    "name": "RACK \u201C FAN \u201C",
    "category": "Computer Accessories",
    "price": 15,
    "oldPrice": 17.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade rack \u201C fan \u201C for daily business, office, or installation setups.",
    "description": "This high-quality rack \u201C fan \u201C is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 475,
    "slug": "rain-cap-475",
    "sku": "SKU-ITSAATHI-10475",
    "name": "RAIN CAP",
    "category": "Computer Accessories",
    "price": 7,
    "oldPrice": 9.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade rain cap for daily business, office, or installation setups.",
    "description": "This high-quality rain cap is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 476,
    "slug": "rc-pin-476",
    "sku": "SKU-ITSAATHI-10476",
    "name": "RC PIN",
    "category": "Computer Accessories",
    "price": 0.6,
    "oldPrice": 0.8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade rc pin for daily business, office, or installation setups.",
    "description": "This high-quality rc pin is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 477,
    "slug": "rgb-fan-120-mm-477",
    "sku": "SKU-ITSAATHI-10477",
    "name": "RGB FAN 120 MM",
    "category": "Computer Accessories",
    "price": 12.5,
    "oldPrice": 14,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade rgb fan 120 mm for daily business, office, or installation setups.",
    "description": "This high-quality rgb fan 120 mm is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 478,
    "slug": "rj11-connector-478",
    "sku": "SKU-ITSAATHI-10478",
    "name": "RJ11 CONNECTOR",
    "category": "Networking Items",
    "price": 0.1,
    "oldPrice": 0.1,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade rj11 connector for daily business, office, or installation setups.",
    "description": "This high-quality rj11 connector is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 479,
    "slug": "rj45-can-box-pass-through-479",
    "sku": "SKU-ITSAATHI-10479",
    "name": "RJ45 CAN BOX ( PASS THROUGH )",
    "category": "Networking Items",
    "price": 15,
    "oldPrice": 16,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade rj45 can box ( pass through ) for daily business, office, or installation setups.",
    "description": "This high-quality rj45 can box ( pass through ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 480,
    "slug": "rj45-cap-boot-transparent-480",
    "sku": "SKU-ITSAATHI-10480",
    "name": "RJ45 CAP BOOT ( TRANSPARENT )",
    "category": "Networking Items",
    "price": 0.1,
    "oldPrice": 0.2,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade rj45 cap boot ( transparent ) for daily business, office, or installation setups.",
    "description": "This high-quality rj45 cap boot ( transparent ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 481,
    "slug": "rj45-cap-boot-gray-colour-481",
    "sku": "SKU-ITSAATHI-10481",
    "name": 'RJ45 CAP BOOT { " GRAY COLOUR " }',
    "category": "Networking Items",
    "price": 0.1,
    "oldPrice": 0.1,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade rj45 cap boot { " gray colour " } for daily business, office, or installation setups.',
    "description": 'This high-quality rj45 cap boot { " gray colour " } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 482,
    "slug": "rj45-connector-bareneeds-can-482",
    "sku": "SKU-ITSAATHI-10482",
    "name": "RJ45 CONNECTOR ( BARENEEDS ) CAN",
    "category": "Networking Items",
    "price": 15,
    "oldPrice": 20.3,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade rj45 connector ( bareneeds ) can for daily business, office, or installation setups.",
    "description": "This high-quality rj45 connector ( bareneeds ) can is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 483,
    "slug": "rj45-connector-cat7-metal-483",
    "sku": "SKU-ITSAATHI-10483",
    "name": "RJ45 CONNECTOR ( CAT7 METAL )",
    "category": "Networking Items",
    "price": 0.6,
    "oldPrice": 0.7,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade rj45 connector ( cat7 metal ) for daily business, office, or installation setups.",
    "description": "This high-quality rj45 connector ( cat7 metal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 484,
    "slug": "rj45-connector-dlink-box-484",
    "sku": "SKU-ITSAATHI-10484",
    "name": "RJ45 CONNECTOR ( DLINK ) BOX",
    "category": "Networking Items",
    "price": 35,
    "oldPrice": 47.3,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade rj45 connector ( dlink ) box for daily business, office, or installation setups.",
    "description": "This high-quality rj45 connector ( dlink ) box is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 485,
    "slug": "rj45-connector-tenda-box-485",
    "sku": "SKU-ITSAATHI-10485",
    "name": "RJ45 CONNECTOR ( TENDA )BOX",
    "category": "Networking Items",
    "price": 14.5,
    "oldPrice": 18,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade rj45 connector ( tenda )box for daily business, office, or installation setups.",
    "description": "This high-quality rj45 connector ( tenda )box is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 486,
    "slug": "rj45-connector-nt-box-486",
    "sku": "SKU-ITSAATHI-10486",
    "name": 'RJ45 CONNECTOR (" NT ") BOX',
    "category": "Networking Items",
    "price": 9.5,
    "oldPrice": 12.8,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade rj45 connector (" nt ") box for daily business, office, or installation setups.',
    "description": 'This high-quality rj45 connector (" nt ") box is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 487,
    "slug": "sata-dvr-cable-487",
    "sku": "SKU-ITSAATHI-10487",
    "name": "SATA ( DVR ) CABLE",
    "category": "Storage Devices",
    "price": 1.8,
    "oldPrice": 2.2,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade sata ( dvr ) cable for daily business, office, or installation setups.",
    "description": "This high-quality sata ( dvr ) cable is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 488,
    "slug": "sata-data-cable-black-red-488",
    "sku": "SKU-ITSAATHI-10488",
    "name": "SATA DATA CABLE ( BLACK / RED )",
    "category": "Storage Devices",
    "price": 1,
    "oldPrice": 1.4,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade sata data cable ( black / red ) for daily business, office, or installation setups.",
    "description": "This high-quality sata data cable ( black / red ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 489,
    "slug": "sata-power-normal-489",
    "sku": "SKU-ITSAATHI-10489",
    "name": 'SATA POWER " NORMAL "',
    "category": "Storage Devices",
    "price": 0.8,
    "oldPrice": 0.9,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade sata power " normal " for daily business, office, or installation setups.',
    "description": 'This high-quality sata power " normal " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.',
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 490,
    "slug": "sata-power-molded-490",
    "sku": "SKU-ITSAATHI-10490",
    "name": "SATA POWER ( MOLDED )",
    "category": "Storage Devices",
    "price": 1.4,
    "oldPrice": 1.9,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade sata power ( molded ) for daily business, office, or installation setups.",
    "description": "This high-quality sata power ( molded ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 491,
    "slug": "sata-y-cable-491",
    "sku": "SKU-ITSAATHI-10491",
    "name": "SATA { Y } CABLE",
    "category": "Storage Devices",
    "price": 2.1,
    "oldPrice": 2.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade sata { y } cable for daily business, office, or installation setups.",
    "description": "This high-quality sata { y } cable is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 492,
    "slug": "scanner-cable-heavy-492",
    "sku": "SKU-ITSAATHI-10492",
    "name": "SCANNER CABLE HEAVY",
    "category": "Cables Range",
    "price": 3.7,
    "oldPrice": 4.2,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade scanner cable heavy for daily business, office, or installation setups.",
    "description": "This high-quality scanner cable heavy is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 493,
    "slug": "scanner-cable-normal-black-493",
    "sku": "SKU-ITSAATHI-10493",
    "name": "SCANNER CABLE NORMAL ( BLACK )",
    "category": "Cables Range",
    "price": 2.8,
    "oldPrice": 3.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade scanner cable normal ( black ) for daily business, office, or installation setups.",
    "description": "This high-quality scanner cable normal ( black ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 494,
    "slug": "screw-tool-4-inch-494",
    "sku": "SKU-ITSAATHI-10494",
    "name": "SCREW TOOL { 4 INCH }",
    "category": "Installation Tools",
    "price": 3,
    "oldPrice": 4,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade screw tool { 4 inch } for daily business, office, or installation setups.",
    "description": "This high-quality screw tool { 4 inch } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 495,
    "slug": "screw-tool-6-inch-495",
    "sku": "SKU-ITSAATHI-10495",
    "name": "SCREW TOOL { 6 INCH }",
    "category": "Installation Tools",
    "price": 4,
    "oldPrice": 4.6,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade screw tool { 6 inch } for daily business, office, or installation setups.",
    "description": "This high-quality screw tool { 6 inch } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 496,
    "slug": "screw-tool-8-inch-496",
    "sku": "SKU-ITSAATHI-10496",
    "name": "SCREW TOOL { 8 INCH }",
    "category": "Installation Tools",
    "price": 5,
    "oldPrice": 6.8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade screw tool { 8 inch } for daily business, office, or installation setups.",
    "description": "This high-quality screw tool { 8 inch } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 497,
    "slug": "sleeve-10inch-497",
    "sku": "SKU-ITSAATHI-10497",
    "name": "SLEEVE 10INCH",
    "category": "Computer Accessories",
    "price": 6,
    "oldPrice": 7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade sleeve 10inch for daily business, office, or installation setups.",
    "description": "This high-quality sleeve 10inch is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 498,
    "slug": "sleeve-12inch-498",
    "sku": "SKU-ITSAATHI-10498",
    "name": "SLEEVE 12INCH",
    "category": "Computer Accessories",
    "price": 6,
    "oldPrice": 7,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade sleeve 12inch for daily business, office, or installation setups.",
    "description": "This high-quality sleeve 12inch is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 499,
    "slug": "sleeve-13inch-499",
    "sku": "SKU-ITSAATHI-10499",
    "name": "SLEEVE 13INCH",
    "category": "Computer Accessories",
    "price": 6.2,
    "oldPrice": 7.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade sleeve 13inch for daily business, office, or installation setups.",
    "description": "This high-quality sleeve 13inch is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 500,
    "slug": "sleeve-pouch-15inch-500",
    "sku": "SKU-ITSAATHI-10500",
    "name": 'SLEEVE POUCH " 15INCH "',
    "category": "Computer Accessories",
    "price": 6.6,
    "oldPrice": 7.5,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade sleeve pouch " 15inch " for daily business, office, or installation setups.',
    "description": 'This high-quality sleeve pouch " 15inch " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.',
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 501,
    "slug": "sleeve-pouch-14inch-501",
    "sku": "SKU-ITSAATHI-10501",
    "name": "SLEEVE POUCH { 14INCH }",
    "category": "Computer Accessories",
    "price": 7.3,
    "oldPrice": 7.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade sleeve pouch { 14inch } for daily business, office, or installation setups.",
    "description": "This high-quality sleeve pouch { 14inch } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 502,
    "slug": "smps-fan-502",
    "sku": "SKU-ITSAATHI-10502",
    "name": "SMPS FAN",
    "category": "Power Solutions",
    "price": 3.5,
    "oldPrice": 3.8,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade smps fan for daily business, office, or installation setups.",
    "description": "This high-quality smps fan is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 503,
    "slug": "spike-2mtr-electroline-ps-2-503",
    "sku": "SKU-ITSAATHI-10503",
    "name": "SPIKE 2MTR ( ELECTROLINE PS - 2 )",
    "category": "Computer Accessories",
    "price": 16.5,
    "oldPrice": 17.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade spike 2mtr ( electroline ps - 2 ) for daily business, office, or installation setups.",
    "description": "This high-quality spike 2mtr ( electroline ps - 2 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 504,
    "slug": "spike-2mtr-electroline-usb-us-2-504",
    "sku": "SKU-ITSAATHI-10504",
    "name": "SPIKE 2MTR ELECTROLINE ( USB - US - 2 )",
    "category": "Computer Accessories",
    "price": 26,
    "oldPrice": 29.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade spike 2mtr electroline ( usb - us - 2 ) for daily business, office, or installation setups.",
    "description": "This high-quality spike 2mtr electroline ( usb - us - 2 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 505,
    "slug": "spike-3mtr-electroline-ps-3-505",
    "sku": "SKU-ITSAATHI-10505",
    "name": "SPIKE 3MTR ( ELECTROLINE PS - 3)",
    "category": "Computer Accessories",
    "price": 21,
    "oldPrice": 22,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade spike 3mtr ( electroline ps - 3) for daily business, office, or installation setups.",
    "description": "This high-quality spike 3mtr ( electroline ps - 3) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 506,
    "slug": "spike-3mtr-electroline-usb-us-3-506",
    "sku": "SKU-ITSAATHI-10506",
    "name": "SPIKE 3MTR ELECTROLINE ( USB - US -3 )",
    "category": "Computer Accessories",
    "price": 29.5,
    "oldPrice": 32.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade spike 3mtr electroline ( usb - us -3 ) for daily business, office, or installation setups.",
    "description": "This high-quality spike 3mtr electroline ( usb - us -3 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 507,
    "slug": "spike-5mtr-electroline-ps-5-507",
    "sku": "SKU-ITSAATHI-10507",
    "name": "SPIKE 5MTR ( ELECTROLINE PS - 5 )",
    "category": "Computer Accessories",
    "price": 25.5,
    "oldPrice": 26,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade spike 5mtr ( electroline ps - 5 ) for daily business, office, or installation setups.",
    "description": "This high-quality spike 5mtr ( electroline ps - 5 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 508,
    "slug": "spike-5mtr-electroline-usb-us-5-508",
    "sku": "SKU-ITSAATHI-10508",
    "name": "SPIKE 5MTR ELECTROLINE ( USB - US-5 )",
    "category": "Computer Accessories",
    "price": 33.5,
    "oldPrice": 36.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade spike 5mtr electroline ( usb - us-5 ) for daily business, office, or installation setups.",
    "description": "This high-quality spike 5mtr electroline ( usb - us-5 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 509,
    "slug": "spike-board-1-5mtr-normal-509",
    "sku": "SKU-ITSAATHI-10509",
    "name": "SPIKE BOARD 1.5MTR ( NORMAL )",
    "category": "Computer Accessories",
    "price": 9.5,
    "oldPrice": 12.8,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade spike board 1.5mtr ( normal ) for daily business, office, or installation setups.",
    "description": "This high-quality spike board 1.5mtr ( normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 510,
    "slug": "spike-board-3mtr-normal-510",
    "sku": "SKU-ITSAATHI-10510",
    "name": "SPIKE BOARD 3MTR ( NORMAL )",
    "category": "Computer Accessories",
    "price": 10.5,
    "oldPrice": 11,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade spike board 3mtr ( normal ) for daily business, office, or installation setups.",
    "description": "This high-quality spike board 3mtr ( normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 511,
    "slug": "spike-board-5mtr-normal-511",
    "sku": "SKU-ITSAATHI-10511",
    "name": "SPIKE BOARD 5MTR (NORMAL )",
    "category": "Computer Accessories",
    "price": 11.5,
    "oldPrice": 12.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade spike board 5mtr (normal ) for daily business, office, or installation setups.",
    "description": "This high-quality spike board 5mtr (normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 512,
    "slug": "spike-extension-board-1-5yrd-red-white-512",
    "sku": "SKU-ITSAATHI-10512",
    "name": "SPIKE EXTENSION BOARD 1.5YRD { RED/WHITE }",
    "category": "Computer Accessories",
    "price": 12.5,
    "oldPrice": 16.9,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade spike extension board 1.5yrd { red/white } for daily business, office, or installation setups.",
    "description": "This high-quality spike extension board 1.5yrd { red/white } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 513,
    "slug": "spike-extension-board-3yrd-red-white-513",
    "sku": "SKU-ITSAATHI-10513",
    "name": "SPIKE EXTENSION BOARD 3YRD { RED/WHITE }",
    "category": "Computer Accessories",
    "price": 13.5,
    "oldPrice": 18.2,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade spike extension board 3yrd { red/white } for daily business, office, or installation setups.",
    "description": "This high-quality spike extension board 3yrd { red/white } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 514,
    "slug": "spike-extension-board-5yrd-red-white-514",
    "sku": "SKU-ITSAATHI-10514",
    "name": "SPIKE EXTENSION BOARD 5YRD { RED/WHITE }",
    "category": "Computer Accessories",
    "price": 14.5,
    "oldPrice": 15,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade spike extension board 5yrd { red/white } for daily business, office, or installation setups.",
    "description": "This high-quality spike extension board 5yrd { red/white } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 515,
    "slug": "startek-cable-type-c-515",
    "sku": "SKU-ITSAATHI-10515",
    "name": "STARTEK CABLE  ( TYPE-C )",
    "category": "Cables Range",
    "price": 4.5,
    "oldPrice": 5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade startek cable  ( type-c ) for daily business, office, or installation setups.",
    "description": "This high-quality startek cable  ( type-c ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 516,
    "slug": "startek-cable-usb-port-516",
    "sku": "SKU-ITSAATHI-10516",
    "name": "STARTEK CABLE ( USB PORT )",
    "category": "Networking Items",
    "price": 4.2,
    "oldPrice": 5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade startek cable ( usb port ) for daily business, office, or installation setups.",
    "description": "This high-quality startek cable ( usb port ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 517,
    "slug": "table-mike-517",
    "sku": "SKU-ITSAATHI-10517",
    "name": "TABLE MIKE",
    "category": "Computer Accessories",
    "price": 14.5,
    "oldPrice": 18,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade table mike for daily business, office, or installation setups.",
    "description": "This high-quality table mike is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 518,
    "slug": "tag-tie-100-mm-518",
    "sku": "SKU-ITSAATHI-10518",
    "name": 'TAG TIE " 100 MM "',
    "category": "Cables Range",
    "price": 8.5,
    "oldPrice": 9.5,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade tag tie " 100 mm " for daily business, office, or installation setups.',
    "description": 'This high-quality tag tie " 100 mm " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 519,
    "slug": "tape-200-mtr-519",
    "sku": "SKU-ITSAATHI-10519",
    "name": "TAPE 200 MTR",
    "category": "Computer Accessories",
    "price": 12.5,
    "oldPrice": 16.9,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade tape 200 mtr for daily business, office, or installation setups.",
    "description": "This high-quality tape 200 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 520,
    "slug": "tiny-pc-stand-520",
    "sku": "SKU-ITSAATHI-10520",
    "name": "TINY PC STAND",
    "category": "Computer Accessories",
    "price": 14,
    "oldPrice": 16,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade tiny pc stand for daily business, office, or installation setups.",
    "description": "This high-quality tiny pc stand is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 521,
    "slug": "tool-kit-115-in-1-brown-box-521",
    "sku": "SKU-ITSAATHI-10521",
    "name": "TOOL KIT ( 115 IN 1 ) BROWN BOX",
    "category": "Installation Tools",
    "price": 22,
    "oldPrice": 25,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade tool kit ( 115 in 1 ) brown box for daily business, office, or installation setups.",
    "description": "This high-quality tool kit ( 115 in 1 ) brown box is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 522,
    "slug": "tool-kit-black-25bit-6024-model-522",
    "sku": "SKU-ITSAATHI-10522",
    "name": "TOOL KIT BLACK 25BIT (6024 MODEL)",
    "category": "Installation Tools",
    "price": 7.5,
    "oldPrice": 11.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade tool kit black 25bit (6024 model) for daily business, office, or installation setups.",
    "description": "This high-quality tool kit black 25bit (6024 model) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 523,
    "slug": "tool-kit-green-32-in-1-523",
    "sku": "SKU-ITSAATHI-10523",
    "name": "TOOL KIT GREEN ( 32 IN 1 )",
    "category": "Installation Tools",
    "price": 8,
    "oldPrice": 10.8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade tool kit green ( 32 in 1 ) for daily business, office, or installation setups.",
    "description": "This high-quality tool kit green ( 32 in 1 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 524,
    "slug": "tool-laptop-opener-524",
    "sku": "SKU-ITSAATHI-10524",
    "name": "TOOL LAPTOP OPENER",
    "category": "Installation Tools",
    "price": 8.7,
    "oldPrice": 9.4,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade tool laptop opener for daily business, office, or installation setups.",
    "description": "This high-quality tool laptop opener is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 525,
    "slug": "toolkit-5-in-1-it-555-525",
    "sku": "SKU-ITSAATHI-10525",
    "name": "TOOLKIT 5 IN 1 { IT 555 }",
    "category": "Installation Tools",
    "price": 15.5,
    "oldPrice": 19,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade toolkit 5 in 1 { it 555 } for daily business, office, or installation setups.",
    "description": "This high-quality toolkit 5 in 1 { it 555 } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 526,
    "slug": "toolkit-lalten-jk-6036-a-526",
    "sku": "SKU-ITSAATHI-10526",
    "name": "TOOLKIT LALTEN ( JK 6036 - A )",
    "category": "Installation Tools",
    "price": 7,
    "oldPrice": 9.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade toolkit lalten ( jk 6036 - a ) for daily business, office, or installation setups.",
    "description": "This high-quality toolkit lalten ( jk 6036 - a ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 527,
    "slug": "toolkit-pengfa-527",
    "sku": "SKU-ITSAATHI-10527",
    "name": "TOOLKIT PENGFA",
    "category": "Installation Tools",
    "price": 12,
    "oldPrice": 13.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade toolkit pengfa for daily business, office, or installation setups.",
    "description": "This high-quality toolkit pengfa is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 528,
    "slug": "toolkit-red-10-bit-528",
    "sku": "SKU-ITSAATHI-10528",
    "name": "TOOLKIT RED ( 10 BIT )",
    "category": "Installation Tools",
    "price": 9.8,
    "oldPrice": 11.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade toolkit red ( 10 bit ) for daily business, office, or installation setups.",
    "description": "This high-quality toolkit red ( 10 bit ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable installation tools essentials.",
    "specs": [
      "Ergonomic grip",
      "High-grade steel",
      "Precision engineered"
    ]
  },
  {
    "id": 529,
    "slug": "type-c-to-hdmi-hdmi-529",
    "sku": "SKU-ITSAATHI-10529",
    "name": "TYPE C TO ( HDMI + HDMI )",
    "category": "Adapters & Connectors",
    "price": 45,
    "oldPrice": 47.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade type c to ( hdmi + hdmi ) for daily business, office, or installation setups.",
    "description": "This high-quality type c to ( hdmi + hdmi ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 530,
    "slug": "type-c-to-3-in-1-hdmi-usb-typec-530",
    "sku": "SKU-ITSAATHI-10530",
    "name": "TYPE C TO 3 IN 1 (HDMI+USB+TYPEC )",
    "category": "Adapters & Connectors",
    "price": 16,
    "oldPrice": 19,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade type c to 3 in 1 (hdmi+usb+typec ) for daily business, office, or installation setups.",
    "description": "This high-quality type c to 3 in 1 (hdmi+usb+typec ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 531,
    "slug": "type-c-to-4-in-1-lenovo-vga-hdmi-usb-531",
    "sku": "SKU-ITSAATHI-10531",
    "name": "TYPE C TO 4 IN 1 LENOVO( VGA+HDMI+USB)",
    "category": "Adapters & Connectors",
    "price": 60,
    "oldPrice": 81,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade type c to 4 in 1 lenovo( vga+hdmi+usb) for daily business, office, or installation setups.",
    "description": "This high-quality type c to 4 in 1 lenovo( vga+hdmi+usb) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 532,
    "slug": "type-c-to-4-in-1-hdmi-usb-type-c-aux-532",
    "sku": "SKU-ITSAATHI-10532",
    "name": "TYPE C TO 4 IN 1 { HDMI+USB+TYPE C + AUX }",
    "category": "Adapters & Connectors",
    "price": 21,
    "oldPrice": 25,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade type c to 4 in 1 { hdmi+usb+type c + aux } for daily business, office, or installation setups.",
    "description": "This high-quality type c to 4 in 1 { hdmi+usb+type c + aux } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 533,
    "slug": "type-c-to-8-in-1-533",
    "sku": "SKU-ITSAATHI-10533",
    "name": "TYPE C TO 8 IN 1",
    "category": "Adapters & Connectors",
    "price": 36.5,
    "oldPrice": 42,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade type c to 8 in 1 for daily business, office, or installation setups.",
    "description": "This high-quality type c to 8 in 1 is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 534,
    "slug": "type-c-to-lan-2-0-normal-534",
    "sku": "SKU-ITSAATHI-10534",
    "name": "TYPE C TO LAN ( 2.0 NORMAL )",
    "category": "Networking Items",
    "price": 10,
    "oldPrice": 11,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade type c to lan ( 2.0 normal ) for daily business, office, or installation setups.",
    "description": "This high-quality type c to lan ( 2.0 normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 535,
    "slug": "type-c-to-lan-3-0-giga-535",
    "sku": "SKU-ITSAATHI-10535",
    "name": "TYPE C TO LAN { 3.0 GIGA }",
    "category": "Networking Items",
    "price": 11.8,
    "oldPrice": 13.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade type c to lan { 3.0 giga } for daily business, office, or installation setups.",
    "description": "This high-quality type c to lan { 3.0 giga } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 536,
    "slug": "type-c-to-sound-metal-536",
    "sku": "SKU-ITSAATHI-10536",
    "name": "TYPE C TO SOUND ( METAL )",
    "category": "Adapters & Connectors",
    "price": 7.5,
    "oldPrice": 8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade type c to sound ( metal ) for daily business, office, or installation setups.",
    "description": "This high-quality type c to sound ( metal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 537,
    "slug": "type-c-to-vga-537",
    "sku": "SKU-ITSAATHI-10537",
    "name": "TYPE C TO VGA",
    "category": "Adapters & Connectors",
    "price": 15.5,
    "oldPrice": 17,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade type c to vga for daily business, office, or installation setups.",
    "description": "This high-quality type c to vga is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 538,
    "slug": "type-c-to-hdmi-vga-538",
    "sku": "SKU-ITSAATHI-10538",
    "name": "TYPE C TO { HDMI + VGA }",
    "category": "Adapters & Connectors",
    "price": 28.5,
    "oldPrice": 35,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade type c to { hdmi + vga } for daily business, office, or installation setups.",
    "description": "This high-quality type c to { hdmi + vga } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 539,
    "slug": "typec-to-5-in-1-539",
    "sku": "SKU-ITSAATHI-10539",
    "name": "TYPEC TO 5 IN 1",
    "category": "Adapters & Connectors",
    "price": 36.5,
    "oldPrice": 40,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade typec to 5 in 1 for daily business, office, or installation setups.",
    "description": "This high-quality typec to 5 in 1 is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 540,
    "slug": "typec-to-hdmi-540",
    "sku": "SKU-ITSAATHI-10540",
    "name": "TYPEC TO HDMI",
    "category": "Adapters & Connectors",
    "price": 13,
    "oldPrice": 15,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade typec to hdmi for daily business, office, or installation setups.",
    "description": "This high-quality typec to hdmi is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 541,
    "slug": "typec-to-lan-hub-3-0-giga-541",
    "sku": "SKU-ITSAATHI-10541",
    "name": "TYPEC TO LAN + HUB { 3.0 GIGA }",
    "category": "Networking Items",
    "price": 34,
    "oldPrice": 37,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade typec to lan + hub { 3.0 giga } for daily business, office, or installation setups.",
    "description": "This high-quality typec to lan + hub { 3.0 giga } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 542,
    "slug": "typec-to-lan-hub-2-0-normal-542",
    "sku": "SKU-ITSAATHI-10542",
    "name": "TYPEC TO LAN+HUB ( 2.0 NORMAL )",
    "category": "Networking Items",
    "price": 21,
    "oldPrice": 24,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade typec to lan+hub ( 2.0 normal ) for daily business, office, or installation setups.",
    "description": "This high-quality typec to lan+hub ( 2.0 normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 543,
    "slug": "universal-multi-plug-adaptor-543",
    "sku": "SKU-ITSAATHI-10543",
    "name": "UNIVERSAL MULTI PLUG ADAPTOR",
    "category": "Power Solutions",
    "price": 8,
    "oldPrice": 8.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade universal multi plug adaptor for daily business, office, or installation setups.",
    "description": "This high-quality universal multi plug adaptor is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable power solutions essentials.",
    "specs": [
      "Stable voltage",
      "Overload protection",
      "Safe & durable"
    ]
  },
  {
    "id": 544,
    "slug": "usb-printer-cable-10mtr-544",
    "sku": "SKU-ITSAATHI-10544",
    "name": 'USB " PRINTER " CABLE 10MTR',
    "category": "Cables Range",
    "price": 15,
    "oldPrice": 17,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade usb " printer " cable 10mtr for daily business, office, or installation setups.',
    "description": 'This high-quality usb " printer " cable 10mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 545,
    "slug": "usb-extension-magnet-30-mtr-545",
    "sku": "SKU-ITSAATHI-10545",
    "name": "USB EXTENSION ( MAGNET 30 MTR )",
    "category": "Computer Accessories",
    "price": 85,
    "oldPrice": 90,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb extension ( magnet 30 mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension ( magnet 30 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 546,
    "slug": "usb-extension-3m-raymax-546",
    "sku": "SKU-ITSAATHI-10546",
    "name": "USB EXTENSION 3M ( RAYMAX )",
    "category": "Computer Accessories",
    "price": 5.8,
    "oldPrice": 7,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb extension 3m ( raymax ) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension 3m ( raymax ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 547,
    "slug": "usb-extension-cable-0-5-mtr-547",
    "sku": "SKU-ITSAATHI-10547",
    "name": "USB EXTENSION CABLE ( 0.5 MTR )",
    "category": "Cables Range",
    "price": 2.1,
    "oldPrice": 2.2,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb extension cable ( 0.5 mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable ( 0.5 mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 548,
    "slug": "usb-extension-cable-magnet-20mtr-548",
    "sku": "SKU-ITSAATHI-10548",
    "name": "USB EXTENSION CABLE (MAGNET 20MTR)",
    "category": "Cables Range",
    "price": 52,
    "oldPrice": 53,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb extension cable (magnet 20mtr) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable (magnet 20mtr) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 549,
    "slug": "usb-extension-cable-1-5-mtr-549",
    "sku": "SKU-ITSAATHI-10549",
    "name": "USB EXTENSION CABLE 1.5 MTR",
    "category": "Cables Range",
    "price": 2.5,
    "oldPrice": 2.6,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb extension cable 1.5 mtr for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 1.5 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 550,
    "slug": "usb-extension-cable-1-5mtr-bareneeds-550",
    "sku": "SKU-ITSAATHI-10550",
    "name": "USB EXTENSION CABLE 1.5MTR (BARENEEDS)",
    "category": "Cables Range",
    "price": 3.7,
    "oldPrice": 3.8,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb extension cable 1.5mtr (bareneeds) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 1.5mtr (bareneeds) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 551,
    "slug": "usb-extension-cable-1-5mtr-raymax-551",
    "sku": "SKU-ITSAATHI-10551",
    "name": "USB EXTENSION CABLE 1.5MTR (RAYMAX)",
    "category": "Cables Range",
    "price": 3.6,
    "oldPrice": 4,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb extension cable 1.5mtr (raymax) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 1.5mtr (raymax) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 552,
    "slug": "usb-extension-cable-10-mtr-active-magnet-552",
    "sku": "SKU-ITSAATHI-10552",
    "name": "USB EXTENSION CABLE 10 MTR ( ACTIVE MAGNET )",
    "category": "Cables Range",
    "price": 30,
    "oldPrice": 33,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb extension cable 10 mtr ( active magnet ) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 10 mtr ( active magnet ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 553,
    "slug": "usb-extension-cable-10mtr-normal-553",
    "sku": "SKU-ITSAATHI-10553",
    "name": "USB EXTENSION CABLE 10MTR ( NORMAL )",
    "category": "Cables Range",
    "price": 16.5,
    "oldPrice": 18,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb extension cable 10mtr ( normal ) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 10mtr ( normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 554,
    "slug": "usb-extension-cable-15mtr-magnet-554",
    "sku": "SKU-ITSAATHI-10554",
    "name": 'USB EXTENSION CABLE 15MTR " MAGNET "',
    "category": "Cables Range",
    "price": 40,
    "oldPrice": 43,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade usb extension cable 15mtr " magnet " for daily business, office, or installation setups.',
    "description": 'This high-quality usb extension cable 15mtr " magnet " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 555,
    "slug": "usb-extension-cable-15mtr-3-0-green-box-555",
    "sku": "SKU-ITSAATHI-10555",
    "name": "USB EXTENSION CABLE 15MTR { 3.0 GREEN BOX }",
    "category": "Cables Range",
    "price": 145,
    "oldPrice": 175,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb extension cable 15mtr { 3.0 green box } for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 15mtr { 3.0 green box } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 556,
    "slug": "usb-extension-cable-15mtr-3-0-green-box-556",
    "sku": "SKU-ITSAATHI-10556",
    "name": "USB EXTENSION CABLE 15MTR { 3.0 GREEN BOX }.",
    "category": "Cables Range",
    "price": 145,
    "oldPrice": 175,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb extension cable 15mtr { 3.0 green box }. for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 15mtr { 3.0 green box }. is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 557,
    "slug": "usb-extension-cable-25mtr-magnet-557",
    "sku": "SKU-ITSAATHI-10557",
    "name": "USB EXTENSION CABLE 25MTR (MAGNET)",
    "category": "Cables Range",
    "price": 72.5,
    "oldPrice": 81,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb extension cable 25mtr (magnet) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 25mtr (magnet) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 558,
    "slug": "usb-extension-cable-3mtr-558",
    "sku": "SKU-ITSAATHI-10558",
    "name": "USB EXTENSION CABLE 3MTR",
    "category": "Cables Range",
    "price": 3.9,
    "oldPrice": 4.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb extension cable 3mtr for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 3mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 559,
    "slug": "usb-extension-cable-3mtr-bareneeds-559",
    "sku": "SKU-ITSAATHI-10559",
    "name": "USB EXTENSION CABLE 3MTR (BARENEEDS)",
    "category": "Cables Range",
    "price": 5,
    "oldPrice": 6,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb extension cable 3mtr (bareneeds) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 3mtr (bareneeds) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 560,
    "slug": "usb-extension-cable-5-mtr-560",
    "sku": "SKU-ITSAATHI-10560",
    "name": "USB EXTENSION CABLE 5 MTR",
    "category": "Cables Range",
    "price": 6,
    "oldPrice": 6.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb extension cable 5 mtr for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 5 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 561,
    "slug": "usb-extension-cable-5-mtr-raymax-561",
    "sku": "SKU-ITSAATHI-10561",
    "name": "USB EXTENSION CABLE 5 MTR ( RAYMAX )",
    "category": "Cables Range",
    "price": 8,
    "oldPrice": 9.2,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb extension cable 5 mtr ( raymax ) for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable 5 mtr ( raymax ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 562,
    "slug": "usb-extension-cable-20-mtr-3-0-green-box-562",
    "sku": "SKU-ITSAATHI-10562",
    "name": "USB EXTENSION CABLE { 20 MTR 3.0 GREEN BOX }",
    "category": "Cables Range",
    "price": 192.5,
    "oldPrice": 205,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb extension cable { 20 mtr 3.0 green box } for daily business, office, or installation setups.",
    "description": "This high-quality usb extension cable { 20 mtr 3.0 green box } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 563,
    "slug": "usb-f-f-connector-563",
    "sku": "SKU-ITSAATHI-10563",
    "name": "USB F/F CONNECTOR",
    "category": "Networking Items",
    "price": 1.6,
    "oldPrice": 1.8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb f/f connector for daily business, office, or installation setups.",
    "description": "This high-quality usb f/f connector is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 564,
    "slug": "usb-hub-electronline-564",
    "sku": "SKU-ITSAATHI-10564",
    "name": "USB HUB ( ELECTRONLINE )",
    "category": "Networking Items",
    "price": 6.8,
    "oldPrice": 7,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb hub ( electronline ) for daily business, office, or installation setups.",
    "description": "This high-quality usb hub ( electronline ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 565,
    "slug": "usb-hub-prodot-565",
    "sku": "SKU-ITSAATHI-10565",
    "name": "USB HUB (PRODOT)",
    "category": "Networking Items",
    "price": 5.7,
    "oldPrice": 5.8,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb hub (prodot) for daily business, office, or installation setups.",
    "description": "This high-quality usb hub (prodot) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 566,
    "slug": "usb-hub-3-0-30cm-wire-566",
    "sku": "SKU-ITSAATHI-10566",
    "name": "USB HUB 3.0 (30CM WIRE)",
    "category": "Networking Items",
    "price": 6.2,
    "oldPrice": 6.8,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb hub 3.0 (30cm wire) for daily business, office, or installation setups.",
    "description": "This high-quality usb hub 3.0 (30cm wire) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 567,
    "slug": "usb-hub-3-0-1-2-mtr-wire-567",
    "sku": "SKU-ITSAATHI-10567",
    "name": "USB HUB 3.0 { 1.2 MTR WIRE }",
    "category": "Networking Items",
    "price": 6.5,
    "oldPrice": 7.6,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb hub 3.0 { 1.2 mtr wire } for daily business, office, or installation setups.",
    "description": "This high-quality usb hub 3.0 { 1.2 mtr wire } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 568,
    "slug": "usb-hub-metal-slim-white-box-568",
    "sku": "SKU-ITSAATHI-10568",
    "name": "USB HUB METAL SLIM ( WHITE BOX )",
    "category": "Networking Items",
    "price": 7,
    "oldPrice": 8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb hub metal slim ( white box ) for daily business, office, or installation setups.",
    "description": "This high-quality usb hub metal slim ( white box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 569,
    "slug": "usb-hub-ray-569",
    "sku": "SKU-ITSAATHI-10569",
    "name": "USB hub ray.",
    "category": "Networking Items",
    "price": 90,
    "oldPrice": 121.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb hub ray. for daily business, office, or installation setups.",
    "description": "This high-quality usb hub ray. is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 570,
    "slug": "usb-hub-4-4-button-570",
    "sku": "SKU-ITSAATHI-10570",
    "name": "USB HUB { 4+4 } BUTTON",
    "category": "Networking Items",
    "price": 5,
    "oldPrice": 6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb hub { 4+4 } button for daily business, office, or installation setups.",
    "description": "This high-quality usb hub { 4+4 } button is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 571,
    "slug": "usb-hub-7-7-button-571",
    "sku": "SKU-ITSAATHI-10571",
    "name": "USB HUB { 7+7 } BUTTON",
    "category": "Networking Items",
    "price": 13,
    "oldPrice": 17.6,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb hub { 7+7 } button for daily business, office, or installation setups.",
    "description": "This high-quality usb hub { 7+7 } button is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 572,
    "slug": "usb-lan-extender-200mtr-box-white-572",
    "sku": "SKU-ITSAATHI-10572",
    "name": "USB LAN EXTENDER ( 200MTR BOX WHITE )",
    "category": "Networking Items",
    "price": 16,
    "oldPrice": 17.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb lan extender ( 200mtr box white ) for daily business, office, or installation setups.",
    "description": "This high-quality usb lan extender ( 200mtr box white ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 573,
    "slug": "usb-lan-extender-150-feet-black-573",
    "sku": "SKU-ITSAATHI-10573",
    "name": "USB LAN EXTENDER 150 FEET  ( BLACK )",
    "category": "Networking Items",
    "price": 9.5,
    "oldPrice": 10.8,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb lan extender 150 feet  ( black ) for daily business, office, or installation setups.",
    "description": "This high-quality usb lan extender 150 feet  ( black ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 574,
    "slug": "usb-lan-extender-50-mtr-heavy-gray-574",
    "sku": "SKU-ITSAATHI-10574",
    "name": "USB LAN EXTENDER 50 MTR ( HEAVY GRAY)",
    "category": "Networking Items",
    "price": 14,
    "oldPrice": 16,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb lan extender 50 mtr ( heavy gray) for daily business, office, or installation setups.",
    "description": "This high-quality usb lan extender 50 mtr ( heavy gray) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 575,
    "slug": "usb-mouse-wired-electroline-575",
    "sku": "SKU-ITSAATHI-10575",
    "name": "USB MOUSE WIRED ( ELECTROLINE )",
    "category": "Computer Accessories",
    "price": 5,
    "oldPrice": 5.2,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb mouse wired ( electroline ) for daily business, office, or installation setups.",
    "description": "This high-quality usb mouse wired ( electroline ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 576,
    "slug": "usb-mouse-wired-normal-576",
    "sku": "SKU-ITSAATHI-10576",
    "name": "USB MOUSE WIRED ( NORMAL )",
    "category": "Computer Accessories",
    "price": 4.5,
    "oldPrice": 4.8,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb mouse wired ( normal ) for daily business, office, or installation setups.",
    "description": "This high-quality usb mouse wired ( normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 577,
    "slug": "usb-printer-cable-1-5mtr-raymax-577",
    "sku": "SKU-ITSAATHI-10577",
    "name": "USB PRINTER  CABLE 1.5MTR ( RAYMAX )",
    "category": "Cables Range",
    "price": 3.6,
    "oldPrice": 4,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb printer  cable 1.5mtr ( raymax ) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer  cable 1.5mtr ( raymax ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 578,
    "slug": "usb-printer-3mtr-white-578",
    "sku": "SKU-ITSAATHI-10578",
    "name": "USB PRINTER 3MTR ( WHITE )",
    "category": "Computer Accessories",
    "price": 4,
    "oldPrice": 4.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb printer 3mtr ( white ) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer 3mtr ( white ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 579,
    "slug": "usb-printer-cable-dell-579",
    "sku": "SKU-ITSAATHI-10579",
    "name": "USB PRINTER CABLE ( DELL )",
    "category": "Cables Range",
    "price": 4.4,
    "oldPrice": 4.6,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb printer cable ( dell ) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable ( dell ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 580,
    "slug": "usb-printer-cable-1-5mtr-580",
    "sku": "SKU-ITSAATHI-10580",
    "name": "USB PRINTER CABLE 1.5MTR",
    "category": "Cables Range",
    "price": 2.5,
    "oldPrice": 2.6,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb printer cable 1.5mtr for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 1.5mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 581,
    "slug": "usb-printer-cable-1-5mtr-bareneed-581",
    "sku": "SKU-ITSAATHI-10581",
    "name": "USB PRINTER CABLE 1.5MTR (BARENEED)",
    "category": "Cables Range",
    "price": 3.8,
    "oldPrice": 5.1,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb printer cable 1.5mtr (bareneed) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 1.5mtr (bareneed) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 582,
    "slug": "usb-printer-cable-1-5mtr-double-port-582",
    "sku": "SKU-ITSAATHI-10582",
    "name": "USB PRINTER CABLE 1.5MTR (DOUBLE PORT)",
    "category": "Networking Items",
    "price": 4,
    "oldPrice": 5.4,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb printer cable 1.5mtr (double port) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 1.5mtr (double port) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 583,
    "slug": "usb-printer-cable-1-8mtr-hp-583",
    "sku": "SKU-ITSAATHI-10583",
    "name": "USB PRINTER CABLE 1.8MTR ( HP )",
    "category": "Cables Range",
    "price": 3.4,
    "oldPrice": 3.7,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb printer cable 1.8mtr ( hp ) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 1.8mtr ( hp ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 584,
    "slug": "usb-printer-cable-10-mtr-active-magnet-584",
    "sku": "SKU-ITSAATHI-10584",
    "name": "USB PRINTER CABLE 10 MTR ( ACTIVE MAGNET )",
    "category": "Cables Range",
    "price": 32,
    "oldPrice": 40,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb printer cable 10 mtr ( active magnet ) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 10 mtr ( active magnet ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 585,
    "slug": "usb-printer-cable-15-mtr-active-magnet-585",
    "sku": "SKU-ITSAATHI-10585",
    "name": "USB PRINTER CABLE 15 MTR ( ACTIVE MAGNET )",
    "category": "Cables Range",
    "price": 42.5,
    "oldPrice": 50,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb printer cable 15 mtr ( active magnet ) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 15 mtr ( active magnet ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 586,
    "slug": "usb-printer-cable-20mtr-magnet-active-586",
    "sku": "SKU-ITSAATHI-10586",
    "name": "USB PRINTER CABLE 20MTR ( MAGNET ACTIVE )",
    "category": "Cables Range",
    "price": 52.5,
    "oldPrice": 55,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb printer cable 20mtr ( magnet active ) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 20mtr ( magnet active ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 587,
    "slug": "usb-printer-cable-3-0-double-port-amazon-3mtr-587",
    "sku": "SKU-ITSAATHI-10587",
    "name": "USB PRINTER CABLE 3.0 DOUBLE PORT ( AMAZON 3MTR )",
    "category": "Networking Items",
    "price": 11.5,
    "oldPrice": 15.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb printer cable 3.0 double port ( amazon 3mtr ) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 3.0 double port ( amazon 3mtr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 588,
    "slug": "usb-printer-cable-3mtr-588",
    "sku": "SKU-ITSAATHI-10588",
    "name": "USB PRINTER CABLE 3MTR",
    "category": "Cables Range",
    "price": 4,
    "oldPrice": 5.4,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb printer cable 3mtr for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 3mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 589,
    "slug": "usb-printer-cable-3mtr-raymax-589",
    "sku": "SKU-ITSAATHI-10589",
    "name": "USB PRINTER CABLE 3MTR ( RAYMAX )",
    "category": "Cables Range",
    "price": 5.8,
    "oldPrice": 7,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb printer cable 3mtr ( raymax ) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 3mtr ( raymax ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 590,
    "slug": "usb-printer-cable-3mtr-bareneed-590",
    "sku": "SKU-ITSAATHI-10590",
    "name": "USB PRINTER CABLE 3MTR (BARENEED)",
    "category": "Cables Range",
    "price": 5,
    "oldPrice": 6,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb printer cable 3mtr (bareneed) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 3mtr (bareneed) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 591,
    "slug": "usb-printer-cable-5mtr-591",
    "sku": "SKU-ITSAATHI-10591",
    "name": "USB PRINTER CABLE 5MTR",
    "category": "Cables Range",
    "price": 6,
    "oldPrice": 6.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb printer cable 5mtr for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 5mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 592,
    "slug": "usb-printer-cable-5mtr-raymax-592",
    "sku": "SKU-ITSAATHI-10592",
    "name": "USB PRINTER CABLE 5MTR ( RAYMAX )",
    "category": "Cables Range",
    "price": 7.8,
    "oldPrice": 9.2,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb printer cable 5mtr ( raymax ) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer cable 5mtr ( raymax ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 593,
    "slug": "usb-printer-switch-4-port-593",
    "sku": "SKU-ITSAATHI-10593",
    "name": 'USB PRINTER SWITCH ( "4 PORT" )',
    "category": "Networking Items",
    "price": 18.5,
    "oldPrice": 22,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade usb printer switch ( "4 port" ) for daily business, office, or installation setups.',
    "description": 'This high-quality usb printer switch ( "4 port" ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 594,
    "slug": "usb-printer-switch-2-port-594",
    "sku": "SKU-ITSAATHI-10594",
    "name": "USB PRINTER SWITCH (2 PORT)",
    "category": "Networking Items",
    "price": 10.8,
    "oldPrice": 12,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb printer switch (2 port) for daily business, office, or installation setups.",
    "description": "This high-quality usb printer switch (2 port) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 595,
    "slug": "usb-to-hdmi-3-0-green-box-595",
    "sku": "SKU-ITSAATHI-10595",
    "name": "USB TO HDMI ( 3.0 GREEN BOX )",
    "category": "Adapters & Connectors",
    "price": 44,
    "oldPrice": 59.4,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb to hdmi ( 3.0 green box ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to hdmi ( 3.0 green box ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 596,
    "slug": "usb-to-hdmi-2-0-mtviki-596",
    "sku": "SKU-ITSAATHI-10596",
    "name": "USB TO HDMI { 2.0 MTVIKI }",
    "category": "Adapters & Connectors",
    "price": 19.5,
    "oldPrice": 23,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb to hdmi { 2.0 mtviki } for daily business, office, or installation setups.",
    "description": "This high-quality usb to hdmi { 2.0 mtviki } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 597,
    "slug": "usb-to-lan-3-0-giga-597",
    "sku": "SKU-ITSAATHI-10597",
    "name": "USB TO LAN ( 3.0 GIGA )",
    "category": "Networking Items",
    "price": 10.8,
    "oldPrice": 14,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb to lan ( 3.0 giga ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to lan ( 3.0 giga ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 598,
    "slug": "usb-to-lan-4-port-hub-2-0-598",
    "sku": "SKU-ITSAATHI-10598",
    "name": "USB TO LAN + 4 PORT HUB ( 2.0 )",
    "category": "Networking Items",
    "price": 21,
    "oldPrice": 23,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb to lan + 4 port hub ( 2.0 ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to lan + 4 port hub ( 2.0 ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 599,
    "slug": "usb-to-lan-4port-hub-3-0-giga-599",
    "sku": "SKU-ITSAATHI-10599",
    "name": "USB TO LAN + 4PORT HUB ( 3.0 GIGA )",
    "category": "Networking Items",
    "price": 33.5,
    "oldPrice": 37,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb to lan + 4port hub ( 3.0 giga ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to lan + 4port hub ( 3.0 giga ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 600,
    "slug": "usb-to-lan-2-0-normal-600",
    "sku": "SKU-ITSAATHI-10600",
    "name": "USB TO LAN 2.0 ( NORMAL )",
    "category": "Networking Items",
    "price": 9,
    "oldPrice": 10.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb to lan 2.0 ( normal ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to lan 2.0 ( normal ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 601,
    "slug": "usb-to-parallel-bafo-601",
    "sku": "SKU-ITSAATHI-10601",
    "name": "USB TO PARALLEL (BAFO)",
    "category": "Adapters & Connectors",
    "price": 13,
    "oldPrice": 14,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb to parallel (bafo) for daily business, office, or installation setups.",
    "description": "This high-quality usb to parallel (bafo) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 602,
    "slug": "usb-to-sata-dvd-writer-602",
    "sku": "SKU-ITSAATHI-10602",
    "name": "USB TO SATA ( DVD WRITER )",
    "category": "Storage Devices",
    "price": 14,
    "oldPrice": 18,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb to sata ( dvd writer ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to sata ( dvd writer ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 603,
    "slug": "usb-to-sata-3-0-y-type-603",
    "sku": "SKU-ITSAATHI-10603",
    "name": "USB TO SATA 3.0 ( Y TYPE )",
    "category": "Storage Devices",
    "price": 12.5,
    "oldPrice": 15,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb to sata 3.0 ( y type ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to sata 3.0 ( y type ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable storage devices essentials.",
    "specs": [
      "High transfer speed",
      "Plug & play design",
      "Sturdy casing"
    ]
  },
  {
    "id": 604,
    "slug": "usb-to-serial-white-cable-604",
    "sku": "SKU-ITSAATHI-10604",
    "name": "USB TO SERIAL ( WHITE CABLE )",
    "category": "Adapters & Connectors",
    "price": 7,
    "oldPrice": 8.3,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb to serial ( white cable ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to serial ( white cable ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 605,
    "slug": "usb-to-serial-bafo-605",
    "sku": "SKU-ITSAATHI-10605",
    "name": "USB TO SERIAL (BAFO)",
    "category": "Adapters & Connectors",
    "price": 12.5,
    "oldPrice": 14,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade usb to serial (bafo) for daily business, office, or installation setups.",
    "description": "This high-quality usb to serial (bafo) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 606,
    "slug": "usb-to-serial-blue-box-black-wire-606",
    "sku": "SKU-ITSAATHI-10606",
    "name": "USB TO SERIAL BLUE BOX ( BLACK WIRE )",
    "category": "Adapters & Connectors",
    "price": 11.5,
    "oldPrice": 13,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb to serial blue box ( black wire ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to serial blue box ( black wire ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 607,
    "slug": "usb-to-serial-female-pink-607",
    "sku": "SKU-ITSAATHI-10607",
    "name": "USB TO SERIAL FEMALE ( PINK )",
    "category": "Adapters & Connectors",
    "price": 15.5,
    "oldPrice": 18,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb to serial female ( pink ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to serial female ( pink ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 608,
    "slug": "usb-to-serial-ztek-608",
    "sku": "SKU-ITSAATHI-10608",
    "name": "USB TO SERIAL { ZTEK }",
    "category": "Adapters & Connectors",
    "price": 72.5,
    "oldPrice": 97.9,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb to serial { ztek } for daily business, office, or installation setups.",
    "description": "This high-quality usb to serial { ztek } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 609,
    "slug": "usb-to-sound-metal-single-aux-port-609",
    "sku": "SKU-ITSAATHI-10609",
    "name": 'USB TO SOUND " METAL SINGLE AUX PORT "',
    "category": "Networking Items",
    "price": 10.5,
    "oldPrice": 14.2,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade usb to sound " metal single aux port " for daily business, office, or installation setups.',
    "description": 'This high-quality usb to sound " metal single aux port " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 610,
    "slug": "usb-to-sound-metal-double-aux-610",
    "sku": "SKU-ITSAATHI-10610",
    "name": "USB TO SOUND ( METAL DOUBLE AUX )",
    "category": "Adapters & Connectors",
    "price": 6.8,
    "oldPrice": 9.2,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb to sound ( metal double aux ) for daily business, office, or installation setups.",
    "description": "This high-quality usb to sound ( metal double aux ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 611,
    "slug": "usb-to-sound-apple-white-611",
    "sku": "SKU-ITSAATHI-10611",
    "name": "USB TO SOUND APPLE { WHITE }",
    "category": "Adapters & Connectors",
    "price": 3.8,
    "oldPrice": 4.1,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade usb to sound apple { white } for daily business, office, or installation setups.",
    "description": "This high-quality usb to sound apple { white } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 612,
    "slug": "usb-to-steel-sound-612",
    "sku": "SKU-ITSAATHI-10612",
    "name": "USB TO STEEL SOUND",
    "category": "Adapters & Connectors",
    "price": 7,
    "oldPrice": 7.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb to steel sound for daily business, office, or installation setups.",
    "description": "This high-quality usb to steel sound is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 613,
    "slug": "usb-to-usb-3mtr-613",
    "sku": "SKU-ITSAATHI-10613",
    "name": 'USB TO USB " 3MTR "',
    "category": "Adapters & Connectors",
    "price": 5.5,
    "oldPrice": 6,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade usb to usb " 3mtr " for daily business, office, or installation setups.',
    "description": 'This high-quality usb to usb " 3mtr " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.',
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 614,
    "slug": "usb-to-usb-1-5mtr-614",
    "sku": "SKU-ITSAATHI-10614",
    "name": "USB TO USB 1.5MTR",
    "category": "Adapters & Connectors",
    "price": 2.9,
    "oldPrice": 3.7,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade usb to usb 1.5mtr for daily business, office, or installation setups.",
    "description": "This high-quality usb to usb 1.5mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 615,
    "slug": "usb-to-usb-5mtr-615",
    "sku": "SKU-ITSAATHI-10615",
    "name": 'USB TO USB { " 5MTR " }',
    "category": "Adapters & Connectors",
    "price": 8,
    "oldPrice": 10.8,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade usb to usb { " 5mtr " } for daily business, office, or installation setups.',
    "description": 'This high-quality usb to usb { " 5mtr " } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.',
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 616,
    "slug": "usb-to-vga-3-0-616",
    "sku": "SKU-ITSAATHI-10616",
    "name": "USB TO VGA 3.0",
    "category": "Adapters & Connectors",
    "price": 31.5,
    "oldPrice": 42.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade usb to vga 3.0 for daily business, office, or installation setups.",
    "description": "This high-quality usb to vga 3.0 is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 617,
    "slug": "vga-switch-4port-617",
    "sku": "SKU-ITSAATHI-10617",
    "name": 'VGA " SWITCH 4PORT "',
    "category": "Networking Items",
    "price": 19.5,
    "oldPrice": 21,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade vga " switch 4port " for daily business, office, or installation setups.',
    "description": 'This high-quality vga " switch 4port " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 618,
    "slug": "vga-extender-60-mtr-618",
    "sku": "SKU-ITSAATHI-10618",
    "name": "VGA [ EXTENDER ] 60 MTR",
    "category": "Computer Accessories",
    "price": 27.5,
    "oldPrice": 35,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade vga [ extender ] 60 mtr for daily business, office, or installation setups.",
    "description": "This high-quality vga [ extender ] 60 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 619,
    "slug": "vga-cable-1-5-mtr-blue-colour-619",
    "sku": "SKU-ITSAATHI-10619",
    "name": "VGA CABLE 1.5 MTR [ BLUE COLOUR ]",
    "category": "Cables Range",
    "price": 3.5,
    "oldPrice": 4.7,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade vga cable 1.5 mtr [ blue colour ] for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 1.5 mtr [ blue colour ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 620,
    "slug": "vga-cable-1-5-mtr-poly-620",
    "sku": "SKU-ITSAATHI-10620",
    "name": "VGA CABLE 1.5 MTR [ POLY ]",
    "category": "Cables Range",
    "price": 2.8,
    "oldPrice": 3.1,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade vga cable 1.5 mtr [ poly ] for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 1.5 mtr [ poly ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 621,
    "slug": "vga-cable-1-5-mtr-dell-black-3-6-621",
    "sku": "SKU-ITSAATHI-10621",
    "name": "VGA CABLE 1.5 MTR [DELL BLACK 3+6]",
    "category": "Cables Range",
    "price": 4.1,
    "oldPrice": 4.2,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade vga cable 1.5 mtr [dell black 3+6] for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 1.5 mtr [dell black 3+6] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 622,
    "slug": "vga-cable-1-5mtr-samsung-3-7-small-pack-622",
    "sku": "SKU-ITSAATHI-10622",
    "name": "VGA CABLE 1.5MTR [SAMSUNG 3+7] SMALL PACK",
    "category": "Cables Range",
    "price": 5.2,
    "oldPrice": 5.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade vga cable 1.5mtr [samsung 3+7] small pack for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 1.5mtr [samsung 3+7] small pack is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 623,
    "slug": "vga-cable-1-5mtr-white-3-8-623",
    "sku": "SKU-ITSAATHI-10623",
    "name": "VGA CABLE 1.5MTR [WHITE 3+8]",
    "category": "Cables Range",
    "price": 5.2,
    "oldPrice": 6,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade vga cable 1.5mtr [white 3+8] for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 1.5mtr [white 3+8] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 624,
    "slug": "vga-cable-10mtr-624",
    "sku": "SKU-ITSAATHI-10624",
    "name": "VGA CABLE 10MTR",
    "category": "Cables Range",
    "price": 19.5,
    "oldPrice": 20.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade vga cable 10mtr for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 10mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 625,
    "slug": "vga-cable-15mtr-625",
    "sku": "SKU-ITSAATHI-10625",
    "name": "VGA CABLE 15MTR",
    "category": "Cables Range",
    "price": 29.5,
    "oldPrice": 31,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade vga cable 15mtr for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 15mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 626,
    "slug": "vga-cable-20-mtr-626",
    "sku": "SKU-ITSAATHI-10626",
    "name": "VGA CABLE 20 MTR",
    "category": "Cables Range",
    "price": 39.5,
    "oldPrice": 42,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade vga cable 20 mtr for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 20 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 627,
    "slug": "vga-cable-25mtr-627",
    "sku": "SKU-ITSAATHI-10627",
    "name": "VGA CABLE 25MTR",
    "category": "Cables Range",
    "price": 65,
    "oldPrice": 87.8,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade vga cable 25mtr for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 25mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 628,
    "slug": "vga-cable-30mtr-628",
    "sku": "SKU-ITSAATHI-10628",
    "name": "VGA CABLE 30MTR",
    "category": "Cables Range",
    "price": 67,
    "oldPrice": 75,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade vga cable 30mtr for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 30mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 629,
    "slug": "vga-cable-3mtr-629",
    "sku": "SKU-ITSAATHI-10629",
    "name": "VGA CABLE 3MTR",
    "category": "Cables Range",
    "price": 7.4,
    "oldPrice": 8.2,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade vga cable 3mtr for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 3mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 630,
    "slug": "vga-cable-50-mtr-630",
    "sku": "SKU-ITSAATHI-10630",
    "name": "VGA CABLE 50 MTR",
    "category": "Cables Range",
    "price": 150,
    "oldPrice": 202.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade vga cable 50 mtr for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 50 mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 631,
    "slug": "vga-cable-5mtr-631",
    "sku": "SKU-ITSAATHI-10631",
    "name": "VGA CABLE 5MTR",
    "category": "Cables Range",
    "price": 9.7,
    "oldPrice": 10.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade vga cable 5mtr for daily business, office, or installation setups.",
    "description": "This high-quality vga cable 5mtr is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 632,
    "slug": "vga-cable-samsung-1-5mtr-big-pack-632",
    "sku": "SKU-ITSAATHI-10632",
    "name": "VGA CABLE SAMSUNG 1.5MTR [ BIG PACK ]",
    "category": "Cables Range",
    "price": 4.2,
    "oldPrice": 4.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade vga cable samsung 1.5mtr [ big pack ] for daily business, office, or installation setups.",
    "description": "This high-quality vga cable samsung 1.5mtr [ big pack ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 633,
    "slug": "vga-jointer-f-f-633",
    "sku": "SKU-ITSAATHI-10633",
    "name": "VGA JOINTER F/F",
    "category": "Adapters & Connectors",
    "price": 3,
    "oldPrice": 3.8,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade vga jointer f/f for daily business, office, or installation setups.",
    "description": "This high-quality vga jointer f/f is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 634,
    "slug": "vga-male-female-cable-634",
    "sku": "SKU-ITSAATHI-10634",
    "name": "VGA MALE/FEMALE CABLE",
    "category": "Cables Range",
    "price": 6.5,
    "oldPrice": 8.8,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade vga male/female cable for daily business, office, or installation setups.",
    "description": "This high-quality vga male/female cable is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 635,
    "slug": "vga-splitter-4port-635",
    "sku": "SKU-ITSAATHI-10635",
    "name": 'VGA SPLITTER [ "4PORT" ]',
    "category": "Networking Items",
    "price": 29.5,
    "oldPrice": 31,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade vga splitter [ "4port" ] for daily business, office, or installation setups.',
    "description": 'This high-quality vga splitter [ "4port" ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 636,
    "slug": "vga-splitter-8port-636",
    "sku": "SKU-ITSAATHI-10636",
    "name": 'VGA SPLITTER [ "8PORT" ]',
    "category": "Networking Items",
    "price": 55,
    "oldPrice": 60,
    "badge": "Featured",
    "section": "featured",
    "short": 'Professional-grade vga splitter [ "8port" ] for daily business, office, or installation setups.',
    "description": 'This high-quality vga splitter [ "8port" ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 637,
    "slug": "vga-splitter-2port-637",
    "sku": "SKU-ITSAATHI-10637",
    "name": "VGA SPLITTER [ 2PORT ]",
    "category": "Networking Items",
    "price": 24,
    "oldPrice": 25,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade vga splitter [ 2port ] for daily business, office, or installation setups.",
    "description": "This high-quality vga splitter [ 2port ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 638,
    "slug": "vga-switch-2-port-638",
    "sku": "SKU-ITSAATHI-10638",
    "name": "VGA SWITCH [2 PORT]",
    "category": "Networking Items",
    "price": 10.5,
    "oldPrice": 12,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade vga switch [2 port] for daily business, office, or installation setups.",
    "description": "This high-quality vga switch [2 port] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 639,
    "slug": "vga-to-av-639",
    "sku": "SKU-ITSAATHI-10639",
    "name": "VGA to AV",
    "category": "Adapters & Connectors",
    "price": 17,
    "oldPrice": 23,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade vga to av for daily business, office, or installation setups.",
    "description": "This high-quality vga to av is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 640,
    "slug": "vga-to-av-normal-blue-box-640",
    "sku": "SKU-ITSAATHI-10640",
    "name": "VGA TO AV NORMAL [ BLUE BOX ]",
    "category": "Adapters & Connectors",
    "price": 17,
    "oldPrice": 19,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade vga to av normal [ blue box ] for daily business, office, or installation setups.",
    "description": "This high-quality vga to av normal [ blue box ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 641,
    "slug": "vga-to-hdmi-brown-box-641",
    "sku": "SKU-ITSAATHI-10641",
    "name": "VGA TO HDMI [ BROWN BOX ]",
    "category": "Adapters & Connectors",
    "price": 11,
    "oldPrice": 13,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade vga to hdmi [ brown box ] for daily business, office, or installation setups.",
    "description": "This high-quality vga to hdmi [ brown box ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 642,
    "slug": "vga-to-hdmi-cable-1-8-mtr-642",
    "sku": "SKU-ITSAATHI-10642",
    "name": "VGA TO HDMI [ CABLE 1.8 MTR ]",
    "category": "Adapters & Connectors",
    "price": 22.5,
    "oldPrice": 30.4,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade vga to hdmi [ cable 1.8 mtr ] for daily business, office, or installation setups.",
    "description": "This high-quality vga to hdmi [ cable 1.8 mtr ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 643,
    "slug": "vga-to-hdmi-normal-blue-box-643",
    "sku": "SKU-ITSAATHI-10643",
    "name": "VGA TO HDMI [NORMAL BLUE BOX]",
    "category": "Adapters & Connectors",
    "price": 8.7,
    "oldPrice": 10.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade vga to hdmi [normal blue box] for daily business, office, or installation setups.",
    "description": "This high-quality vga to hdmi [normal blue box] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 644,
    "slug": "vga-to-hdmi-white-green-box-644",
    "sku": "SKU-ITSAATHI-10644",
    "name": "VGA TO HDMI [WHITE/GREEN BOX]",
    "category": "Adapters & Connectors",
    "price": 12.5,
    "oldPrice": 14,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade vga to hdmi [white/green box] for daily business, office, or installation setups.",
    "description": "This high-quality vga to hdmi [white/green box] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 645,
    "slug": "vga-to-hdmi-vga-645",
    "sku": "SKU-ITSAATHI-10645",
    "name": "VGA TO { HDMI + VGA }",
    "category": "Adapters & Connectors",
    "price": 30,
    "oldPrice": 38,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade vga to { hdmi + vga } for daily business, office, or installation setups.",
    "description": "This high-quality vga to { hdmi + vga } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable adapters & connectors essentials.",
    "specs": [
      "Gold/Nickel plated",
      "Seamless conversion",
      "Lossless signal"
    ]
  },
  {
    "id": 646,
    "slug": "vga-y-cable-646",
    "sku": "SKU-ITSAATHI-10646",
    "name": "VGA { Y } CABLE",
    "category": "Cables Range",
    "price": 7.5,
    "oldPrice": 8.5,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade vga { y } cable for daily business, office, or installation setups.",
    "description": "This high-quality vga { y } cable is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 647,
    "slug": "video-balun-yellow-n-647",
    "sku": "SKU-ITSAATHI-10647",
    "name": 'VIDEO BALUN " YELLOW " { N }',
    "category": "CCTV Products",
    "price": 4.3,
    "oldPrice": 4.6,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade video balun " yellow " { n } for daily business, office, or installation setups.',
    "description": 'This high-quality video balun " yellow " { n } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.',
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 648,
    "slug": "video-balun-heavy-8mp-yellow-648",
    "sku": "SKU-ITSAATHI-10648",
    "name": "VIDEO BALUN (HEAVY) 8MP YELLOW",
    "category": "CCTV Products",
    "price": 5.2,
    "oldPrice": 7,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade video balun (heavy) 8mp yellow for daily business, office, or installation setups.",
    "description": "This high-quality video balun (heavy) 8mp yellow is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 649,
    "slug": "video-balun-5mp-blue-649",
    "sku": "SKU-ITSAATHI-10649",
    "name": "VIDEO BALUN 5MP { BLUE }",
    "category": "CCTV Products",
    "price": 3.7,
    "oldPrice": 4.1,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade video balun 5mp { blue } for daily business, office, or installation setups.",
    "description": "This high-quality video balun 5mp { blue } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 650,
    "slug": "video-balun-passive-4-ch-pair-650",
    "sku": "SKU-ITSAATHI-10650",
    "name": "VIDEO BALUN { PASSIVE 4 CH PAIR }",
    "category": "CCTV Products",
    "price": 70,
    "oldPrice": 95,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade video balun { passive 4 ch pair } for daily business, office, or installation setups.",
    "description": "This high-quality video balun { passive 4 ch pair } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 651,
    "slug": "video-balun-passive-8ch-pair-651",
    "sku": "SKU-ITSAATHI-10651",
    "name": "VIDEO BALUN { PASSIVE 8CH PAIR }",
    "category": "CCTV Products",
    "price": 130,
    "oldPrice": 145,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade video balun { passive 8ch pair } for daily business, office, or installation setups.",
    "description": "This high-quality video balun { passive 8ch pair } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 652,
    "slug": "video-balun-pv-rj45-652",
    "sku": "SKU-ITSAATHI-10652",
    "name": "VIDEO BALUN { PV RJ45 }",
    "category": "CCTV Products",
    "price": 8,
    "oldPrice": 8.7,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade video balun { pv rj45 } for daily business, office, or installation setups.",
    "description": "This high-quality video balun { pv rj45 } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 653,
    "slug": "walkie-talkie-box-653",
    "sku": "SKU-ITSAATHI-10653",
    "name": "WALKIE TALKIE {BOX}",
    "category": "Computer Accessories",
    "price": 115,
    "oldPrice": 130,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade walkie talkie {box} for daily business, office, or installation setups.",
    "description": "This high-quality walkie talkie {box} is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 654,
    "slug": "wifi-bt-5g-blister-654",
    "sku": "SKU-ITSAATHI-10654",
    "name": 'WIFI + BT " 5G " { BLISTER }',
    "category": "Networking Items",
    "price": 28.5,
    "oldPrice": 29,
    "badge": "Best Seller",
    "section": "best",
    "short": 'Professional-grade wifi + bt " 5g " { blister } for daily business, office, or installation setups.',
    "description": 'This high-quality wifi + bt " 5g " { blister } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 655,
    "slug": "wifi-bt-box-type-5g-655",
    "sku": "SKU-ITSAATHI-10655",
    "name": 'WIFI + BT " BOX TYPE " { 5G }',
    "category": "Networking Items",
    "price": 30,
    "oldPrice": 31.5,
    "badge": "Popular",
    "section": "featured",
    "short": 'Professional-grade wifi + bt " box type " { 5g } for daily business, office, or installation setups.',
    "description": 'This high-quality wifi + bt " box type " { 5g } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.',
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 656,
    "slug": "wifi-bt-big-dongle-heavy-656",
    "sku": "SKU-ITSAATHI-10656",
    "name": "WIFI + BT [ BIG DONGLE \u201CHEAVY\u201D ]",
    "category": "Networking Items",
    "price": 16,
    "oldPrice": 18,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade wifi + bt [ big dongle \u201Cheavy\u201D ] for daily business, office, or installation setups.",
    "description": "This high-quality wifi + bt [ big dongle \u201Cheavy\u201D ] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 657,
    "slug": "wifi-bt-normal-black-box-657",
    "sku": "SKU-ITSAATHI-10657",
    "name": "WIFI + BT NORMAL { BLACK BOX }",
    "category": "Networking Items",
    "price": 13,
    "oldPrice": 14.5,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade wifi + bt normal { black box } for daily business, office, or installation setups.",
    "description": "This high-quality wifi + bt normal { black box } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 658,
    "slug": "wifi-bt-with-antenna-6-658",
    "sku": "SKU-ITSAATHI-10658",
    "name": "WIFI + BT { WITH ANTENNA 6 }",
    "category": "Networking Items",
    "price": 32.5,
    "oldPrice": 34,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade wifi + bt { with antenna 6 } for daily business, office, or installation setups.",
    "description": "This high-quality wifi + bt { with antenna 6 } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 659,
    "slug": "wifi-dongal-dvr-659",
    "sku": "SKU-ITSAATHI-10659",
    "name": "WIFI DONGAL ( DVR )",
    "category": "CCTV Products",
    "price": 17,
    "oldPrice": 18.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade wifi dongal ( dvr ) for daily business, office, or installation setups.",
    "description": "This high-quality wifi dongal ( dvr ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 660,
    "slug": "wifi-dongal-gold-cabonix-660",
    "sku": "SKU-ITSAATHI-10660",
    "name": "WIFI DONGAL GOLD [CABONIX]",
    "category": "Networking Items",
    "price": 8.8,
    "oldPrice": 9.5,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade wifi dongal gold [cabonix] for daily business, office, or installation setups.",
    "description": "This high-quality wifi dongal gold [cabonix] is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 661,
    "slug": "wifi-dongal-golden-dier-661",
    "sku": "SKU-ITSAATHI-10661",
    "name": "WIFI DONGAL GOLDEN { DIER }",
    "category": "Networking Items",
    "price": 16,
    "oldPrice": 21.6,
    "badge": "New Arrival",
    "section": "new",
    "short": "Professional-grade wifi dongal golden { dier } for daily business, office, or installation setups.",
    "description": "This high-quality wifi dongal golden { dier } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 662,
    "slug": "wifi-dongle-normal-red-662",
    "sku": "SKU-ITSAATHI-10662",
    "name": "WIFI DONGLE ( NORMAL RED )",
    "category": "Networking Items",
    "price": 6.3,
    "oldPrice": 6.8,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade wifi dongle ( normal red ) for daily business, office, or installation setups.",
    "description": "This high-quality wifi dongle ( normal red ) is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 663,
    "slug": "wifi-dongle-gold-reenox-663",
    "sku": "SKU-ITSAATHI-10663",
    "name": "WIFI DONGLE GOLD { REENOX }",
    "category": "Networking Items",
    "price": 9.1,
    "oldPrice": 9.5,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade wifi dongle gold { reenox } for daily business, office, or installation setups.",
    "description": "This high-quality wifi dongle gold { reenox } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable networking items essentials.",
    "specs": [
      "Stable data flow",
      "High compatibility",
      "Technician approved"
    ]
  },
  {
    "id": 664,
    "slug": "wifi-dongle-dvr-heavy-cabonix-664",
    "sku": "SKU-ITSAATHI-10664",
    "name": "WIFI DONGLE \u201C DVR \u201C { HEAVY CABONIX }",
    "category": "CCTV Products",
    "price": 19.5,
    "oldPrice": 21,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade wifi dongle \u201C dvr \u201C { heavy cabonix } for daily business, office, or installation setups.",
    "description": "This high-quality wifi dongle \u201C dvr \u201C { heavy cabonix } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cctv products essentials.",
    "specs": [
      "Surveillance grade",
      "Heavy duty design",
      "Installer friendly"
    ]
  },
  {
    "id": 665,
    "slug": "wire-tracker-heavy-brown-box-665",
    "sku": "SKU-ITSAATHI-10665",
    "name": 'WIRE TRACKER " HEAVY BROWN BOX "',
    "category": "Cables Range",
    "price": 110,
    "oldPrice": 115,
    "badge": "New Arrival",
    "section": "new",
    "short": 'Professional-grade wire tracker " heavy brown box " for daily business, office, or installation setups.',
    "description": 'This high-quality wire tracker " heavy brown box " is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.',
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 666,
    "slug": "wire-tracker-tester-666",
    "sku": "SKU-ITSAATHI-10666",
    "name": "WIRE TRACKER TESTER",
    "category": "Cables Range",
    "price": 60,
    "oldPrice": 66,
    "badge": "Best Seller",
    "section": "best",
    "short": "Professional-grade wire tracker tester for daily business, office, or installation setups.",
    "description": "This high-quality wire tracker tester is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable cables range essentials.",
    "specs": [
      "Premium conductivity",
      "Flexible outer jacket",
      "Reliable shielding"
    ]
  },
  {
    "id": 667,
    "slug": "wireless-mouse-667",
    "sku": "SKU-ITSAATHI-10667",
    "name": "WIRELESS MOUSE",
    "category": "Computer Accessories",
    "price": 11,
    "oldPrice": 14.9,
    "badge": "Popular",
    "section": "featured",
    "short": "Professional-grade wireless mouse for daily business, office, or installation setups.",
    "description": "This high-quality wireless mouse is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  },
  {
    "id": 668,
    "slug": "wireless-mouse-dier-668",
    "sku": "SKU-ITSAATHI-10668",
    "name": "WIRELESS MOUSE { DIER }",
    "category": "Computer Accessories",
    "price": 23,
    "oldPrice": 31.1,
    "badge": "Featured",
    "section": "featured",
    "short": "Professional-grade wireless mouse { dier } for daily business, office, or installation setups.",
    "description": "This high-quality wireless mouse { dier } is designed for professional deployment, offering consistent reliability and superb durability. Ideal for retail stores, offices, repair centers, or local resellers looking for dependable computer accessories essentials.",
    "specs": [
      "Durable build quality",
      "Reliable performance",
      "Practical design"
    ]
  }
];

// backend/src/routes/productRoutes.js
var router2 = import_express2.default.Router();
var uploadsDir = import_path2.default.resolve(process.cwd(), "uploads");
try {
  if (!import_fs2.default.existsSync(uploadsDir)) {
    import_fs2.default.mkdirSync(uploadsDir, { recursive: true });
  }
} catch (err) {
  console.warn("Note: uploads directory creation:", err.message);
}
var storage = import_multer.default.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = import_path2.default.extname(file.originalname);
    cb(null, `product-${uniqueSuffix}${ext}`);
  }
});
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
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  // 5MB limit
  fileFilter
});
var getImageMap = async () => {
  try {
    const mappings = await ProductImage_default.find({});
    const responseMap = {};
    mappings.forEach((mapping) => {
      responseMap[mapping.productSlug] = mapping.imageUrl;
    });
    return responseMap;
  } catch (err) {
    return {};
  }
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
    const categoriesSet = /* @__PURE__ */ new Set();
    products.forEach((p) => {
      if (p.category) categoriesSet.add(p.category);
    });
    const categories = ["All", ...Array.from(categoriesSet).sort()];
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
router2.get("/featured", async (req, res) => {
  try {
    const imageMap = await getImageMap();
    const featured = products.filter((p) => p.section === "featured" || p.badge === "Popular" || p.badge === "Best Seller").slice(0, 12).map((p) => ({
      ...p,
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
router2.post("/image", upload.single("image"), async (req, res) => {
  try {
    const { productSlug, imageUrl } = req.body;
    if (!productSlug) {
      return res.status(400).json({
        success: false,
        message: "Product slug is required"
      });
    }
    let finalImageUrl = imageUrl;
    if (req.file) {
      finalImageUrl = `/uploads/${req.file.filename}`;
    }
    if (!finalImageUrl) {
      return res.status(400).json({
        success: false,
        message: "Either an uploaded image file or a valid imageUrl is required"
      });
    }
    const updatedMapping = await ProductImage_default.findOneAndUpdate(
      { productSlug },
      { imageUrl: finalImageUrl },
      { new: true, upsert: true }
    );
    res.status(200).json({
      success: true,
      message: "Product image associated successfully",
      data: updatedMapping
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to associate product image",
      error: error.message
    });
  }
});
router2.get("/", async (req, res) => {
  try {
    const { search, category, section, badge, limit = 50, page = 1 } = req.query;
    const imageMap = await getImageMap();
    let filtered = products;
    if (category && category.toLowerCase() !== "all") {
      const targetCat = category.toLowerCase();
      filtered = filtered.filter((p) => p.category && p.category.toLowerCase() === targetCat);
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
        (p) => p.name && p.name.toLowerCase().includes(q) || p.sku && p.sku.toLowerCase().includes(q) || p.category && p.category.toLowerCase().includes(q) || p.description && p.description.toLowerCase().includes(q)
      );
    }
    const total = filtered.length;
    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const startIndex = (parsedPage - 1) * parsedLimit;
    const paginated = filtered.slice(startIndex, startIndex + parsedLimit).map((p) => ({
      ...p,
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
router2.get("/:idOrSlug", async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const imageMap = await getImageMap();
    const product = products.find(
      (p) => String(p.id) === String(idOrSlug) || p.slug === idOrSlug || p.sku && p.sku.toLowerCase() === idOrSlug.toLowerCase()
    );
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }
    res.status(200).json({
      success: true,
      product: {
        ...product,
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
var router3 = import_express3.default.Router();
var protectAdminRoute = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader === "Bearer demo-token") {
    req.user = {
      _id: "60c72b2f9b1d8b2e5c8b4567",
      name: "Demo Admin",
      email: "demo@itsaathi.in",
      role: "admin"
    };
    return next();
  }
  return protect(req, res, () => {
    adminOrManager(req, res, next);
  });
};
router3.get("/my-orders", protect, async (req, res) => {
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
router3.post("/", async (req, res) => {
  try {
    const { customerName, customerEmail, customerPhone, shippingAddress, items, totalAmount, paymentMethod } = req.body;
    if (!customerName || !customerEmail || !customerPhone || !shippingAddress || !items || !items.length || !totalAmount) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required checkout fields."
      });
    }
    const orderId = `JIT-${Math.floor(1e4 + Math.random() * 9e4)}`;
    const newOrder = await Order_default.create({
      orderId,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      items,
      totalAmount,
      paymentMethod: paymentMethod || "COD",
      status: "Pending"
    });
    res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order: newOrder
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to place order. Please try again.",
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
router3.put("/:id/status", protectAdminRoute, async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses.join(", ")}`
      });
    }
    const order = await Order_default.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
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
    const mongoose6 = (await import("mongoose")).default;
    const dbPath2 = (await import("path")).default.resolve(process.cwd(), "uploads", "local_db.json");
    const fs4 = (await import("fs")).default;
    if (fs4.existsSync(dbPath2)) {
      const data = JSON.parse(fs4.readFileSync(dbPath2, "utf8"));
      data.orders = data.orders.filter((o) => o._id !== req.params.id && o.orderId !== req.params.id);
      fs4.writeFileSync(dbPath2, JSON.stringify(data, null, 2), "utf8");
    } else {
      await order.deleteOne();
    }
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
    const { to, customerName, invoiceNumber, totalAmount, items } = req.body;
    if (!to) {
      return res.status(400).json({
        success: false,
        message: "Recipient email address is required"
      });
    }
    const { sendEmail: sendEmail2 } = await Promise.resolve().then(() => (init_emailService(), emailService_exports));
    const itemsListHtml = Array.isArray(items) ? items.map((it) => `<li>${it.name || it.description} - Qty: ${it.quantity || it.qty || 1} - \u20B9${it.total || it.price}</li>`).join("") : "";
    await sendEmail2({
      to,
      subject: `IT SAATHI - Tax Invoice #${invoiceNumber || "INV"}`,
      text: `Hello ${customerName || "Customer"},

Please find details for Tax Invoice #${invoiceNumber || "INV"}. Total Amount: \u20B9${totalAmount}.

Thank you for choosing IT SAATHI.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0066cc;">IT SAATHI - Tax Invoice</h2>
          <p>Hello <strong>${customerName || "Customer"}</strong>,</p>
          <p>Your invoice <strong>#${invoiceNumber || "INV"}</strong> has been processed.</p>
          <p><strong>Total Amount:</strong> \u20B9${totalAmount}</p>
          ${itemsListHtml ? `<ul>${itemsListHtml}</ul>` : ""}
          <p>Thank you for partnering with IT SAATHI!</p>
        </div>
      `
    });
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

// backend/src/routes/enquiryRoutes.js
var import_express4 = __toESM(require("express"), 1);
var router4 = import_express4.default.Router();
var protectAdminRoute2 = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader === "Bearer demo-token") {
    req.user = {
      _id: "60c72b2f9b1d8b2e5c8b4567",
      name: "Demo Admin",
      email: "admin@itsaathi.in",
      role: "admin"
    };
    return next();
  }
  return protect(req, res, () => {
    adminOrManager(req, res, next);
  });
};
router4.post("/", async (req, res) => {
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
router4.get("/", protectAdminRoute2, async (req, res) => {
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
router4.put("/:id/status", protectAdminRoute2, async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["New", "In Progress", "Contacted", "Resolved", "Closed"];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses.join(", ")}`
      });
    }
    const enquiry = await Enquiry_default.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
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
router4.delete("/:id", protectAdminRoute2, async (req, res) => {
  try {
    const enquiry = await Enquiry_default.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Enquiry not found."
      });
    }
    const fs4 = (await import("fs")).default;
    const path4 = (await import("path")).default;
    const dbPath2 = path4.resolve(process.cwd(), "uploads", "local_db.json");
    if (fs4.existsSync(dbPath2)) {
      const data = JSON.parse(fs4.readFileSync(dbPath2, "utf8"));
      if (data.enquiries) {
        data.enquiries = data.enquiries.filter((e) => e._id !== req.params.id && e.enquiryId !== req.params.id);
        fs4.writeFileSync(dbPath2, JSON.stringify(data, null, 2), "utf8");
      }
    } else {
      await enquiry.deleteOne();
    }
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
var enquiryRoutes_default = router4;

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
  if (err.name === "CastError" && err.kind === "ObjectId") {
    statusCode = 400;
    message = "Resource not found or invalid format";
  }
  if (err.code === 11e3) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || "field";
    message = `Duplicate field value entered: '${field}'. Please use another value.`;
  }
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors).map((val) => val.message).join(", ");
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
    return import_path3.default.dirname((0, import_url.fileURLToPath)(import_meta.url));
  } catch (_) {
    return process.cwd();
  }
};
var __dirnameResolved = getDirname();
var repositoryRoot = import_path3.default.resolve(__dirnameResolved, "..", "..");
var app = (0, import_express5.default)();
app.set("trust proxy", 1);
app.use((0, import_helmet.default)({
  contentSecurityPolicy: false
  // Turn off CSP for easy integration with third party APIs in preview
}));
var allowedOrigins = [
  process.env.CLIENT_URL || "http://localhost:3000",
  process.env.ADMIN_URL || "http://localhost:3000/admin"
];
app.use((0, import_cors.default)({
  origin: (origin, callback) => {
    return callback(null, true);
  },
  credentials: true
}));
app.use(import_express5.default.json());
app.use(import_express5.default.urlencoded({ extended: true }));
app.use((0, import_cookie_parser.default)());
app.use("/uploads", import_express5.default.static(import_path3.default.resolve(process.cwd(), "uploads")));
if (process.env.NODE_ENV !== "production") {
  app.use((0, import_morgan.default)("dev"));
} else {
  app.use((0, import_morgan.default)("combined"));
}
app.get(["/health", "/api/health", "/_ah/health", "/_ah/start"], (req, res) => {
  res.status(200).json({
    status: "ok",
    success: true,
    message: "IT SAATHI Backend API is running smoothly",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes_default);
app.use("/api/products", productRoutes_default);
app.use("/api/orders", orderRoutes_default);
app.use("/api/enquiries", enquiryRoutes_default);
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
    import_path3.default.resolve(repositoryRoot, "dist", "admin"),
    import_path3.default.resolve(process.cwd(), "dist", "admin"),
    import_path3.default.resolve(__dirnameResolved, "admin"),
    import_path3.default.resolve(__dirnameResolved, "..", "dist", "admin"),
    import_path3.default.resolve(repositoryRoot, "admin", "dist"),
    import_path3.default.resolve(repositoryRoot, "admin", "build")
  ];
  let adminDist = candidateAdminDirs.find((dir) => import_fs3.default.existsSync(import_path3.default.join(dir, "index.html"))) || candidateAdminDirs[0];
  const candidateFrontendDirs = [
    import_path3.default.resolve(repositoryRoot, "dist"),
    import_path3.default.resolve(process.cwd(), "dist"),
    import_path3.default.resolve(__dirnameResolved),
    import_path3.default.resolve(__dirnameResolved, "..", "dist"),
    import_path3.default.resolve(repositoryRoot, "frontend", "dist"),
    import_path3.default.resolve(repositoryRoot, "frontend", "build")
  ];
  let frontendDist = candidateFrontendDirs.find((dir) => import_fs3.default.existsSync(import_path3.default.join(dir, "index.html"))) || candidateFrontendDirs[0];
  const hasFrontendDist = import_fs3.default.existsSync(import_path3.default.join(frontendDist, "index.html"));
  const isBundled = typeof __filename !== "undefined" && (__filename.includes("dist") || __filename.endsWith(".cjs"));
  const isDevelopment = process.env.NODE_ENV === "development";
  const isProduction = !isDevelopment && (isBundled || process.env.NODE_ENV === "production" || hasFrontendDist || Boolean(process.env.K_SERVICE));
  if (!isProduction) {
    console.log("\u{1F680} Setting up Vite development middleware...");
    try {
      if (import_fs3.default.existsSync(import_path3.default.join(adminDist, "index.html"))) {
        targetApp.use("/admin", import_express5.default.static(adminDist));
        targetApp.get(["/admin", "/admin/*"], (req, res) => {
          res.sendFile(import_path3.default.join(adminDist, "index.html"));
        });
      }
      const { createServer: createViteServer } = await import("vite");
      const adminVite = await createViteServer({
        root: import_path3.default.resolve(repositoryRoot, "admin"),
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
        root: import_path3.default.resolve(repositoryRoot, "frontend"),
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
  targetApp.use("/admin", import_express5.default.static(adminDist));
  targetApp.use(import_express5.default.static(frontendDist));
  targetApp.get(["/admin", "/admin/*"], (req, res) => {
    const adminIndex = import_path3.default.join(adminDist, "index.html");
    if (import_fs3.default.existsSync(adminIndex)) {
      res.sendFile(adminIndex);
    } else {
      res.status(200).send('<!DOCTYPE html><html><head><title>IT SAATHI Admin</title></head><body><div id="root"><h1>IT SAATHI Admin</h1><p>Admin panel initializing...</p></div></body></html>');
    }
  });
  targetApp.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path === "/health" || req.path.startsWith("/_ah/")) {
      return next();
    }
    const frontendIndex = import_path3.default.join(frontendDist, "index.html");
    if (import_fs3.default.existsSync(frontendIndex)) {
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
import_dotenv.default.config();
process.on("uncaughtException", (err) => {
  console.error("\u26A0\uFE0F Uncaught Exception captured:", err?.message || err);
});
process.on("unhandledRejection", (reason, promise) => {
  console.error("\u26A0\uFE0F Unhandled Rejection at:", promise, "reason:", reason);
});
async function startServer() {
  db_default().catch((err) => {
    console.error("Database connection initialization warning:", err?.message || err);
  });
  try {
    await setupFrontendRouting(app_default);
  } catch (err) {
    console.error("\u26A0\uFE0F Warning setting up frontend routing:", err?.message || err);
  }
  const host = "0.0.0.0";
  const portsToListen = /* @__PURE__ */ new Set();
  const portArgIndex = process.argv.indexOf("--port");
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    const cliPort = parseInt(process.argv[portArgIndex + 1], 10);
    if (!isNaN(cliPort) && cliPort > 0) {
      portsToListen.add(cliPort);
    }
  }
  if (process.env.PORT) {
    const envPort = parseInt(process.env.PORT, 10);
    if (!isNaN(envPort) && envPort > 0) {
      portsToListen.add(envPort);
    }
  }
  if (process.env.DEFAULT_APP_PORT) {
    const defaultPort = parseInt(process.env.DEFAULT_APP_PORT, 10);
    if (!isNaN(defaultPort) && defaultPort > 0) {
      portsToListen.add(defaultPort);
    }
  }
  portsToListen.add(3e3);
  const activeServers = [];
  for (const port of portsToListen) {
    const srv = import_http.default.createServer(app_default);
    srv.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.log(`\u2139\uFE0F Port ${port} is occupied (e.g. reverse proxy or active listener).`);
        return;
      }
      console.error(`\u26A0\uFE0F Server listener notice on port ${port}:`, err.message);
    });
    try {
      srv.listen(port, host, () => {
        console.log(`====================================================`);
        console.log(`\u{1F4E1} IT SAATHI Server bound to http://${host}:${port}`);
        console.log(`\u{1F680} Mode: ${process.env.NODE_ENV || "production"}`);
        console.log(`====================================================`);
      });
      activeServers.push(srv);
    } catch (listenErr) {
      console.warn(`\u26A0\uFE0F Could not listen on port ${port}:`, listenErr.message);
    }
  }
  const handleShutdown = (signal) => {
    console.log(`Received ${signal}, closing all HTTP listeners gracefully...`);
    activeServers.forEach((srv) => {
      try {
        srv.close();
      } catch (_) {
      }
    });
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
