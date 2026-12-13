import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { loadEnvironment } from './config/loadEnv.js';
import { connectDatabase, getDatabaseState } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import cropRoutes from './routes/cropRoutes.js';
import verificationRoutes from './routes/verificationRoutes.js';
import buyerRoutes from './routes/buyerRoutes.js';
import intelligenceRoutes from './routes/intelligenceRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

loadEnvironment();

const DEV_LOCAL_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]):(517\d|4173|3000)$/;

export function createApp() {
  const app = express();

  const envOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const allowedOrigins = new Set([
    ...envOrigins,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://[::1]:5173',
  ]);

  const isProduction = process.env.NODE_ENV === 'production';

  app.use(
    cors({
      origin: (origin, callback) => {
        if (
          !origin ||
          allowedOrigins.has(origin) ||
          (!isProduction && DEV_LOCAL_ORIGIN_REGEX.test(origin))
        ) {
          return callback(null, true);
        }
        const corsErr = new Error(`CORS policy: Origin ${origin} is not allowed`);
        corsErr.statusCode = 403;
        return callback(corsErr);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Health & DB connectivity status endpoint. Reports the live connection state
  // so "server is up" is never confused with "database is reachable".
  app.get('/api/health', (_, res) => {
    const database = getDatabaseState();
    res.status(200).json({
      success: true,
      message: 'KhetSaarthi AI API running',
      data: {
        databaseConnected: database.connected,
        databaseStatus: database.status,
        environment: process.env.NODE_ENV || 'development',
      },
    });
  });

  // Protected & public API routes (Note: /uploads is NEVER served publicly)
  app.use('/api/auth', authRoutes);
  app.use('/api/crops', cropRoutes);
  app.use('/api/verification', verificationRoutes);
  app.use('/api/buyer', buyerRoutes);
  app.use('/api/intelligence', intelligenceRoutes);

  app.use((_, res) => {
    res.status(404).json({
      success: false,
      message: 'API route not found',
    });
  });

  app.use(errorHandler);
  return app;
}

const currentFilePath = path.resolve(fileURLToPath(import.meta.url));
const entryFilePath = process.argv[1] ? path.resolve(process.argv[1]) : '';
const isDirectRun = entryFilePath === currentFilePath;

if (isDirectRun) {
  const port = Number(process.env.PORT) || 5000;
  let httpServer = null;

  // Fail fast with an actionable message instead of returning opaque HTTP 500s
  // from /api/auth/login and /api/auth/me when the signing key is missing.
  if (!process.env.JWT_SECRET) {
    console.error(
      '[Startup Error] JWT_SECRET is not configured. Add JWT_SECRET to the project .env file (see .env.example) and restart the server.'
    );
    process.exit(1);
  }

  process.on('unhandledRejection', (reason) => {
    console.error('[Unhandled Rejection]', reason);
  });

  const shutdown = async (signal) => {
    console.log(`[Server] Received ${signal}, shutting down gracefully...`);
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await mongoose.connection.close().catch(() => {});
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  function startHttpServer() {
    const app = createApp();
    httpServer = app.listen(port, () => {
      console.log(`[Server] KhetSaarthi AI API listening on http://localhost:${port}`);
    });
    httpServer.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(
          `[Startup Error] Port ${port} is already in use. Stop the existing server process before starting another instance.`
        );
      } else {
        console.error('[Server Error]', err);
      }
      process.exit(1);
    });
  }

  // If Atlas is temporarily unreachable (network change, IP not allowlisted yet,
  // paused cluster) the API still starts so /api/health is honest and login
  // returns a clear 503 instead of the browser receiving a raw driver error.
  // A background loop keeps trying, so no manual restart is needed once access
  // is restored. Missing configuration such as JWT_SECRET still fails fast above.
  let reconnectTimer = null;
  function scheduleDatabaseReconnect() {
    if (reconnectTimer) return;
    reconnectTimer = setTimeout(async () => {
      reconnectTimer = null;
      if (mongoose.connection.readyState === 1) return;
      try {
        await connectDatabase();
        console.log('[MongoDB] Background reconnection succeeded. Authentication is available again.');
      } catch (err) {
        console.error('[MongoDB] Background reconnection failed:', err.message);
        scheduleDatabaseReconnect();
      }
    }, 30000);
    reconnectTimer.unref?.();
  }

  (async () => {
    try {
      await connectDatabase();
    } catch (err) {
      console.error('[Startup Error] Failed to connect to MongoDB Atlas:', err.message);
      console.error('[Startup Hint] Technical detail:', err.stack || err);
      console.error(
        '[Startup Hint] If the error mentions an SSL alert (for example alert number 80) or server selection, this machine is probably not allowed in the Atlas cluster. Add the current public IP under MongoDB Atlas > Network Access, then wait for the automatic retry or restart. If it mentions querySrv/getaddrinfo, DNS resolution is failing.'
      );
      scheduleDatabaseReconnect();
    }

    startHttpServer();
  })();
}
