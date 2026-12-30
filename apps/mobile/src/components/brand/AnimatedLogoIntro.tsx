import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StatusBar } from 'expo-status-bar';

const INTRO_VIDEO = require('../../../assets/logo/upward-intro.mp4');
const VIDEO_BG = '#091916';

/**
 * Plays the Upward animated logo once on cold app launch and smoothly fades out.
 * Never blocks the user: auto-dismisses on playToEnd or after a 3.6s safety timeout,
 * and allows tapping to skip.
 */
export function AnimatedLogoIntro({ onFinish }: { onFinish: () => void }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const dismissedRef = useRef(false);
  const [hidden, setHidden] = useState(false);

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    Animated.timing(opacity, {
      toValue: 0,
      duration: 360,
      useNativeDriver: true,
    }).start(() => {
      setHidden(true);
      onFinish();
    });
  }, [opacity, onFinish]);

  const player = useVideoPlayer(INTRO_VIDEO, (p) => {
    p.loop = false;
    p.muted = true;
    p.play();
  });

  useEffect(() => {
    const sub = player.addListener('playToEnd', dismiss);
    // Logo settles solidly around 2.2s, fade out cleanly by 3.4s
    const timer = setTimeout(dismiss, 3400);
    return () => {
      sub.remove();
      clearTimeout(timer);
    };
  }, [player, dismiss]);

  if (hidden) return null;

  return (
    <Animated.View style={[styles.overlay, { opacity }]}>
      <StatusBar style="light" />
      <Pressable onPress={dismiss} style={styles.pressWrap}>
        <VideoView
          player={player}
          style={styles.video}
          nativeControls={false}
          contentFit="contain"
          allowsPictureInPicture={false}
        />
        <View style={styles.skipWrap}>
          <Text style={styles.skipText}>Tap to skip</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99999,
    backgroundColor: VIDEO_BG,
  },
  pressWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: VIDEO_BG,
  },
  video: {
    width: 280,
    height: 280,
    backgroundColor: VIDEO_BG,
  },
  skipWrap: {
    position: 'absolute',
    bottom: 48,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  skipText: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
