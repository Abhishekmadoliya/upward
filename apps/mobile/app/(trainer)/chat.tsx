import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MessageSquarePlus, Search, MessageSquare } from 'lucide-react-native';
import type { ClientProfile, Conversation } from '@fitpro/shared-types';
import { Screen, Card, Input, Avatar, EmptyState, SheetModal } from '../../src/components/ui';
import { forestTheme, tabularNums } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';

function formatShortTime(iso?: string): string {
  if (!iso) return '';
  try {
    const dt = new Date(iso);
    const now = new Date();
    if (dt.toDateString() === now.toDateString()) {
      return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return dt.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export default function TrainerChatInboxScreen() {
  const router = useRouter();
  const api = useMobileApiClient();
  const currentUser = useAppStore((s) => s.currentUser);
  const showToast = useAppStore((s) => s.showToast);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [query, setQuery] = useState('');

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [roster, setRoster] = useState<ClientProfile[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);

  const currentUserId = currentUser ? String((currentUser as any)._id || currentUser.id || '') : '';

  const loadInbox = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await api.getConversations();
        setConversations(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [api, showToast]
  );

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const openRosterModal = async () => {
    setNewChatOpen(true);
    setLoadingRoster(true);
    try {
      const res = await api.getClients();
      setRoster(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoadingRoster(false);
    }
  };

  const startConversation = async (client: ClientProfile) => {
    // Remember: /trainers/clients populates userId ({ _id, name, email, phone, avatarUrl })
    const rawUser = client.userId as any;
    const otherUserId =
      rawUser && typeof rawUser === 'object'
        ? String(rawUser._id || rawUser.id || '')
        : String(rawUser || '');
    const clientName =
      (rawUser && typeof rawUser === 'object' ? rawUser.name : null) ||
      client.user?.name ||
      'Client';

    if (!otherUserId) {
      showToast('This managed client does not have a login account yet.', 'info');
      return;
    }

    setStartingId(otherUserId);
    try {
      const res = await api.ensureConversation(otherUserId);
      setNewChatOpen(false);
      router.push(
        `/(trainer-stack)/chat-thread?conversationId=${encodeURIComponent(res.data.id)}&name=${encodeURIComponent(clientName)}`
      );
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setStartingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        (c.participant?.name || '').toLowerCase().includes(q) ||
        (c.lastMessageText || '').toLowerCase().includes(q)
    );
  }, [conversations, query]);

  return (
    <Screen theme={forestTheme} refreshing={refreshing} onRefresh={() => loadInbox(true)}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.eyebrow}>MESSAGES</Text>
          <Text style={styles.title}>Client Inbox</Text>
        </View>
        <TouchableOpacity onPress={openRosterModal} style={styles.newBtn}>
          <MessageSquarePlus size={19} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <Input
        placeholder="Search client or message..."
        value={query}
        onChangeText={setQuery}
        left={<Search size={17} color={forestTheme.inkMuted} />}
        theme={forestTheme}
      />

      {loading ? (
        <ActivityIndicator size="large" color={forestTheme.primary} style={{ marginTop: 32 }} />
      ) : filtered.length === 0 ? (
        <Card theme={forestTheme}>
          <EmptyState
            icon={<MessageSquare size={24} color={forestTheme.primary} />}
            title="No conversations yet"
            description="Start a live chat with any active client to send voice notes, form-check feedback, and plan cards."
            actionLabel="New Chat"
            onAction={openRosterModal}
            theme={forestTheme}
          />
        </Card>
      ) : (
        <View style={{ gap: 8 }}>
          {filtered.map((conv) => {
            const unread =
              conv.trainerId === currentUserId
                ? conv.unreadCountTrainer || 0
                : conv.unreadCountClient || 0;
            const name = conv.participant?.name || 'Client';
            return (
              <Card
                key={conv.id}
                theme={forestTheme}
                style={styles.convRow}
                onPress={() =>
                  router.push(
                    `/(trainer-stack)/chat-thread?conversationId=${encodeURIComponent(conv.id)}&name=${encodeURIComponent(name)}`
                  )
                }
              >
                <Avatar name={name} size={44} theme={forestTheme} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: forestTheme.ink }} numberOfLines={1}>
                      {name}
                    </Text>
                    <Text style={[{ fontSize: 11, color: forestTheme.inkMuted, fontWeight: '600' }, tabularNums]}>
                      {formatShortTime(conv.lastMessageAt)}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 }}>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12.5,
                        color: unread > 0 ? forestTheme.ink : forestTheme.inkMuted,
                        fontWeight: unread > 0 ? '700' : '500',
                        paddingRight: 8,
                      }}
                      numberOfLines={1}
                    >
                      {conv.lastMessageText || 'Tap to send a message'}
                    </Text>
                    {unread > 0 ? (
                      <View style={styles.unreadPill}>
                        <Text style={styles.unreadText}>{unread > 99 ? '99+' : unread}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      <SheetModal
        visible={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        title="Start new conversation"
        subtitle="Select a client from your roster"
        theme={forestTheme}
      >
        {loadingRoster ? (
          <ActivityIndicator size="large" color={forestTheme.primary} style={{ marginVertical: 24 }} />
        ) : roster.length === 0 ? (
          <Text style={{ fontSize: 13, color: forestTheme.inkMuted, textAlign: 'center', marginVertical: 20 }}>
            No clients on your roster yet.
          </Text>
        ) : (
          <View style={{ gap: 8 }}>
            {roster.map((c) => {
              const rawUser = c.userId as any;
              const uid = rawUser && typeof rawUser === 'object' ? String(rawUser._id || rawUser.id || '') : '';
              const name = (rawUser && typeof rawUser === 'object' ? rawUser.name : null) || c.user?.name || 'Client';
              const sub = (rawUser && typeof rawUser === 'object' ? rawUser.email || rawUser.phone : null) || c.goal || '';
              return (
                <TouchableOpacity
                  key={c.id || (c as any)._id || uid}
                  onPress={() => startConversation(c)}
                  disabled={Boolean(startingId)}
                  style={styles.rosterRow}
                >
                  <Avatar name={name} size={38} theme={forestTheme} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14.5, fontWeight: '700', color: forestTheme.ink }}>{name}</Text>
                    {sub ? <Text style={{ fontSize: 12, color: forestTheme.inkMuted }}>{sub}</Text> : null}
                  </View>
                  {startingId === uid ? <ActivityIndicator size="small" color={forestTheme.primary} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </SheetModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 14 },
  eyebrow: { fontSize: 11, fontWeight: '800', color: '#0D8075', letterSpacing: 1 },
  title: { fontSize: 24, fontWeight: '800', color: '#10251F', marginTop: 2, letterSpacing: -0.4 },
  newBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#0D8075', alignItems: 'center', justifyContent: 'center' },
  convRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 },
  unreadPill: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#0D8075', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  unreadText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  rosterRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#DCE3E0', backgroundColor: '#FFFFFF' },
});
