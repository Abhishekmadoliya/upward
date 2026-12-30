'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient, type PubSubClient, type RealtimeChannel } from '@ably/pubsub-device';
import { ChatMessageStatus, ChatMessageType } from '@fitpro/constants';
import type { Conversation, Message } from '@fitpro/shared-types';
import { useApiClient } from '@/hooks/useApiClient';

export interface LocalMessage extends Message {
  _localState?: 'sending' | 'failed';
}

interface UseRealtimeChatOptions {
  currentUserId: string | null;
  activeConversationId: string | null;
  onInboxEvent?: (event: {
    conversationId: string;
    lastMessageText?: string;
    lastMessageType?: ChatMessageType;
    lastMessageAt?: string;
    unreadCountTrainer?: number;
    unreadCountClient?: number;
    senderId?: string;
  }) => void;
}

export function useRealtimeChat({
  currentUserId,
  activeConversationId,
  onInboxEvent,
}: UseRealtimeChatOptions) {
  const api = useApiClient();
  const [realtimeReady, setRealtimeReady] = useState(false);
  const [realtimeEnabled, setRealtimeEnabled] = useState(false);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [typingUserIds, setTypingUserIds] = useState<Record<string, boolean>>({});
  const [onlineUserIds, setOnlineUserIds] = useState<Record<string, boolean>>({});

  const ablyRef = useRef<PubSubClient | null>(null);
  const authorizedConvIdsRef = useRef<Set<string>>(new Set());
  const activeChannelRef = useRef<RealtimeChannel | null>(null);
  const typingTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const lastTypingSentRef = useRef(0);
  const onInboxEventRef = useRef(onInboxEvent);
  onInboxEventRef.current = onInboxEvent;

  // Connect Ably device client (MAU v3) once currentUserId is known
  useEffect(() => {
    if (!currentUserId) return;
    let cancelled = false;
    let client: PubSubClient | null = null;
    let userChannel: RealtimeChannel | null = null;

    async function init() {
      try {
        const res = await api.getChatRealtimeToken();
        if (cancelled) return;
        if (!res.data?.configured || !res.data?.tokenRequest) {
          setRealtimeEnabled(false);
          setRealtimeReady(false);
          return;
        }

        authorizedConvIdsRef.current = new Set(res.data.conversationIds || []);

        client = createClient({
          clientId: currentUserId!,
          authCallback: async (_params, callback) => {
            try {
              const tokenRes = await api.getChatRealtimeToken();
              if (!tokenRes.data?.tokenRequest) {
                callback('Realtime not configured', null);
                return;
              }
              authorizedConvIdsRef.current = new Set(tokenRes.data.conversationIds || []);
              callback(null, tokenRes.data.tokenRequest as any);
            } catch (err: any) {
              callback(err?.message || 'Auth failed', null);
            }
          },
        });

        ablyRef.current = client;
        setRealtimeEnabled(true);

        client.connection.on('connected', () => {
          if (!cancelled) setRealtimeReady(true);
        });
        client.connection.on('disconnected', () => {
          if (!cancelled) setRealtimeReady(false);
        });
        client.connection.on('failed', () => {
          if (!cancelled) setRealtimeReady(false);
        });

        userChannel = client.channels.get(`user:${currentUserId}`);
        await userChannel.subscribe('inbox:update', (msg) => {
          if (msg.data) {
            onInboxEventRef.current?.(msg.data as any);
          }
        });
      } catch (err) {
        console.warn('[chat] Ably init failed, falling back to HTTP:', err);
        if (!cancelled) {
          setRealtimeEnabled(false);
          setRealtimeReady(false);
        }
      }
    }

    void init();

    return () => {
      cancelled = true;
      try {
        userChannel?.unsubscribe();
        client?.close();
      } catch {
        // ignore close errors on unmount
      }
      ablyRef.current = null;
      authorizedConvIdsRef.current = new Set();
      setRealtimeReady(false);
    };
  }, [currentUserId, api]);

  // Fetch initial history whenever activeConversationId changes
  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      setHasMore(false);
      setNextCursor(null);
      return;
    }

    let cancelled = false;
    setLoadingMessages(true);
    setTypingUserIds({});

    api
      .getMessages(activeConversationId, { limit: 35 })
      .then((res) => {
        if (cancelled) return;
        setMessages(res.data.items || []);
        setHasMore(Boolean(res.data.hasMore));
        setNextCursor(res.data.nextCursor || null);
        void api.markConversationRead(activeConversationId).catch(() => {});
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeConversationId, api]);

  // Subscribe to active conversation Ably channel (messages, read, deleted, typing, presence)
  // Automatically upgrades Ably token if activeConversationId is newly created mid-session!
  useEffect(() => {
    const client = ablyRef.current;
    if (!client || !realtimeEnabled || !activeConversationId || !currentUserId) return;

    let cancelled = false;
    const channel = client.channels.get(`chat:${activeConversationId}`);

    const handleNewMessage = (evt: any) => {
      const incoming = evt.data as Message;
      if (!incoming?.id) return;

      setMessages((prev) => {
        const existingIdx = prev.findIndex(
          (m) =>
            m.id === incoming.id ||
            (incoming.clientTempId && m.clientTempId === incoming.clientTempId)
        );
        if (existingIdx !== -1) {
          const next = [...prev];
          next[existingIdx] = incoming;
          return next;
        }
        return [...prev, incoming];
      });

      if (incoming.senderId) {
        setTypingUserIds((prev) => ({ ...prev, [incoming.senderId]: false }));
      }

      if (incoming.senderId !== currentUserId) {
        void api.markConversationRead(activeConversationId).catch(() => {});
      }
    };

    const handleRead = (evt: any) => {
      const data = evt.data as { readerId: string; readAt: string };
      if (!data?.readAt || data.readerId === currentUserId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.senderId === currentUserId && !m.readAt ? { ...m, readAt: data.readAt } : m
        )
      );
    };

    const handleDeleted = (evt: any) => {
      const deleted = evt.data as Message;
      if (!deleted?.id) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === deleted.id
            ? {
                ...m,
                status: ChatMessageStatus.DELETED,
                text: '',
                attachmentUrl: undefined,
                thumbnailUrl: undefined,
                linkPreview: undefined,
                planAttachment: undefined,
                deletedAt: deleted.deletedAt || new Date().toISOString(),
              }
            : m
        )
      );
    };

    const handleTyping = (evt: any) => {
      const data = evt.data as { userId: string; isTyping: boolean };
      if (!data?.userId || data.userId === currentUserId) return;
      setTypingUserIds((prev) => ({ ...prev, [data.userId]: Boolean(data.isTyping) }));
      if (typingTimersRef.current[data.userId]) {
        clearTimeout(typingTimersRef.current[data.userId]);
      }
      if (data.isTyping) {
        typingTimersRef.current[data.userId] = setTimeout(() => {
          setTypingUserIds((prev) => ({ ...prev, [data.userId]: false }));
        }, 3000);
      }
    };

    const syncPresence = async () => {
      try {
        const members = await channel.presence.get();
        const nextMap: Record<string, boolean> = {};
        for (const m of members) {
          if (m.clientId) nextMap[m.clientId] = true;
        }
        if (!cancelled) setOnlineUserIds(nextMap);
      } catch {
        // ignore if presence check fails transiently
      }
    };

    async function attachAndSubscribe() {
      try {
        // Refresh token if this conversation was created after the initial Ably connection
        if (!authorizedConvIdsRef.current.has(activeConversationId!)) {
          await client!.auth.authorize();
        }
        if (cancelled) return;

        try {
          await channel.attach();
        } catch (err: any) {
          // If capability denied (e.g. stale token), refresh once and retry
          if (err?.code === 40160 || err?.statusCode === 403) {
            await client!.auth.authorize();
            if (cancelled) return;
            await channel.attach();
          } else {
            throw err;
          }
        }
        if (cancelled) return;

        activeChannelRef.current = channel;
        await channel.subscribe('message:new', handleNewMessage);
        await channel.subscribe('message:read', handleRead);
        await channel.subscribe('message:deleted', handleDeleted);
        await channel.subscribe('typing', handleTyping);
        await channel.presence.subscribe(() => {
          void syncPresence();
        });
        await channel.presence.enter({ online: true }).catch(() => {});
        await syncPresence();
      } catch (err) {
        console.warn('[chat] Failed to attach realtime channel:', err);
      }
    }

    void attachAndSubscribe();

    return () => {
      cancelled = true;
      try {
        void channel.presence.leave().catch(() => {});
        channel.unsubscribe('message:new', handleNewMessage);
        channel.unsubscribe('message:read', handleRead);
        channel.unsubscribe('message:deleted', handleDeleted);
        channel.unsubscribe('typing', handleTyping);
        channel.presence.unsubscribe();
      } catch {
        // ignore
      }
      if (activeChannelRef.current === channel) {
        activeChannelRef.current = null;
      }
    };
  }, [activeConversationId, currentUserId, realtimeEnabled, realtimeReady, api]);

  // Load older messages (pagination)
  const loadMore = useCallback(async () => {
    if (!activeConversationId || !hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await api.getMessages(activeConversationId, {
        before: nextCursor,
        limit: 30,
      });
      setMessages((prev) => [...(res.data.items || []), ...prev]);
      setHasMore(Boolean(res.data.hasMore));
      setNextCursor(res.data.nextCursor || null);
    } finally {
      setLoadingMore(false);
    }
  }, [activeConversationId, hasMore, nextCursor, loadingMore, api]);

  // Send message with optimistic UI
  const sendMessage = useCallback(
    async (payload: {
      messageType: ChatMessageType;
      text?: string;
      attachmentUrl?: string;
      thumbnailUrl?: string;
      mimeType?: string;
      durationSec?: number;
      fileSizeBytes?: number;
      linkPreview?: Message['linkPreview'];
      planAttachment?: { planType: 'workout' | 'diet'; planId: string; assignToClient?: boolean };
    }) => {
      if (!activeConversationId || !currentUserId) return null;

      const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const optimistic: LocalMessage = {
        id: tempId,
        conversationId: activeConversationId,
        senderId: currentUserId,
        messageType: payload.messageType,
        status: ChatMessageStatus.ACTIVE,
        text: payload.text || '',
        attachmentUrl: payload.attachmentUrl,
        thumbnailUrl: payload.thumbnailUrl,
        mimeType: payload.mimeType,
        durationSec: payload.durationSec,
        fileSizeBytes: payload.fileSizeBytes,
        linkPreview: payload.linkPreview,
        planAttachment: payload.planAttachment
          ? {
              planType: payload.planAttachment.planType,
              planId: payload.planAttachment.planId,
              title: 'Sharing plan...',
              summary: '',
            }
          : undefined,
        clientTempId: tempId,
        createdAt: new Date().toISOString(),
        readAt: null,
        _localState: 'sending',
      };

      setMessages((prev) => [...prev, optimistic]);

      try {
        const res = await api.sendChatMessage(activeConversationId, {
          ...payload,
          clientTempId: tempId,
        });
        const saved = res.data;
        setMessages((prev) => {
          const exists = prev.some((m) => m.id === saved.id);
          if (exists) {
            return prev.filter((m) => m.id !== tempId);
          }
          return prev.map((m) => (m.id === tempId ? saved : m));
        });
        return saved;
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, _localState: 'failed' } : m))
        );
        throw err;
      }
    },
    [activeConversationId, currentUserId, api]
  );

  // Soft-delete own message
  const deleteMessage = useCallback(
    async (messageId: string) => {
      const res = await api.deleteChatMessage(messageId);
      const updated = res.data;
      setMessages((prev) => prev.map((m) => (m.id === messageId ? updated : m)));
      return updated;
    },
    [api]
  );

  // Transient typing indicator (throttled every 1.0s)
  const notifyTyping = useCallback(
    (isTyping: boolean) => {
      const ch = activeChannelRef.current;
      if (!ch || !currentUserId) return;
      const now = Date.now();
      if (isTyping && now - lastTypingSentRef.current < 1000) return;
      lastTypingSentRef.current = now;
      void ch.publish('typing', { userId: currentUserId, isTyping }).catch(() => {});
    },
    [currentUserId]
  );

  return {
    realtimeReady,
    realtimeEnabled,
    messages,
    loadingMessages,
    hasMore,
    loadingMore,
    loadMore,
    typingUserIds,
    onlineUserIds,
    sendMessage,
    deleteMessage,
    notifyTyping,
  };
}

export function getUnreadForRole(conv: Conversation, currentUserId: string | null): number {
  if (!currentUserId) return 0;
  return conv.trainerId === currentUserId
    ? conv.unreadCountTrainer || 0
    : conv.unreadCountClient || 0;
}
