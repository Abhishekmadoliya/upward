import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Image as ImageIcon, Video } from 'lucide-react-native';
import { emeraldTheme, forestTheme } from '../../theme/tokens';
import { SheetModal } from '../ui';
import { extractErrorMessage, useMobileApiClient } from '../../lib/api';
import { uploadToCloudinary } from '../../lib/mediaUpload';
import { useAppStore } from '../../store/useAppStore';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export function ChatMediaPicker({
  conversationId,
  variant,
  disabled,
  onUploaded,
}: {
  conversationId: string;
  variant: 'client' | 'trainer';
  disabled?: boolean;
  onUploaded: (payload: {
    kind: 'image' | 'video';
    attachmentUrl: string;
    thumbnailUrl?: string;
    mimeType: string;
    durationSec?: number;
    fileSizeBytes?: number;
  }) => Promise<void>;
}) {
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);
  const theme = variant === 'client' ? emeraldTheme : forestTheme;

  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const pickAndUpload = (source: 'camera' | 'image' | 'video') => {
    setOpen(false);
    // Delay slightly so Android finishes dismissing <Modal> before launching the picker intent
    setTimeout(() => {
      void runPickAndUpload(source);
    }, 320);
  };

  const runPickAndUpload = async (source: 'camera' | 'image' | 'video') => {
    try {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast(
          source === 'camera'
            ? 'Camera permission is required to take a photo.'
            : 'Gallery permission is required to share photos or videos.',
          'error'
        );
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
          : source === 'video'
            ? await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['videos'],
                quality: 0.75,
                videoMaxDuration: 120,
              })
            : await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                quality: 0.8,
              });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const kind: 'image' | 'video' = source === 'video' || asset.type === 'video' ? 'video' : 'image';
      const maxBytes = kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;

      if (asset.fileSize && asset.fileSize > maxBytes) {
        showToast(
          kind === 'video' ? 'Video must be under 100 MB.' : 'Photo must be under 10 MB.',
          'error'
        );
        return;
      }

      setUploading(true);
      showToast(kind === 'video' ? 'Uploading video...' : 'Uploading photo...', 'info');
      const sigRes = await api.getChatMediaSignature(conversationId, kind);
      const safeExt = kind === 'video' ? 'mp4' : 'jpg';
      const rawName = asset.fileName || `chat-${kind}-${Date.now()}.${safeExt}`;
      const fileName = rawName.includes('.') ? rawName : `${rawName}.${safeExt}`;
      const mimeType =
        asset.mimeType === 'image/jpg'
          ? 'image/jpeg'
          : asset.mimeType || (kind === 'video' ? 'video/mp4' : 'image/jpeg');

      const uploaded = await uploadToCloudinary({
        localUri: asset.uri,
        mimeType,
        fileName,
        signature: sigRes.data,
      });

      await onUploaded({
        kind,
        attachmentUrl: uploaded.secureUrl,
        thumbnailUrl: uploaded.thumbnailUrl,
        mimeType,
        durationSec:
          uploaded.durationSec ?? (asset.duration ? Math.round(asset.duration / 1000) : undefined),
        fileSizeBytes: uploaded.bytes ?? asset.fileSize,
      });
    } catch (err) {
      console.warn('[chat-media] Upload failed:', err);
      showToast(extractErrorMessage(err, 'Media upload failed.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        disabled={disabled || uploading}
        style={styles.iconBtn}
        accessibilityLabel="Attach photo or video"
      >
        {uploading ? (
          <ActivityIndicator size="small" color={theme.primary} />
        ) : (
          <Camera size={19} color={theme.inkSecondary} />
        )}
      </TouchableOpacity>

      <SheetModal
        visible={open}
        onClose={() => setOpen(false)}
        title="Share media"
        subtitle="Photos ≤10 MB · Videos ≤100 MB"
        theme={theme}
      >
        <View style={{ gap: 10 }}>
          <TouchableOpacity onPress={() => pickAndUpload('camera')} style={[styles.optRow, { borderColor: theme.border }]}>
            <View style={[styles.optIcon, { backgroundColor: theme.primarySoft }]}>
              <Camera size={18} color={theme.primaryDark} />
            </View>
            <View>
              <Text style={[styles.optTitle, { color: theme.ink }]}>Take Photo</Text>
              <Text style={[styles.optSub, { color: theme.inkMuted }]}>Capture directly with camera</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => pickAndUpload('image')} style={[styles.optRow, { borderColor: theme.border }]}>
            <View style={[styles.optIcon, { backgroundColor: '#E0F2FE' }]}>
              <ImageIcon size={18} color="#0284C7" />
            </View>
            <View>
              <Text style={[styles.optTitle, { color: theme.ink }]}>Choose Photo</Text>
              <Text style={[styles.optSub, { color: theme.inkMuted }]}>Meal photo, progress shot or screenshot</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => pickAndUpload('video')} style={[styles.optRow, { borderColor: theme.border }]}>
            <View style={[styles.optIcon, { backgroundColor: '#FEF3C7' }]}>
              <Video size={18} color="#D97706" />
            </View>
            <View>
              <Text style={[styles.optTitle, { color: theme.ink }]}>Share Video</Text>
              <Text style={[styles.optSub, { color: theme.inkMuted }]}>Form-check clip (plays full-screen)</Text>
            </View>
          </TouchableOpacity>
        </View>
      </SheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  optRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
  },
  optIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  optTitle: { fontSize: 15, fontWeight: '700' },
  optSub: { fontSize: 12, marginTop: 1 },
});
