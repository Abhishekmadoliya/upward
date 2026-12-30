import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  AudioQuality,
  IOSOutputFormat,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';

// Mono AAC voice preset — avoids Android MediaRecorder failures with stereo HIGH_QUALITY
const VOICE_NOTE_PRESET: RecordingOptions = {
  extension: '.m4a',
  sampleRate: 44100,
  numberOfChannels: 1,
  bitRate: 64000,
  android: {
    outputFormat: 'mpeg4',
    audioEncoder: 'aac',
  },
  ios: {
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.HIGH,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: 'audio/webm',
    bitsPerSecond: 64000,
  },
};
import * as Haptics from 'expo-haptics';
import { Mic, Send, Trash2 } from 'lucide-react-native';
import { emeraldTheme, forestTheme, tabularNums } from '../../theme/tokens';
import { PulseView } from '../ui/Motion';
import { formatSeconds } from '../../lib/date';
import { extractErrorMessage, useMobileApiClient } from '../../lib/api';
import { uploadToCloudinary } from '../../lib/mediaUpload';
import { useAppStore } from '../../store/useAppStore';

export function VoiceNoteRecorder({
  conversationId,
  variant,
  disabled,
  onRecordingStateChange,
  onUploaded,
}: {
  conversationId: string;
  variant: 'client' | 'trainer';
  disabled?: boolean;
  onRecordingStateChange?: (recording: boolean) => void;
  onUploaded: (payload: {
    attachmentUrl: string;
    mimeType: string;
    durationSec: number;
    fileSizeBytes?: number;
  }) => Promise<void>;
}) {
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);
  const theme = variant === 'client' ? emeraldTheme : forestTheme;

  const recorder = useAudioRecorder(VOICE_NOTE_PRESET);
  const state = useAudioRecorderState(recorder, 200);
  const [isRecording, setIsRecording] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    onRecordingStateChange?.(isRecording || uploading);
  }, [isRecording, uploading, onRecordingStateChange]);

  const elapsedSec = Math.floor((state.durationMillis || 0) / 1000);

  const startRecording = async () => {
    if (disabled || uploading) return;
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        showToast('Microphone permission is needed for voice notes.', 'error');
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        interruptionMode: 'doNotMix',
      });
      await recorder.prepareToRecordAsync(VOICE_NOTE_PRESET);
      const readyStatus = recorder.getStatus();
      if (readyStatus.canRecord === false) {
        throw new Error('Microphone recorder is not ready on this device.');
      }
      recorder.record();
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsRecording(true);
    } catch (err) {
      console.warn('[voice-recorder] Start failed:', err);
      showToast(extractErrorMessage(err, 'Could not start voice recording.'), 'error');
    }
  };

  const cancelRecording = async () => {
    try {
      await recorder.stop();
    } catch {
      // ignore
    }
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
    }).catch(() => {});
    setIsRecording(false);
  };

  const stopAndSend = async () => {
    const preStopStatus = recorder.getStatus();
    const durationSec = Math.max(
      1,
      Math.round((preStopStatus.durationMillis || state.durationMillis || 1000) / 1000)
    );
    setUploading(true);
    try {
      await recorder.stop();
      const postStopStatus = recorder.getStatus();
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        interruptionMode: 'mixWithOthers',
      }).catch(() => {});
      const localUri =
        recorder.uri || postStopStatus.url || preStopStatus.url || state.url || null;
      if (!localUri) {
        throw new Error('No audio file was created. Please try recording again.');
      }

      setIsRecording(false);
      const sigRes = await api.getChatMediaSignature(conversationId, 'voice');
      const uploaded = await uploadToCloudinary({
        localUri,
        mimeType: 'audio/mp4',
        fileName: `voice-${Date.now()}.m4a`,
        signature: sigRes.data,
      });

      await onUploaded({
        attachmentUrl: uploaded.secureUrl,
        mimeType: 'audio/mp4',
        durationSec: uploaded.durationSec ? Math.round(uploaded.durationSec) : durationSec,
        fileSizeBytes: uploaded.bytes,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      console.warn('[voice-recorder] Stop/upload failed:', err);
      showToast(extractErrorMessage(err, 'Voice note upload failed.'), 'error');
      setIsRecording(false);
    } finally {
      setUploading(false);
    }
  };

  if (uploading) {
    return (
      <View style={styles.uploadingBar}>
        <ActivityIndicator size="small" color={theme.primary} />
        <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.inkSecondary }}>
          Sending voice note...
        </Text>
      </View>
    );
  }

  if (isRecording) {
    return (
      <View style={[styles.recordingBar, { backgroundColor: theme.dangerSoft }]}>
        <TouchableOpacity onPress={cancelRecording} style={styles.cancelBtn}>
          <Trash2 size={17} color={theme.danger} />
        </TouchableOpacity>
        <View style={styles.timerGroup}>
          <PulseView style={[styles.recDot, { backgroundColor: theme.danger }]} duration={650} />
          <Text style={[styles.recText, tabularNums, { color: theme.ink }]}>
            Recording · {formatSeconds(elapsedSec)}
          </Text>
        </View>
        <TouchableOpacity
          onPress={stopAndSend}
          style={[styles.sendBtn, { backgroundColor: theme.primary }]}
        >
          <Send size={15} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <TouchableOpacity
      onPress={startRecording}
      disabled={disabled}
      style={styles.micBtn}
      accessibilityLabel="Record voice note"
    >
      <Mic size={19} color={theme.inkSecondary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  micBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  recordingBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 4,
    gap: 8,
  },
  cancelBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerGroup: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  recDot: { width: 9, height: 9, borderRadius: 4.5 },
  recText: { fontSize: 13, fontWeight: '700' },
  sendBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  uploadingBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
