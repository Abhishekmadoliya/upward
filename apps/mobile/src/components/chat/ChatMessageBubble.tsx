import React, { useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  ArrowRight,
  Ban,
  Check,
  CheckCheck,
  Clock,
  Dumbbell,
  Link2,
  Play,
  Utensils,
  X,
} from 'lucide-react-native';
import { ChatMessageStatus, ChatMessageType } from '@fitpro/constants';
import { emeraldTheme, forestTheme, shadowCard, tabularNums } from '../../theme/tokens';
import type { LocalMessage } from '../../hooks/useMobileRealtimeChat';
import { formatSeconds } from '../../lib/date';
import { VoiceNotePlayer } from './VoiceNotePlayer';

const URL_SPLIT_REGEX = /(https?:\/\/[^\s]+)/gi;

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function VideoPlayerModal({
  uri,
  visible,
  onClose,
}: {
  uri: string;
  visible: boolean;
  onClose: () => void;
}) {
  const player = useVideoPlayer(visible ? uri : null, (p) => {
    p.play();
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.lightbox}>
        <TouchableOpacity onPress={onClose} style={styles.lightboxClose}>
          <X size={22} color="#FFFFFF" />
        </TouchableOpacity>
        {visible ? (
          <VideoView
            player={player}
            style={styles.videoModal}
            nativeControls
            contentFit="contain"
          />
        ) : null}
      </View>
    </Modal>
  );
}

export function ChatMessageBubble({
  message,
  isMine,
  variant,
  onDelete,
}: {
  message: LocalMessage;
  isMine: boolean;
  variant: 'client' | 'trainer';
  onDelete?: (messageId: string) => void;
}) {
  const router = useRouter();
  const theme = variant === 'client' ? emeraldTheme : forestTheme;
  const [mediaOpen, setMediaOpen] = useState(false);

  const isDeleted = message.status === ChatMessageStatus.DELETED;

  const handleLongPress = () => {
    if (!isMine || isDeleted || message._localState || !onDelete) return;
    Alert.alert('Delete message?', 'This will replace your message with "This message was deleted" for both sides.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(message.id) },
    ]);
  };

  if (isDeleted) {
    return (
      <View style={[styles.row, { justifyContent: isMine ? 'flex-end' : 'flex-start' }]}>
        <View style={[styles.deletedPill, { borderColor: theme.borderStrong }]}>
          <Ban size={13} color={theme.inkMuted} />
          <Text style={[styles.deletedText, { color: theme.inkMuted }]}>This message was deleted</Text>
          <Text style={[styles.deletedTime, tabularNums, { color: theme.inkMuted }]}>
            {formatTime(message.createdAt)}
          </Text>
        </View>
      </View>
    );
  }

  const bubbleBg = isMine ? theme.primary : '#FFFFFF';
  const textColor = isMine ? '#FFFFFF' : theme.ink;
  const subColor = isMine ? 'rgba(255,255,255,0.82)' : theme.inkMuted;
  const radius = variant === 'client' ? 20 : 12;

  const plan = message.planAttachment;

  const renderText = (text: string) => {
    const parts = text.split(URL_SPLIT_REGEX);
    return (
      <Text style={[styles.msgText, { color: textColor }]}>
        {parts.map((part, idx) =>
          /^https?:\/\/[^\s]+$/i.test(part) ? (
            <Text
              key={idx}
              onPress={() => Linking.openURL(part).catch(() => {})}
              style={{ textDecorationLine: 'underline', color: isMine ? '#DCFCE7' : theme.accent }}
            >
              {part}
            </Text>
          ) : (
            part
          )
        )}
      </Text>
    );
  };

  return (
    <View style={[styles.row, { justifyContent: isMine ? 'flex-end' : 'flex-start' }]}>
      <Pressable
        onLongPress={handleLongPress}
        delayLongPress={320}
        style={[
          styles.bubble,
          !isMine && (shadowCard as ViewStyle),
          {
            backgroundColor: bubbleBg,
            borderRadius: radius,
            borderBottomRightRadius: isMine ? 5 : radius,
            borderBottomLeftRadius: !isMine ? 5 : radius,
            borderWidth: isMine ? 0 : 1,
            borderColor: theme.border,
          },
        ]}
      >
        {/* IMAGE */}
        {message.messageType === ChatMessageType.IMAGE && message.attachmentUrl ? (
          <TouchableOpacity activeOpacity={0.9} onPress={() => setMediaOpen(true)} style={styles.mediaWrap}>
            <Image source={{ uri: message.attachmentUrl }} style={styles.imageThumb} resizeMode="cover" />
          </TouchableOpacity>
        ) : null}

        {/* VIDEO (thumbnail-first) */}
        {message.messageType === ChatMessageType.VIDEO && message.attachmentUrl ? (
          <TouchableOpacity activeOpacity={0.9} onPress={() => setMediaOpen(true)} style={styles.videoThumbWrap}>
            {message.thumbnailUrl ? (
              <Image source={{ uri: message.thumbnailUrl }} style={styles.videoThumb} resizeMode="cover" />
            ) : (
              <View style={[styles.videoThumb, { backgroundColor: '#0B1915', alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ color: '#94A3B8', fontSize: 12, fontWeight: '600' }}>Video clip</Text>
              </View>
            )}
            <View style={styles.playOverlay}>
              <View style={styles.playCircle}>
                <Play size={18} color="#101828" fill="#101828" />
              </View>
            </View>
            {message.durationSec ? (
              <View style={styles.durationChip}>
                <Text style={[styles.durationText, tabularNums]}>{formatSeconds(message.durationSec)}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}

        {/* VOICE */}
        {message.messageType === ChatMessageType.VOICE && message.attachmentUrl ? (
          <VoiceNotePlayer
            uri={message.attachmentUrl}
            durationSec={message.durationSec}
            isMine={isMine}
            variant={variant}
          />
        ) : null}

        {/* PLAN CARD */}
        {message.messageType === ChatMessageType.PLAN && plan ? (
          <View
            style={[
              styles.planCard,
              {
                backgroundColor: isMine ? 'rgba(255,255,255,0.14)' : theme.bg,
                borderColor: isMine ? 'rgba(255,255,255,0.25)' : theme.border,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={[
                  styles.planIconWrap,
                  { backgroundColor: isMine ? 'rgba(255,255,255,0.2)' : theme.primarySoft },
                ]}
              >
                {plan.planType === 'workout' ? (
                  <Dumbbell size={17} color={isMine ? '#FFFFFF' : theme.primaryDark} />
                ) : (
                  <Utensils size={17} color={isMine ? '#FFFFFF' : theme.primaryDark} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.planEyebrow, { color: isMine ? '#DCFCE7' : theme.primary }]}>
                  {plan.planType === 'workout' ? 'WORKOUT PLAN' : 'DIET PLAN'}
                  {plan.isAssigned ? ' · ASSIGNED' : ''}
                </Text>
                <Text style={[styles.planTitle, { color: textColor }]} numberOfLines={2}>
                  {plan.title}
                </Text>
                {plan.summary ? (
                  <Text style={[styles.planSummary, { color: subColor }]}>{plan.summary}</Text>
                ) : null}
              </View>
            </View>
            {variant === 'client' ? (
              <TouchableOpacity
                onPress={() =>
                  router.push(plan.planType === 'workout' ? '/(client)/workout' : '/(client)/diet')
                }
                style={[styles.planCta, { backgroundColor: isMine ? '#FFFFFF' : theme.primary }]}
              >
                <Text style={[styles.planCtaText, { color: isMine ? theme.ink : '#FFFFFF' }]}>
                  {plan.planType === 'workout' ? 'Open Workout' : 'Open Diet Plan'}
                </Text>
                <ArrowRight size={13} color={isMine ? theme.ink : '#FFFFFF'} />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {/* LINK PREVIEW */}
        {message.linkPreview ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => Linking.openURL(message.linkPreview!.url).catch(() => {})}
            style={[
              styles.linkCard,
              {
                backgroundColor: isMine ? 'rgba(255,255,255,0.12)' : theme.bg,
                borderColor: isMine ? 'rgba(255,255,255,0.22)' : theme.border,
              },
            ]}
          >
            {message.linkPreview.imageUrl ? (
              <Image source={{ uri: message.linkPreview.imageUrl }} style={styles.linkImg} resizeMode="cover" />
            ) : null}
            <View style={{ padding: 9 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Link2 size={11} color={subColor} />
                <Text style={{ fontSize: 10, color: subColor, fontWeight: '600' }} numberOfLines={1}>
                  {message.linkPreview.domain}
                </Text>
              </View>
              {message.linkPreview.title ? (
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: textColor, marginTop: 2 }} numberOfLines={2}>
                  {message.linkPreview.title}
                </Text>
              ) : null}
              {message.linkPreview.description ? (
                <Text style={{ fontSize: 11, color: subColor, marginTop: 2 }} numberOfLines={2}>
                  {message.linkPreview.description}
                </Text>
              ) : null}
            </View>
          </TouchableOpacity>
        ) : null}

        {/* TEXT */}
        {message.text ? renderText(message.text) : null}

        {/* TIMESTAMP & STATUS TICKS */}
        <View style={styles.metaRow}>
          <Text style={[styles.timeText, tabularNums, { color: subColor }]}>
            {formatTime(message.createdAt)}
          </Text>
          {isMine ? (
            message._localState === 'sending' ? (
              <Clock size={12} color={subColor} />
            ) : message._localState === 'failed' ? (
              <Text style={{ fontSize: 10, fontWeight: '800', color: '#FECACA' }}>Failed</Text>
            ) : message.readAt ? (
              <CheckCheck size={14} color="#DCFCE7" />
            ) : (
              <Check size={13} color={subColor} />
            )
          ) : null}
        </View>
      </Pressable>

      {/* Lightbox Image Modal */}
      {message.messageType === ChatMessageType.IMAGE && message.attachmentUrl ? (
        <Modal visible={mediaOpen} transparent animationType="fade" onRequestClose={() => setMediaOpen(false)}>
          <View style={styles.lightbox}>
            <TouchableOpacity onPress={() => setMediaOpen(false)} style={styles.lightboxClose}>
              <X size={22} color="#FFFFFF" />
            </TouchableOpacity>
            <Image source={{ uri: message.attachmentUrl }} style={styles.lightboxImg} resizeMode="contain" />
          </View>
        </Modal>
      ) : null}

      {/* Fullscreen Video Modal (expo-video) */}
      {message.messageType === ChatMessageType.VIDEO && message.attachmentUrl && mediaOpen ? (
        <VideoPlayerModal uri={message.attachmentUrl} visible={mediaOpen} onClose={() => setMediaOpen(false)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginBottom: 10 },
  bubble: { maxWidth: '82%', paddingHorizontal: 12, paddingVertical: 9 },
  msgText: { fontSize: 14.5, lineHeight: 20, fontWeight: '500' },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 4 },
  timeText: { fontSize: 10, fontWeight: '600' },
  deletedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  deletedText: { fontSize: 12, fontStyle: 'italic', fontWeight: '500' },
  deletedTime: { fontSize: 10, marginLeft: 4 },
  mediaWrap: { borderRadius: 14, overflow: 'hidden', marginBottom: 6 },
  imageThumb: { width: 228, height: 228, backgroundColor: '#EFF4F2' },
  videoThumbWrap: { width: 230, height: 150, borderRadius: 14, overflow: 'hidden', marginBottom: 6, position: 'relative' },
  videoThumb: { width: '100%', height: '100%' },
  playOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.28)', alignItems: 'center', justifyContent: 'center' },
  playCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  durationChip: { position: 'absolute', right: 8, bottom: 8, backgroundColor: 'rgba(0,0,0,0.72)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  durationText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  planCard: { minWidth: 226, borderRadius: 14, borderWidth: 1, padding: 11, gap: 10, marginBottom: 4 },
  planIconWrap: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  planEyebrow: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.6 },
  planTitle: { fontSize: 14.5, fontWeight: '800', marginTop: 1 },
  planSummary: { fontSize: 11.5, fontWeight: '500', marginTop: 1 },
  planCta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 999, paddingVertical: 8 },
  planCtaText: { fontSize: 12.5, fontWeight: '800' },
  linkCard: { borderRadius: 12, borderWidth: 1, overflow: 'hidden', marginBottom: 6, minWidth: 210 },
  linkImg: { width: '100%', height: 115, backgroundColor: '#EFF4F2' },
  lightbox: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', alignItems: 'center', justifyContent: 'center' },
  lightboxClose: { position: 'absolute', top: 52, right: 20, zIndex: 10, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  lightboxImg: { width: '94%', height: '78%' },
  videoModal: { width: '100%', height: 320 },
});
