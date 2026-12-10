import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import gameDataRoutes from './routes/gameData.js';
import guestRoutes from './routes/guest.js';
import { registerSocketHandlers } from './socket/registerHandlers.js';
import { guestStore } from './game/guestStore.js';

function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  if (env.allowedOrigins.includes('*')) return true;
  const clean = origin.replace(/\/+$/, '');
  return env.allowedOrigins.includes(clean);
}

export async function createAppServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.get('/', (_req, res) => {
    res.json({
      status: 'online',
      mode: 'guest-only',
      storage: 'in-memory',
      serverInstanceId: guestStore.serverInstanceId,
      message: 'ABHI CITY server is running!',
    });
  });

  const httpServer = http.createServer(app);

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(
    cors({
      origin: (origin, cb) => {
        if (isOriginAllowed(origin)) cb(null, true);
        else cb(new Error('CORS origin not allowed'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  app.use('/api/guest', guestRoutes);
  app.use('/api', gameDataRoutes);

  // Graceful notices for disabled permanent account/database routes
  const disabledHandler = (_req: express.Request, res: express.Response) => {
    res.status(410).json({
      disabled: true,
      mode: 'guest-only',
      error: 'Permanent accounts and database features are disabled in Free Guest Mode. Play instantly as a guest!',
    });
  };
  app.use('/api/auth', disabledHandler);
  app.use('/api/profile', disabledHandler);
  app.use('/api/friends', disabledHandler);

  const io = new Server(httpServer, {
    cors: {
      origin: (origin, cb) => {
        if (isOriginAllowed(origin)) cb(null, true);
        else cb(new Error('Socket CORS origin not allowed'));
      },
      credentials: true,
    },
  });

  registerSocketHandlers(io);

  return { app, httpServer, io };
}

if (process.argv[1] && (process.argv[1].endsWith('index.ts') || process.argv[1].endsWith('index.js'))) {
  createAppServer()
    .then(({ httpServer }) => {
      httpServer.listen(env.port, '0.0.0.0', () => {
        console.log(`🚀 ABHI CITY Guest Server listening on http://0.0.0.0:${env.port} (in-memory mode, no MySQL required)`);
      });
    })
    .catch((err) => {
      console.error('Failed to start ABHI CITY server:', err);
      process.exit(1);
    });
}
