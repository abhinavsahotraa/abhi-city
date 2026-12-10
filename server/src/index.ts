import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import { dbRepo } from './database/repository.js';
import authRoutes from './routes/auth.js';
import gameDataRoutes from './routes/gameData.js';
import profileRoutes from './routes/profile.js';
import { registerSocketHandlers } from './socket/registerHandlers.js';

export async function createAppServer() {
  await dbRepo.init();

  const app = express();
  app.get('/', (_req, res) => {
    res.json({
      status: 'online',
      message: 'ABHI CITY server is running!',
    });
  });

  const httpServer = http.createServer(app);

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(
    cors({
      origin: env.clientUrl,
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

  app.use('/api/auth', authRoutes);
  app.use('/api', gameDataRoutes);
  app.use('/api', profileRoutes);

  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  registerSocketHandlers(io);

  return { app, httpServer, io };
}

if (process.argv[1] && (process.argv[1].endsWith('index.ts') || process.argv[1].endsWith('index.js'))) {
  createAppServer()
    .then(({ httpServer }) => {
      httpServer.listen(env.port, () => {
        console.log(`🚀 ABHI CITY Server listening on http://localhost:${env.port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start ABHI CITY server:', err);
      process.exit(1);
    });
}
