import { Platform, TextStyle } from 'react-native';

export interface FitProTheme {
  name: 'emerald' | 'forest';
  bg: string;
  bgElevated: string;
  surface: string;
  surfaceMuted: string;
  surfaceTint: string;
  frame: string;
  border: string;
  borderStrong: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  gradientStart: string;
  gradientMid: string;
  gradientEnd: string;
  accent: string;
  accentSoft: string;
  macroProtein: string;
  macroFat: string;
  macroCarbs: string;
  water: string;
  streak: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  radiusCard: number;
  radiusLg: number;
  radiusMd: number;
  radiusSm: number;
  radiusPill: number;
}

/**
 * Client Portal Theme — Matched to FitPro web ClientShell (#f2f6f9 canvas, emerald gradient #4f9f58 -> #63b369, #101828 pills).
 */
export const emeraldTheme: FitProTheme = {
  name: 'emerald',
  bg: '#F2F6F9',
  bgElevated: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#EFF4F2',
  surfaceTint: '#EAF6EB',
  frame: '#101828',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  ink: '#101828',
  inkSecondary: '#344054',
  inkMuted: '#667085',
  primary: '#4EA854',
  primaryDark: '#2E7D32',
  primarySoft: '#E8F6E9',
  gradientStart: '#4F9F58',
  gradientMid: '#52A65B',
  gradientEnd: '#63B369',
  accent: '#2563EB',
  accentSoft: '#EBF2FF',
  macroProtein: '#4EA854',
  macroFat: '#F59E0B',
  macroCarbs: '#3B82F6',
  water: '#0284C7',
  streak: '#EA580C',
  success: '#16A34A',
  successSoft: '#E7F8EE',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  radiusCard: 24,
  radiusLg: 22,
  radiusMd: 14,
  radiusSm: 10,
  radiusPill: 999,
};

/**
 * Trainer Console Theme — Crisp Obsidian-Forest UI matching trainer dashboard on web.
 */
export const forestTheme: FitProTheme = {
  name: 'forest',
  bg: '#F6F8F7',
  bgElevated: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF2F0',
  surfaceTint: '#E6F4F2',
  frame: '#0B1915',
  border: '#DCE3E0',
  borderStrong: '#C2CDC8',
  ink: '#10251F',
  inkSecondary: '#2C423B',
  inkMuted: '#5C706A',
  primary: '#0D8075',
  primaryDark: '#09635A',
  primarySoft: '#E6F4F2',
  gradientStart: '#0B1915',
  gradientMid: '#0F3029',
  gradientEnd: '#0D8075',
  accent: '#0D8075',
  accentSoft: '#E6F4F2',
  macroProtein: '#0D8075',
  macroFat: '#D97706',
  macroCarbs: '#2563EB',
  water: '#0284C7',
  streak: '#EA580C',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  radiusCard: 14,
  radiusLg: 12,
  radiusMd: 10,
  radiusSm: 8,
  radiusPill: 999,
};

export const tabularNums: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const typography = {
  display: { fontSize: 28, fontWeight: '800' as const, letterSpacing: -0.6 },
  h1: { fontSize: 22, fontWeight: '800' as const, letterSpacing: -0.4 },
  h2: { fontSize: 18, fontWeight: '700' as const, letterSpacing: -0.2 },
  h3: { fontSize: 15, fontWeight: '700' as const },
  body: { fontSize: 14, fontWeight: '500' as const, lineHeight: 20 },
  bodySm: { fontSize: 13, fontWeight: '500' as const, lineHeight: 18 },
  caption: { fontSize: 12, fontWeight: '600' as const },
  micro: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.2 },
} as const;

export const shadowCard = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
  },
  android: {
    elevation: 2,
  },
  default: {},
});

export const shadowHero = Platform.select({
  ios: {
    shadowColor: '#14532D',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
  },
  android: {
    elevation: 6,
  },
  default: {},
});

export const shadowFloat = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 22,
  },
  android: {
    elevation: 10,
  },
  default: {},
});
