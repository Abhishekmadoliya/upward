import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path, Defs, LinearGradient, Stop, Line, Rect } from 'react-native-svg';
import { tabularNums } from '../../theme/tokens';

/**
 * Pure SVG smooth diagonal emerald gradient background matching the FitPro web client hero banner.
 */
export function GradientBackdrop({
  startColor = '#4F9F58',
  midColor = '#52A65B',
  endColor = '#63B369',
  borderRadius = 26,
  style,
}: {
  startColor?: string;
  midColor?: string;
  endColor?: string;
  borderRadius?: number;
  style?: ViewStyle;
}) {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius, overflow: 'hidden' }, style]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="heroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={startColor} />
            <Stop offset="55%" stopColor={midColor} />
            <Stop offset="100%" stopColor={endColor} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#heroGrad)" />
        {/* Subtle luminous highlight orb for depth */}
        <Circle cx="86" cy="14" r="34" fill="#FFFFFF" fillOpacity="0.09" />
        <Circle cx="12" cy="96" r="28" fill="#14532D" fillOpacity="0.12" />
      </Svg>
    </View>
  );
}

export function ProgressRing({
  size = 132,
  strokeWidth = 11,
  progress,
  color = '#4EA854',
  trackColor = '#E6ECE8',
  centerValue,
  centerLabel,
  textColor = '#101828',
  mutedColor = '#667085',
  bubbleFill,
}: {
  size?: number;
  strokeWidth?: number;
  progress: number; // 0..1
  color?: string;
  trackColor?: string;
  centerValue: string;
  centerLabel: string;
  textColor?: string;
  mutedColor?: string;
  bubbleFill?: string;
}) {
  const clamped = Math.max(0, Math.min(1, progress || 0));
  const inset = bubbleFill ? 4 : 0;
  const ringSize = size - inset * 2;
  const r = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const strokeDashoffset = circumference * (1 - clamped);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bubbleFill || 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={ringSize} height={ringSize}>
        <Circle
          cx={ringSize / 2}
          cy={ringSize / 2}
          r={r}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={ringSize / 2}
          cy={ringSize / 2}
          r={r}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text
          style={[
            {
              fontSize: size * 0.185,
              fontWeight: '800',
              color: textColor,
              letterSpacing: -0.6,
            },
            tabularNums,
          ]}
        >
          {centerValue}
        </Text>
        <Text
          style={{
            fontSize: Math.max(10, size * 0.082),
            fontWeight: '600',
            color: mutedColor,
            marginTop: 1,
          }}
        >
          {centerLabel}
        </Text>
      </View>
    </View>
  );
}

/**
 * Multi-segment macro donut ring (Protein #4EA854, Carbs #3B82F6, Fat #F59E0B) matching Screen 06.
 */
export function MacroDonutRing({
  size = 118,
  strokeWidth = 11,
  proteinG,
  carbsG,
  fatG,
  centerValue,
  centerLabel,
}: {
  size?: number;
  strokeWidth?: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  centerValue: string;
  centerLabel: string;
}) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const pKcal = Math.max(0, proteinG * 4);
  const cKcal = Math.max(0, carbsG * 4);
  const fKcal = Math.max(0, fatG * 9);
  const total = pKcal + cKcal + fKcal;

  const segments =
    total > 0
      ? [
          { val: pKcal / total, color: '#4EA854' },
          { val: cKcal / total, color: '#3B82F6' },
          { val: fKcal / total, color: '#F59E0B' },
        ]
      : [];

  let cumulative = 0;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#E8EEF2"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {segments.map((seg, i) => {
          const segLen = Math.max(0, seg.val * circ - 2.5);
          const offset = -(cumulative * circ);
          cumulative += seg.val;
          if (segLen <= 0.5) return null;
          return (
            <Circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={seg.color}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={`${segLen} ${circ}`}
              strokeDashoffset={offset}
              strokeLinecap="round"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
        })}
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={[{ fontSize: 19, fontWeight: '800', color: '#101828', letterSpacing: -0.5 }, tabularNums]}>
          {centerValue}
        </Text>
        <Text style={{ fontSize: 10, fontWeight: '600', color: '#667085', marginTop: 1 }}>
          {centerLabel}
        </Text>
      </View>
    </View>
  );
}

export function MacroBar({
  label,
  value,
  target,
  color,
  trackColor = '#EEF3F6',
  displayValue,
  displayTarget,
}: {
  label: string;
  value: number;
  target: number;
  color: string;
  trackColor?: string;
  displayValue?: string;
  displayTarget?: string;
}) {
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: color }} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: '#344054' }}>{label}</Text>
        </View>
        <Text style={[{ fontSize: 12, fontWeight: '800', color: '#101828' }, tabularNums]}>
          {displayValue ?? `${Math.round(value)}`}
          <Text style={{ color: '#667085', fontWeight: '600' }}>
            {displayTarget !== undefined ? ` / ${displayTarget}` : `/${Math.round(target)}g`}
          </Text>
        </Text>
      </View>
      <View style={{ height: 6.5, borderRadius: 4, backgroundColor: trackColor, overflow: 'hidden' }}>
        <View
          style={{
            height: 6.5,
            borderRadius: 4,
            backgroundColor: color,
            width: `${Math.round(pct * 100)}%`,
          }}
        />
      </View>
    </View>
  );
}

export function TrendLineChart({
  data,
  width = 320,
  height = 170,
  color = '#4EA854',
  unit = 'kg',
}: {
  data: { label: string; value: number }[];
  width?: number;
  height?: number;
  color?: string;
  unit?: string;
}) {
  if (!data.length) return null;

  const padL = 36;
  const padR = 14;
  const padT = 18;
  const padB = 26;
  const chartW = Math.max(40, width - padL - padR);
  const chartH = Math.max(40, height - padT - padB);

  const values = data.map((d) => d.value);
  const minRaw = Math.min(...values);
  const maxRaw = Math.max(...values);
  const spread = Math.max(1, maxRaw - minRaw);
  const minV = minRaw - spread * 0.2;
  const maxV = maxRaw + spread * 0.2;

  const points = data.map((d, idx) => {
    const x = data.length === 1 ? padL + chartW / 2 : padL + (idx / (data.length - 1)) * chartW;
    const y = padT + chartH - ((d.value - minV) / (maxV - minV)) * chartH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`
      : '';

  const labelStep = Math.max(1, Math.ceil(data.length / 5));

  return (
    <View>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0.26" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        {[0, 0.5, 1].map((t) => {
          const y = padT + t * chartH;
          return (
            <Line
              key={t}
              x1={padL}
              y1={y}
              x2={padL + chartW}
              y2={y}
              stroke="#E2E8F0"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          );
        })}
        {areaPath ? <Path d={areaPath} fill="url(#trendGrad)" /> : null}
        {points.length > 1 ? (
          <Path d={linePath} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ) : null}
        {points.map((p, idx) => (
          <Circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r={idx === points.length - 1 ? 5.5 : 3.5}
            fill={idx === points.length - 1 ? color : '#FFFFFF'}
            stroke={color}
            strokeWidth={2.5}
          />
        ))}
      </Svg>
      <Text style={[chartStyles.yLabel, tabularNums, { top: padT - 7 }]}>{Math.round(maxV * 10) / 10}</Text>
      <Text style={[chartStyles.yLabel, tabularNums, { top: padT + chartH / 2 - 7 }]}>
        {Math.round(((maxV + minV) / 2) * 10) / 10}
      </Text>
      <Text style={[chartStyles.yLabel, tabularNums, { top: padT + chartH - 7 }]}>{Math.round(minV * 10) / 10}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: padL - 6, paddingRight: 6, marginTop: -20 }}>
        {data.map((d, idx) =>
          idx % labelStep === 0 || idx === data.length - 1 ? (
            <Text key={idx} style={[chartStyles.xLabel, tabularNums]}>
              {d.label}
            </Text>
          ) : null
        )}
      </View>
      <Text style={{ fontSize: 10, color: '#94A3B8', textAlign: 'right', marginTop: 4 }}>Unit: {unit}</Text>
    </View>
  );
}

const chartStyles = StyleSheet.create({
  yLabel: {
    position: 'absolute',
    left: 0,
    width: 30,
    textAlign: 'right',
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
  },
  xLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#667085',
  },
});
