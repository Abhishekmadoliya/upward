import { app } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env, validateEnv } from './config/env.js';

async function startServer(): Promise<void> {
  validateEnv();
  await connectDB();

  const server = app.listen(env.port, () => {
    console.log(`FitPro Express API running on http://localhost:${env.port}/api/v1`);
  });

  const shutdown = async (signal: string) => {
    console.log(`${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
