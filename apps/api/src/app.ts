import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { webhooksRouter } from './modules/webhooks/webhooks.routes.js';
import { trainerRouter } from './modules/trainers/trainer.routes.js';
import { clientsRouter } from './modules/clients/client.routes.js';
import { invitesRouter } from './modules/invites/invite.routes.js';
import { workoutsRouter } from './modules/workouts/workout.routes.js';
import { dietsRouter } from './modules/diets/diet.routes.js';
import { progressRouter } from './modules/progress/progress.routes.js';
import { chatRouter } from './modules/chat/chat.routes.js';
import { goalsRouter } from './modules/goals/goal.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { errorHandler } from './middleware/error.middleware.js';

export const app = express();

const escapedRootDomain = env.rootDomain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const subdomainOriginPattern = new RegExp(`^https://[a-z0-9-]+\\.${escapedRootDomain}$`, 'i');
const allowedProdOrigins = new Set(
  [env.clientUrl, env.adminUrl, env.trainerWebUrl, env.mobileUrl].filter(Boolean)
);

// Global Middlewares
app.use(
  cors({
    origin:
      env.nodeEnv === 'production'
        ? (origin, callback) => {
            if (!origin || allowedProdOrigins.has(origin) || subdomainOriginPattern.test(origin)) {
              callback(null, true);
              return;
            }
            callback(new Error('Origin not allowed by CORS'));
          }
        : true,
    credentials: true,
  })
);

// Webhooks must receive raw body before express.json() for Svix signature verification
app.use('/api/v1/webhooks', express.raw({ type: 'application/json' }), webhooksRouter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/health', (_req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'ok' : 'degraded',
    db: dbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// Modular API Routes (/api/v1)
const apiRouter = express.Router();
apiRouter.use('/', authRouter);
apiRouter.use('/trainers', trainerRouter);
apiRouter.use('/clients', clientsRouter);
apiRouter.use('/invites', invitesRouter);
apiRouter.use('/workouts', workoutsRouter);
apiRouter.use('/diets', dietsRouter);
apiRouter.use('/progress', progressRouter);
apiRouter.use('/chat', chatRouter);
apiRouter.use('/goals', goalsRouter);
apiRouter.use('/admin', adminRouter);

app.use('/api/v1', apiRouter);

// Centralized Error Handler
app.use(errorHandler);
