import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Line,
  G,
} from 'react-native-svg';

const UPWARD_LOGO_MARK = require('../../../assets/logo/upward-mark.png');

/**
 * Upward brand mark (clean watermark-free dumbbell + ascending chevron logo).
 * Exported as both UpwardBrandMark and FitProBrandMark for seamless compatibility.
 */
export function UpwardBrandMark({ size = 38 }: { size?: number }) {
  const radius = Math.round(size * 0.28);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        overflow: 'hidden',
        backgroundColor: '#0B1C16',
      }}
    >
      <Image
        source={UPWARD_LOGO_MARK}
        style={{ width: size, height: size }}
        resizeMode="cover"
      />
    </View>
  );
}

export const FitProBrandMark = UpwardBrandMark;

/**
 * Subtle geometric atmospheric contour background for screen headers & cards.
 */
export function SubtleHeaderPattern({
  color = '#4EA854',
  opacity = 0.08,
}: {
  color?: string;
  opacity?: number;
}) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice">
        <Circle cx="320" cy="24" r="95" stroke={color} strokeOpacity={opacity} strokeWidth="1.5" fill="none" />
        <Circle cx="320" cy="24" r="64" stroke={color} strokeOpacity={opacity * 1.15} strokeWidth="1" fill="none" />
        <Circle cx="320" cy="24" r="34" fill={color} fillOpacity={opacity * 0.6} />
        <Circle cx="24" cy="148" r="70" fill={color} fillOpacity={opacity * 0.35} />
      </Svg>
    </View>
  );
}

/**
 * Dark atmospheric scrim overlay for photo-backed workout/class hero cards.
 */
export function DarkPhotoScrim({ borderRadius = 24 }: { borderRadius?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius, overflow: 'hidden' }]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="photoScrim" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#0B1915" stopOpacity="0.92" />
            <Stop offset="55%" stopColor="#101828" stopOpacity="0.72" />
            <Stop offset="100%" stopColor="#101828" stopOpacity="0.48" />
          </LinearGradient>
        </Defs>
        <Rect width="100" height="100" fill="url(#photoScrim)" />
      </Svg>
    </View>
  );
}

/**
 * Minimalist custom vector illustration for empty Workout state.
 */
export function VectorDumbbellArt({ size = 84 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Circle cx="48" cy="48" r="40" fill="#E8F6E9" />
      <Circle cx="48" cy="48" r="30" stroke="#4EA854" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
      <G transform="rotate(-18 48 48)">
        <Rect x="22" y="44" width="52" height="8" rx="4" fill="#101828" />
        <Rect x="16" y="32" width="11" height="32" rx="4" fill="#4EA854" />
        <Rect x="69" y="32" width="11" height="32" rx="4" fill="#4EA854" />
        <Rect x="28" y="37" width="6" height="22" rx="2.5" fill="#101828" />
        <Rect x="62" y="37" width="6" height="22" rx="2.5" fill="#101828" />
      </G>
    </Svg>
  );
}

/**
 * Minimalist custom vector illustration for Indian Meal Bowl / Diet state.
 */
export function VectorBowlArt({ size = 84 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Circle cx="48" cy="48" r="40" fill="#E8F6E9" />
      <Path d="M22 48 C22 66 33 74 48 74 C63 74 74 66 74 48 Z" fill="#101828" />
      <Rect x="19" y="44" width="58" height="6" rx="3" fill="#4EA854" />
      <Path d="M36 37 C36 31 40 31 40 25" stroke="#4EA854" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <Path d="M48 35 C48 29 52 29 52 23" stroke="#4EA854" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <Path d="M60 37 C60 31 64 31 64 25" stroke="#4EA854" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/**
 * Minimalist vector illustration for Progress / Analytics card.
 */
export function VectorTrendArt({ size = 84 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Circle cx="48" cy="48" r="40" fill="#E8F6E9" />
      <Line x1="22" y1="66" x2="74" y2="66" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
      <Rect x="26" y="50" width="9" height="16" rx="3" fill="#CFE5D2" />
      <Rect x="40" y="41" width="9" height="25" rx="3" fill="#86EFAC" />
      <Rect x="54" y="32" width="9" height="34" rx="3" fill="#4EA854" />
      <Path d="M26 42 L42 34 L56 26 L70 22" stroke="#101828" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <Circle cx="70" cy="22" r="4" fill="#4EA854" stroke="#FFFFFF" strokeWidth="2" />
    </Svg>
  );
}

/**
 * Minimalist vector artwork for Coach Chat header / empty state.
 */
export function VectorChatArt({ size = 84 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Circle cx="48" cy="48" r="40" fill="#E8F6E9" />
      <Rect x="20" y="28" width="42" height="26" rx="12" fill="#101828" />
      <Path d="M28 54 L22 62 L36 54 Z" fill="#101828" />
      <Rect x="36" y="46" width="40" height="24" rx="12" fill="#4EA854" />
      <Circle cx="48" cy="58" r="2.5" fill="#FFFFFF" />
      <Circle cx="56" cy="58" r="2.5" fill="#FFFFFF" />
      <Circle cx="64" cy="58" r="2.5" fill="#FFFFFF" />
    </Svg>
  );
}
