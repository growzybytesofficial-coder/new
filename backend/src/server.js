import dotenv from 'dotenv';
import http from 'http';
import net from 'net';
import path from 'path';
import fs from 'fs';
import connectDB from './config/db.js';
import app, { setupFrontendRouting } from './app.js';

const currentDirectory = process.cwd();
const projectRoot = fs.existsSync(path.join(currentDirectory, 'backend', 'package.json'))
  ? currentDirectory
  : path.resolve(currentDirectory, '..');
dotenv.config({ path: path.join(projectRoot, '.env') });
dotenv.config({ path: path.join(projectRoot, 'backend', '.env') });

// Global crash resilience: catch unhandled errors so server does not exit abruptly
process.on('uncaughtException', (err) => {
  console.error('⚠️ Uncaught Exception captured:', err?.message || err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ Unhandled Rejection at:', promise, 'reason:', reason);
});

const isPortAvailable = (port) => new Promise((resolve) => {
  const tester = net.createServer();

  tester.once('error', () => resolve(false));
  tester.once('listening', () => {
    tester.close(() => resolve(true));
  });

  tester.listen(port, '0.0.0.0');
});

async function resolveServerPort() {
  const candidates = new Set();
  let explicitPort = null;

  const portArgIndex = process.argv.indexOf('--port');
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
    await connectDB();
    databaseReady = true;
  } catch (err) {
    console.error('MySQL connection failed; starting with database-dependent API disabled:', err.message);
  }
  app.locals.databaseReady = databaseReady;

  // Setup routing and middleware
  try {
    await setupFrontendRouting(app);
  } catch (err) {
    console.error('⚠️ Warning setting up frontend routing:', err?.message || err);
  }

  const host = '0.0.0.0';
  const port = await resolveServerPort();
  const srv = http.createServer(app);

  srv.on('error', (err) => {
    console.error(`Server could not listen on port ${port}:`, err.message);
    process.exit(1);
  });

  srv.on('error', (err) => {
    console.error(`⚠️ Server listener notice on port ${port}:`, err.message);
  });

  srv.listen(port, host, () => {
    console.log(`====================================================`);
    console.log(`📡 IT SAATHI Server bound to http://${host}:${port}`);
    console.log(`🚀 Mode: ${process.env.NODE_ENV || 'production'}`);
    console.log(`====================================================`);
  });

  const handleShutdown = (signal) => {
    console.log(`Received ${signal}, closing HTTP listener gracefully...`);
    try {
      srv.close();
    } catch (_) {}
    setTimeout(() => {
      process.exit(0);
    }, 2000).unref();
  };

  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
