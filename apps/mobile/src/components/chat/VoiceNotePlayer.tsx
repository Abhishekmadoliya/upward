import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Pause, Play } from 'lucide-react-native';
import { emeraldTheme, forestTheme, tabularNums } from '../../theme/tokens';
import { formatSeconds } from '../../lib/date';

const WAVE_BARS = [6, 11, 17, 9, 22, 14, 24, 12, 18, 8, 21, 15, 11, 19, 13, 8, 16, 12];

export function VoiceNotePlayer({
  uri,
  durationSec,
  isMine,
  variant,
}: {
  uri: string;
  durationSec?: number;
  isMine: boolean;
  variant: 'client' | 'trainer';
}) {
  const theme = variant === 'client' ? emeraldTheme : forestTheme;
  const player = useAudioPlayer({ uri }, { updateInterval: 200 });
  const status = useAudioPlayerStatus(player);
  const [rate, setRate] = useState<1 | 1.5>(1);

  useEffect(() => {
    try {
      player.setPlaybackRate(rate);
    } catch {
      // ignore if not ready yet
    }
  }, [player, rate]);

  const totalSec =
    status.duration && status.duration > 0 ? status.duration : durationSec || 0;
  const currentSec = status.currentTime || 0;
  const progress = totalSec > 0 ? Math.min(1, currentSec / totalSec) : 0;
  const activeCount = Math.round(progress * WAVE_BARS.length);

  const togglePlay = () => {
    void Haptics.selectionAsync();
    try {
      if (status.playing) {
        player.pause();
      } else {
        if (totalSec > 0 && currentSec >= totalSec - 0.3) {
          void player.seekTo(0);
        }
        player.play();
      }
    } catch {
      // ignore transient playback errors
    }
  };

  const toggleSpeed = () => {
    void Haptics.selectionAsync();
    setRate((prev) => (prev === 1 ? 1.5 : 1));
  };

  const playBg = isMine ? 'rgba(255,255,255,0.24)' : theme.primary;
  const activeBarColor = isMine ? '#FFFFFF' : theme.primary;
  const idleBarColor = isMine ? 'rgba(255,255,255,0.38)' : '#CBD5E1';
  const textColor = isMine ? '#FFFFFF' : theme.inkSecondary;

  return (
    <View style={styles.row}>
      <TouchableOpacity onPress={togglePlay} style={[styles.playBtn, { backgroundColor: playBg }]}>
        {status.playing ? (
          <Pause size={14} color="#FFFFFF" fill="#FFFFFF" />
        ) : (
          <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
        )}
      </TouchableOpacity>

      <View style={styles.waveRow}>
        {WAVE_BARS.map((h, i) => (
          <View
            key={i}
            style={[
              styles.bar,
              {
                height: h * 0.78,
                backgroundColor: i < activeCount || (status.playing && i === activeCount) ? activeBarColor : idleBarColor,
              },
            ]}
          />
        ))}
      </View>

      <Text style={[styles.time, tabularNums, { color: textColor }]}>
        {formatSeconds(status.playing ? currentSec : totalSec)}
      </Text>

      <TouchableOpacity
        onPress={toggleSpeed}
        style={[
          styles.speedPill,
          { backgroundColor: isMine ? 'rgba(255,255,255,0.2)' : theme.surfaceMuted },
        ]}
      >
        <Text style={[styles.speedText, { color: isMine ? '#FFFFFF' : theme.ink }]}>
          {rate === 1 ? '1×' : '1.5×'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 215, paddingVertical: 2 },
  playBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  waveRow: { flexDirection: 'row', alignItems: 'center', gap: 2.5, height: 24, flex: 1 },
  bar: { width: 2.5, borderRadius: 1.5 },
  time: { fontSize: 11, fontWeight: '700' },
  speedPill: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999 },
  speedText: { fontSize: 10, fontWeight: '800' },
});
