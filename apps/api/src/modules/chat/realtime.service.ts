import { createHttpClient, type PubSubHttpClient } from '@ably/pubsub-server';
import { env } from '../../config/env.js';

let ablyHttp: PubSubHttpClient | null = null;

export function isRealtimeConfigured(): boolean {
  return Boolean(env.ablyApiKey && env.ablyApiKey.includes(':'));
}

function getClient(): PubSubHttpClient | null {
  if (!isRealtimeConfigured()) return null;
  if (!ablyHttp) {
    ablyHttp = createHttpClient({ key: env.ablyApiKey });
  }
  return ablyHttp;
}

export async function createScopedTokenRequest(
  userId: string,
  conversationIds: string[]
): Promise<Record<string, unknown> | null> {
  const client = getClient();
  if (!client) return null;

  const capability: Record<string, string[]> = {
    [`user:${userId}`]: ['subscribe'],
  };

  for (const convId of conversationIds) {
    capability[`chat:${convId}`] = ['subscribe', 'publish', 'presence'];
  }

  const tokenRequest = await client.auth.createTokenRequest({
    clientId: userId,
    capability: capability as any,
    ttl: 60 * 60 * 1000, // 1 hour in ms
  });

  return tokenRequest as unknown as Record<string, unknown>;
}

export async function publishChatEvent(
  conversationId: string,
  eventName: string,
  payload: unknown
): Promise<void> {
  const client = getClient();
  if (!client) return;

  try {
    await client.channels.get(`chat:${conversationId}`).publish(eventName, payload);
  } catch (err) {
    console.warn(`[ably] Failed to publish ${eventName} on chat:${conversationId}`, err);
  }
}

export async function publishUserEvent(
  userId: string,
  eventName: string,
  payload: unknown
): Promise<void> {
  const client = getClient();
  if (!client) return;

  try {
    await client.channels.get(`user:${userId}`).publish(eventName, payload);
  } catch (err) {
    console.warn(`[ably] Failed to publish ${eventName} on user:${userId}`, err);
  }
}
