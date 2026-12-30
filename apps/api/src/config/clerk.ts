import { createClerkClient } from '@clerk/backend';
import { env } from './env.js';

export const clerkClient = createClerkClient({
  secretKey: env.clerkSecretKey,
  ...(env.clerkPublishableKey ? { publishableKey: env.clerkPublishableKey } : {}),
});
