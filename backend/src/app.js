import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { trackApkDownload, apkStats } from './services/apkDownloads.js';
import { protect } from './middleware/authMiddleware.js';
import { requireAdminPermission } from './middleware/adminMiddleware.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const getDirname = () => {
  try {
    if (typeof __dirname !== 'undefined') return __dirname;
    return path.dirname(fileURLToPath(import.meta.url));
  } catch (_) {
    return process.cwd();
  }
};
const __dirnameResolved = getDirname();
const repositoryRoot = path.resolve(__dirnameResolved, '..', '..');


import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import invoiceRoutes from './routes/invoiceRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import storeRoutes from './routes/storeRoutes.js';
import enquiryRoutes from './routes/enquiryRoutes.js';
import adminStateRoutes from './routes/adminStateRoutes.js';
import shipmozoRoutes from './routes/shipmozoRoutes.js';
import aisensyRoutes from './routes/aisensyRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import staffRoutes from './routes/staffRoutes.js';
import walletRoutes from './routes/walletRoutes.js';
import stockRequirementRoutes from './routes/stockRequirementRoutes.js';
import { database } from './config/db.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { apiReadLimiter, apiWriteLimiter } from './middleware/rateLimitMiddleware.js';

const app = express();

// Enable trust proxy for express-rate-limit when running behind proxies
app.set('trust proxy', 1);

// Security Middlewares
app.use(helmet({
  contentSecurityPolicy: false, // Turn off CSP for easy integration with third party APIs in preview
}));

// CORS Configuration
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || process.env.NODE_ENV !== 'production') return callback(null, true);

    const configuredOrigins = [
      process.env.CLIENT_URL || 'http://localhost:3003',
      process.env.ADMIN_URL || 'http://localhost:3003',
      ...(process.env.FLUTTER_APP_URL || '').split(','),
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
      isLocalDevelopmentOrigin = hostname === 'localhost' || hostname === '127.0.0.1';
    } catch {
      isLocalDevelopmentOrigin = false;
    }

    return callback(null, allowedOrigins.includes(origin) || isLocalDevelopmentOrigin);
  },
  credentials: true,
}));

// Body Parsers & Cookie Parser
app.use(express.json({
  limit: '10mb',
  verify: (req, res, buffer) => {
    if (req.originalUrl.startsWith('/api/payments/webhook')) {
      req.rawBody = Buffer.from(buffer);
    }
  },
}));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve uploads static files
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// Request logging (Morgan)
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev', { skip: req => req.path.startsWith('/api/shipmozo/webhook/') }));
} else {
  app.use(morgan('combined', { skip: req => req.path.startsWith('/api/shipmozo/webhook/') }));
}

// Backend API Health-check (supports Cloud Run, App Engine, and standard probes)
// Must be registered BEFORE rate limiters to guarantee 100% reliable health responses
app.get(['/health', '/api/health', '/_ah/health', '/_ah/start'], async (req, res) => {
  if (database.ready || database.state === 'starting') await database.refresh();
  const databaseReady = database.ready;
  res.set('Cache-Control', 'no-store');

  res.status(200).json({
    status: databaseReady ? 'ok' : 'degraded',
    success: true,
    message: databaseReady ? 'IT SAATHI Backend API is running smoothly' : 'Database temporarily unavailable',
    databaseState: database.state,
    retryAfter: databaseReady ? 0 : database.retryAfter,
    database: databaseReady ? 'connected' : 'unavailable',
    verification: {
      whatsapp: process.env.WHATSAPP_OTP_ENABLED === 'true' &&
        process.env.WHATSAPP_OTP_PROVIDER === 'aisensy' &&
        Boolean(process.env.AISENSY_API_KEY?.trim()) &&
        Boolean(process.env.AISENSY_OTP_CAMPAIGN?.trim()) ? 'configured' : 'unavailable',
      email: process.env.EMAIL_ENABLED === 'true' &&
        Boolean(process.env.SMTP_HOST) &&
        Boolean(process.env.SMTP_USER) &&
        Boolean(process.env.SMTP_PASS) ? 'configured' : 'unavailable',
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  if (!database.ready) {
    res.set('Retry-After', String(database.retryAfter));
    return res.status(503).json({
      success: false,
      message: 'Database unavailable; API temporarily unavailable',
    });
  }
  next();
});

// Catalog browsing is read-heavy; keep its allowance separate from API writes.
app.use('/api', (req, res, next) => {
  const limiter = req.method === 'GET' || req.method === 'HEAD'
    ? apiReadLimiter
    : apiWriteLimiter;
  return limiter(req, res, next);
});

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/stock-requirements', stockRequirementRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/admin/state', adminStateRoutes);
app.get('/api/admin/apk-downloads', protect, requireAdminPermission('dashboard'), apkStats);
app.use('/api/shipmozo', shipmozoRoutes);
app.use('/api/aisensy', aisensyRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/staff', staffRoutes);

// Catch-all 404 for unhandled API requests
app.all('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.method} ${req.originalUrl} not found`,
  });
});

// Centralized error handler for all /api endpoints - GUARANTEES JSON responses
app.use('/api', (err, req, res, next) => {
  console.error(`[API Error] ${req.method} ${req.originalUrl}:`, err.message);
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : (err.statusCode || 500);

  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 400;
  } else if (err.code === 11000) {
    statusCode = 400;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
  }

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

// Setup Full-Stack development / production routing
export const setupFrontendRouting = async (targetApp = app) => {
  // Resolve static directories with robust fallbacks
  const candidateAdminDirs = [
    path.resolve(repositoryRoot, 'dist', 'admin'),
    path.resolve(process.cwd(), 'dist', 'admin'),
    path.resolve(__dirnameResolved, 'admin'),
    path.resolve(__dirnameResolved, '..', 'dist', 'admin'),
    path.resolve(repositoryRoot, 'admin', 'dist'),
    path.resolve(repositoryRoot, 'admin', 'build'),
  ];
  let adminDist = candidateAdminDirs.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) || candidateAdminDirs[0];

  const candidateFrontendDirs = [
    path.resolve(repositoryRoot, 'dist'),
    path.resolve(process.cwd(), 'dist'),
    path.resolve(__dirnameResolved),
    path.resolve(__dirnameResolved, '..', 'dist'),
    path.resolve(repositoryRoot, 'frontend', 'dist'),
    path.resolve(repositoryRoot, 'frontend', 'build'),
  ];
  let frontendDist = candidateFrontendDirs.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) || candidateFrontendDirs[0];

  targetApp.get(['/downloads/android', '/downloads/IT-Saathi.apk'], (req, res, next) => {
    const apk = path.join(frontendDist, 'downloads', 'IT-Saathi.apk');
    res.set('Cache-Control', 'private, no-store');
    if (!fs.existsSync(apk)) return res.status(404).send('Android download unavailable');
    trackApkDownload(req, res);
    res.type('application/vnd.android.package-archive');
    // A download manager can request multiple ranges for one tap. Serve a single
    // complete attachment so the finish listener can count that transfer once.
    res.download(apk, 'IT-Saathi.apk', {
      acceptRanges: false, lastModified: false, cacheControl: false,
    }, err => { if (err) next(err); });
  });

  const hasFrontendDist = fs.existsSync(path.join(frontendDist, 'index.html'));
  const isBundled = typeof __filename !== 'undefined' && (__filename.includes('dist') || __filename.endsWith('.cjs'));

  // Production condition:
  // 1. Explicitly NODE_ENV === 'production'
  // 2. Bundled CJS executable (dist/server.cjs)
  // 3. Frontend static build exists in dist/
  // 4. Or running in Cloud Run container (K_SERVICE is set)
  const isDevelopment = process.env.NODE_ENV === 'development';
  const isProduction = !isDevelopment && (
    isBundled ||
    process.env.NODE_ENV === 'production' ||
    hasFrontendDist ||
    Boolean(process.env.K_SERVICE)
  );

  if (!isProduction) {
    console.log('🚀 Setting up Vite development middleware...');
    try {
      const { createServer: createViteServer } = await import('vite');

      // Serve admin source in development instead of shadowing it with a stale build.
      const adminVite = await createViteServer({
        root: path.resolve(repositoryRoot, 'admin'),
        base: '/admin/',
        server: { 
          middlewareMode: true,
          hmr: false,
          ws: false,
        },
        appType: 'spa',
      });
      targetApp.use('/admin', adminVite.middlewares);

      // Setup frontend Vite middleware
      const vite = await createViteServer({
        root: path.resolve(repositoryRoot, 'frontend'),
        server: { 
          middlewareMode: true,
          hmr: false,
          ws: false,
        },
        appType: 'spa',
      });
      targetApp.use(vite.middlewares);
      return;
    } catch (err) {
      console.warn('⚠️ Vite development middleware failed, falling back to static build:', err.message);
    }
  }

  // Serve static production builds
  console.log(`📦 Serving admin build from: ${adminDist}`);
  console.log(`📦 Serving production build from: ${frontendDist}`);
  
  // Revalidate HTML after a release. Only serve browser assets from the shared build directory.
  const staticOptions = {
    setHeaders(res, filename) {
      if (filename.endsWith('.html')) res.setHeader('Cache-Control', 'no-store');
    },
  };
  targetApp.use('/admin', express.static(adminDist, staticOptions));
  targetApp.use('/assets', express.static(path.join(frontendDist, 'assets')));
  targetApp.use('/cart-photos', express.static(path.join(frontendDist, 'cart-photos'), { maxAge: '1y', immutable: true, fallthrough: false }));
  const serveStore = express.static(frontendDist, staticOptions);
  targetApp.get(['/manifest.webmanifest', '/apple-touch-icon.png'], (req, res) => {
    const manifest = req.path === '/manifest.webmanifest';
    res.type(manifest ? 'application/manifest+json' : 'image/png');
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(frontendDist, manifest ? 'manifest.webmanifest' : 'apple-touch-icon.png'));
  });
  targetApp.use((req, res, next) => {
    if (['/favicon.svg', '/logo.svg', '/upi-payment-qr.jpeg', '/', '/index.html'].includes(req.path)) {
      return serveStore(req, res, next);
    }
    return next();
  });
  
  // Serve admin app for admin paths (/admin and /admin/*)
  targetApp.get(['/admin', '/admin/*'], (req, res) => {
    const adminIndex = path.join(adminDist, 'index.html');
    if (fs.existsSync(adminIndex)) {
      res.set('Cache-Control', 'no-store').sendFile(adminIndex);
    } else {
      res.status(200).send('<!DOCTYPE html><html><head><title>IT SAATHI Admin</title></head><body><div id="root"><h1>IT SAATHI Admin</h1><p>Admin panel initializing...</p></div></body></html>');
    }
  });

  // Serve frontend client for all non-API paths
  targetApp.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path === '/health' || req.path.startsWith('/_ah/')) {
      return next();
    }
    const frontendIndex = path.join(frontendDist, 'index.html');
    if (fs.existsSync(frontendIndex)) {
      res.set('Cache-Control', 'no-store').sendFile(frontendIndex);
    } else {
      res.status(200).send('<!DOCTYPE html><html><head><title>IT SAATHI</title></head><body><div id="root"><h1>IT SAATHI</h1><p>Application initializing...</p></div></body></html>');
    }
  });

  // 404 Route handler
  targetApp.use(notFound);

  // Centralized error handler
  targetApp.use(errorHandler);
};

export default app;
