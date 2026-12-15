import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { connectDatabase } from './backend/config/db.ts';
import { UPLOADS_DIR } from './backend/middleware/upload.ts';
import { adminRouter } from './backend/routes/adminRoutes.ts';
import { authRouter } from './backend/routes/authRoutes.ts';
import { catalogRouter } from './backend/routes/catalogRoutes.ts';
import { userRouter } from './backend/routes/userRoutes.ts';
import { initializeDataStore } from './backend/services/repository.ts';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

  // Security headers (configured to allow iframe preview while protecting MIME/XSS/referrer)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  // Explicit CORS allowlist (never wildcard on authenticated routes)
  const allowedOrigins = new Set(
    [
      process.env.APP_URL,
      process.env.CLIENT_URL,
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:5173',
    ].filter((v): v is string => Boolean(v && v.trim()))
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin) || origin.endsWith('.run.app') || origin.endsWith('.vercel.app')) {
          return callback(null, true);
        }
        return callback(new Error('Origin not permitted by CORS policy.'));
      },
      credentials: false,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // Rate limiting
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please try again shortly.' },
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Rate limit exceeded. Please slow down.' },
  });

  // Connect MongoDB (or fallback store) and seed initial sample catalog
  await connectDatabase();
  await initializeDataStore();

  // Serve Multer-uploaded posters/backdrops safely
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d', index: false }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'movie-love-api' });
  });

  // REST API routes
  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/admin', apiLimiter, adminRouter);
  app.use('/api', apiLimiter, userRouter);
  app.use('/api', apiLimiter, catalogRouter);

  // Unknown API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Central error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.message.includes('CORS') ? 403 : err.message.includes('Only JPEG') ? 400 : 500;
    res.status(status).json({
      error: isProd && status === 500 ? 'Internal server error.' : err.message || 'Unexpected error.',
    });
  });

  // Mount Vite middleware in development or serve static dist/ with SPA fallback in production
  const distDir = path.resolve(process.cwd(), 'dist');
  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Movie Love] Full-stack server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Movie Love] Fatal startup error:', err);
  process.exit(1);
});
