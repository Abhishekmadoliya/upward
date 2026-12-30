import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load apps/api/.env first (if present), then fall back to monorepo root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

export const env = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/fitpro',
  clerkSecretKey: process.env.CLERK_SECRET_KEY || '',
  clerkPublishableKey: process.env.CLERK_PUBLISHABLE_KEY || '',
  clerkWebhookSecret: process.env.CLERK_WEBHOOK_SECRET || '',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  trainerWebUrl: process.env.TRAINER_WEB_URL || 'http://localhost:3001',
  rootDomain: (process.env.ROOT_DOMAIN || 'fitpro.com').toLowerCase(),
  revalidationSecret: process.env.REVALIDATION_SECRET || '',
  adminUrl: process.env.ADMIN_URL || 'http://localhost:5173',
  mobileUrl: process.env.MOBILE_URL || 'exp://localhost:8081',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  cloudinaryUploadFolder: process.env.CLOUDINARY_UPLOAD_FOLDER || 'fitpro/workout-videos',
  ablyApiKey: process.env.ABLY_API_KEY || '',
} as const;

export function validateEnv(): void {
  const missing: string[] = [];
  if (!env.mongoUri) missing.push('MONGODB_URI');
  if (!env.clerkSecretKey) missing.push('CLERK_SECRET_KEY');

  if (missing.length > 0) {
    const message = `Missing required environment variables: ${missing.join(', ')}`;
    if (env.nodeEnv === 'production') {
      throw new Error(message);
    }
    console.warn(`[env] Warning: ${message}`);
  }
}
