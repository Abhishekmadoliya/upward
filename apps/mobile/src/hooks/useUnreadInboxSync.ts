import { useEffect } from 'react';
import { createClient, type PubSubClient, type RealtimeChannel } from '@ably/pubsub-device';
import { useMobileApiClient } from '../lib/api';
import { useAppStore } from '../store/useAppStore';

/**
 * Lightweight background listener mounted inside Client & Trainer tab layouts
 * so the Messages unread badge updates instantaneously while browsing other tabs.
 */
export function useUnreadInboxSync() {
  const api = useMobileApiClient();
  const currentUser = useAppStore((s) => s.currentUser);
  const setUnreadChatCount = useAppStore((s) => s.setUnreadChatCount);
  const userId = currentUser ? String((currentUser as any)._id || currentUser.id || '') : '';

  useEffect(() => {
    let cancelled = false;
    let client: PubSubClient | null = null;
    let userChannel: RealtimeChannel | null = null;

    const refreshUnread = () => {
      api
        .getUnreadMessagesCount()
        .then((res) => {
          if (!cancelled) setUnreadChatCount(res.data?.unreadCount || 0);
        })
        .catch(() => {});
    };

    refreshUnread();

    if (!userId) return;

    (async () => {
      try {
        const res = await api.getChatRealtimeToken();
        if (cancelled || !res.data?.configured || !res.data?.tokenRequest) return;

        client = createClient({
          clientId: userId,
          authCallback: async (_params, callback) => {
            try {
              const tokenRes = await api.getChatRealtimeToken();
              if (!tokenRes.data?.tokenRequest) {
                callback('Not configured', null);
                return;
              }
              callback(null, tokenRes.data.tokenRequest as any);
            } catch (err: any) {
              callback(err?.message || 'Auth failed', null);
            }
          },
        });

        userChannel = client.channels.get(`user:${userId}`);
        await userChannel.subscribe('inbox:update', () => {
          if (!cancelled) refreshUnread();
        });
      } catch {
        // non-fatal background sync
      }
    })();

    return () => {
      cancelled = true;
      try {
        userChannel?.unsubscribe();
        client?.close();
      } catch {
        // ignore
      }
    };
  }, [api, userId, setUnreadChatCount]);
}
