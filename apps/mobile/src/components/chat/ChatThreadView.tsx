import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, ClipboardList, Send, Wifi, WifiOff } from 'lucide-react-native';
import { ChatMessageType } from '@fitpro/constants';
import { emeraldTheme, forestTheme, shadowCard } from '../../theme/tokens';
import { Avatar } from '../ui';
import { PulseView, TypingDots } from '../ui/Motion';
import { VectorChatArt } from '../visuals/VectorArt';
import { extractErrorMessage, useMobileApiClient } from '../../lib/api';
import { useAppStore } from '../../store/useAppStore';
import { useMobileRealtimeChat } from '../../hooks/useMobileRealtimeChat';
import { ChatMessageBubble } from './ChatMessageBubble';
import { ChatMediaPicker } from './ChatMediaPicker';
import { VoiceNoteRecorder } from './VoiceNoteRecorder';
import { SharePlanSheet } from './SharePlanSheet';

const URL_MATCH_REGEX = /(https?:\/\/[^\s]+)/i;

export function ChatThreadView({
  variant,
  currentUserId,
  conversationId,
  participantName,
  onBack,
  bottomInsetForTabBar = 0,
  onKeyboardVisibleChange,
  onInboxEvent,
}: {
  variant: 'client' | 'trainer';
  currentUserId: string;
  conversationId: string;
  participantName: string;
  onBack?: () => void;
  bottomInsetForTabBar?: number;
  onKeyboardVisibleChange?: (visible: boolean) => void;
  onInboxEvent?: (event: any) => void;
}) {
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);
  const theme = variant === 'client' ? emeraldTheme : forestTheme;
  const isTrainer = variant === 'trainer';

  const {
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
  } = useMobileRealtimeChat({
    currentUserId,
    activeConversationId: conversationId,
    onInboxEvent,
  });

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [sharePlanOpen, setSharePlanOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEv, () => {
      setKeyboardOpen(true);
      onKeyboardVisibleChange?.(true);
    });
    const s2 = Keyboard.addListener(hideEv, () => {
      setKeyboardOpen(false);
      onKeyboardVisibleChange?.(false);
    });
    return () => {
      s1.remove();
      s2.remove();
    };
  }, [onKeyboardVisibleChange]);

  const someoneTyping = Object.entries(typingUserIds).some(
    ([uid, val]) => uid !== currentUserId && val
  );
  const otherOnline = Object.entries(onlineUserIds).some(
    ([uid, val]) => uid !== currentUserId && val
  );

  // Scroll to bottom smoothly when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      const t = setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 90);
      return () => clearTimeout(t);
    }
  }, [messages.length]);

  const handleSendText = async () => {
    const clean = draft.trim();
    if (!clean || sending) return;
    setSending(true);
    setDraft('');
    notifyTyping(false);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const urlMatch = clean.match(URL_MATCH_REGEX);
      let linkPreview: any = undefined;
      if (urlMatch?.[1]) {
        try {
          const lp = await api.fetchChatLinkPreview(urlMatch[1]);
          if (lp.data?.url) linkPreview = lp.data;
        } catch {
          // non-fatal link preview miss
        }
      }

      await sendMessage({
        messageType: linkPreview ? ChatMessageType.LINK : ChatMessageType.TEXT,
        text: clean,
        ...(linkPreview ? { linkPreview } : {}),
      });
    } catch (err) {
      showToast(extractErrorMessage(err, 'Message failed to send.'), 'error');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (messageId: string) => {
    try {
      await deleteMessage(messageId);
      showToast('Message deleted');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not delete message.'), 'error');
    }
  };

  const composerBottomPad = keyboardOpen ? 10 : Math.max(bottomInsetForTabBar, 12);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
    >
      {/* Header */}
      <View style={[styles.headerOuter, { paddingHorizontal: variant === 'client' ? 14 : 12 }]}>
        <View
          style={[
            styles.headerCard,
            shadowCard as ViewStyle,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: variant === 'client' ? 24 : 12,
            },
          ]}
        >
          {onBack ? (
            <TouchableOpacity onPress={onBack} style={[styles.hdrIconBtn, { backgroundColor: theme.bg, marginLeft: 0, marginRight: 8 }]}>
              <ArrowLeft size={18} color={theme.ink} />
            </TouchableOpacity>
          ) : null}

          <View style={{ position: 'relative' }}>
            <Avatar name={participantName} size={40} theme={theme} />
            {otherOnline ? (
              <PulseView
                style={[styles.onlineDot, { backgroundColor: theme.primary }]}
                minOpacity={0.55}
                duration={1100}
              />
            ) : null}
          </View>

          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={[styles.hdrName, { color: theme.ink }]} numberOfLines={1}>
              {participantName}
            </Text>
            {someoneTyping ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.primaryDark }}>
                  typing
                </Text>
                <TypingDots color={theme.primary} />
              </View>
            ) : (
              <Text style={{ fontSize: 11.5, fontWeight: '600', color: otherOnline ? theme.primaryDark : theme.inkMuted }}>
                {otherOnline
                  ? 'Online'
                  : realtimeReady
                    ? 'Connected · Live'
                    : realtimeEnabled
                      ? 'Connecting...'
                      : 'Standard sync'}
              </Text>
            )}
          </View>

          <View style={[styles.connPill, { backgroundColor: realtimeReady ? theme.primarySoft : theme.surfaceMuted }]}>
            {realtimeReady ? (
              <Wifi size={13} color={theme.primaryDark} />
            ) : (
              <WifiOff size={13} color={theme.inkMuted} />
            )}
          </View>
        </View>
      </View>

      {/* Messages List */}
      {loadingMessages ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : messages.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 }}>
          <VectorChatArt size={88} />
          <Text style={{ fontSize: 17, fontWeight: '800', color: theme.ink, marginTop: 12 }}>
            Say hello to {participantName.split(/\s+/)[0]}
          </Text>
          <Text style={{ fontSize: 13, color: theme.inkMuted, textAlign: 'center', marginTop: 5, lineHeight: 19 }}>
            Send a text, voice note, meal photo, or form-check video to kick off coaching.
          </Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14 }}
          ListHeaderComponent={
            hasMore ? (
              <TouchableOpacity
                onPress={loadMore}
                disabled={loadingMore}
                style={[styles.loadMoreBtn, { borderColor: theme.border, backgroundColor: theme.surface }]}
              >
                {loadingMore ? (
                  <ActivityIndicator size="small" color={theme.primary} />
                ) : (
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.inkSecondary }}>
                    Load older messages
                  </Text>
                )}
              </TouchableOpacity>
            ) : undefined
          }
          renderItem={({ item }) => (
            <ChatMessageBubble
              message={item}
              isMine={item.senderId === currentUserId}
              variant={variant}
              onDelete={handleDelete}
            />
          )}
        />
      )}

      {/* Composer */}
      <View style={{ paddingHorizontal: 12, paddingTop: 6, paddingBottom: composerBottomPad }}>
        <View
          style={[
            styles.composer,
            shadowCard as ViewStyle,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: variant === 'client' ? 999 : 14,
            },
          ]}
        >
          {!recording ? (
            <>
              <ChatMediaPicker
                conversationId={conversationId}
                variant={variant}
                onUploaded={async (media) => {
                  await sendMessage({
                    messageType: media.kind === 'video' ? ChatMessageType.VIDEO : ChatMessageType.IMAGE,
                    attachmentUrl: media.attachmentUrl,
                    thumbnailUrl: media.thumbnailUrl,
                    mimeType: media.mimeType,
                    durationSec: media.durationSec,
                    fileSizeBytes: media.fileSizeBytes,
                  });
                }}
              />
              <TouchableOpacity
                onPress={() => setSharePlanOpen(true)}
                style={styles.hdrIconBtn}
                accessibilityLabel="Share workout or diet plan"
              >
                <ClipboardList size={18} color={theme.primary} />
              </TouchableOpacity>
            </>
          ) : null}

          <VoiceNoteRecorder
            conversationId={conversationId}
            variant={variant}
            onRecordingStateChange={setRecording}
            onUploaded={async (voice) => {
              await sendMessage({
                messageType: ChatMessageType.VOICE,
                attachmentUrl: voice.attachmentUrl,
                mimeType: voice.mimeType,
                durationSec: voice.durationSec,
                fileSizeBytes: voice.fileSizeBytes,
              });
            }}
          />

          {!recording ? (
            <>
              <TextInput
                placeholder={isTrainer ? 'Reply to client...' : 'Message coach...'}
                placeholderTextColor="#94A3B8"
                value={draft}
                onChangeText={(txt) => {
                  setDraft(txt);
                  if (txt.trim()) notifyTyping(true);
                }}
                multiline
                maxLength={4000}
                style={[styles.input, { color: theme.ink }]}
              />
              <TouchableOpacity
                onPress={handleSendText}
                disabled={!draft.trim() || sending}
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: theme.primary,
                    opacity: draft.trim() ? 1 : 0.45,
                  },
                ]}
              >
                <Send size={15} color="#FFFFFF" />
              </TouchableOpacity>
            </>
          ) : null}
        </View>
      </View>

      <SharePlanSheet
        visible={sharePlanOpen}
        variant={variant}
        onClose={() => setSharePlanOpen(false)}
        onSelect={async (planAttachment) => {
          await sendMessage({
            messageType: ChatMessageType.PLAN,
            planAttachment,
          });
          showToast(
            isTrainer && planAttachment.assignToClient
              ? 'Plan shared & assigned!'
              : 'Plan card shared!'
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  headerOuter: { paddingTop: 6, paddingBottom: 4 },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  hdrName: { fontSize: 15.5, fontWeight: '800' },
  hdrIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreBtn: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 12,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 2,
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '500',
    paddingVertical: 7,
    paddingHorizontal: 6,
    maxHeight: 110,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
