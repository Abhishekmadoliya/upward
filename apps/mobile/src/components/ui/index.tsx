import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
  TextStyle,
  Modal,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react-native';
import { emeraldTheme, FitProTheme, shadowCard, shadowFloat } from '../../theme/tokens';
import { useAppStore } from '../../store/useAppStore';

// ----------------- Card -----------------
export function Card({
  children,
  theme = emeraldTheme,
  style,
  padded = true,
  onPress,
  tinted = false,
}: {
  children: React.ReactNode;
  theme?: FitProTheme;
  style?: ViewStyle;
  padded?: boolean;
  onPress?: () => void;
  tinted?: boolean;
}) {
  const containerStyle: ViewStyle[] = [
    {
      backgroundColor: tinted ? theme.surfaceTint : theme.surface,
      borderRadius: theme.radiusCard,
      borderWidth: 1,
      borderColor: tinted ? theme.primarySoft : theme.border,
      ...(padded ? { padding: 16 } : {}),
    },
    shadowCard as ViewStyle,
    style as ViewStyle,
  ];
  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.82} onPress={onPress} style={containerStyle}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={containerStyle}>{children}</View>;
}

// ----------------- Button -----------------
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'dark';

export function Button({
  label,
  onPress,
  theme = emeraldTheme,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
  textStyle,
  fullWidth = true,
}: {
  label: string;
  onPress: () => void;
  theme?: FitProTheme;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}) {
  const height = size === 'sm' ? 38 : size === 'lg' ? 54 : 48;
  const padX = size === 'sm' ? 14 : 20;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 16 : 15;

  let bg = theme.primary;
  let fg = '#FFFFFF';
  let borderColor = 'transparent';
  let borderWidth = 0;

  if (variant === 'secondary') {
    bg = theme.primarySoft;
    fg = theme.primaryDark;
  } else if (variant === 'outline') {
    bg = theme.surface;
    fg = theme.ink;
    borderColor = theme.borderStrong;
    borderWidth = 1;
  } else if (variant === 'ghost') {
    bg = 'transparent';
    fg = theme.inkSecondary;
  } else if (variant === 'danger') {
    bg = theme.dangerSoft;
    fg = theme.danger;
  } else if (variant === 'dark') {
    bg = theme.frame;
    fg = '#FFFFFF';
  }

  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      disabled={isDisabled}
      style={[
        {
          height,
          paddingHorizontal: padX,
          borderRadius: theme.name === 'emerald' ? theme.radiusPill : theme.radiusMd,
          backgroundColor: bg,
          borderColor,
          borderWidth,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          opacity: isDisabled ? 0.55 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {icon}
          <Text style={[{ color: fg, fontSize, fontWeight: '700' }, textStyle]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

// ----------------- Input -----------------
export function Input({
  label,
  error,
  hint,
  theme = emeraldTheme,
  containerStyle,
  right,
  left,
  style,
  ...rest
}: TextInputProps & {
  label?: string;
  error?: string;
  hint?: string;
  theme?: FitProTheme;
  containerStyle?: ViewStyle;
  right?: React.ReactNode;
  left?: React.ReactNode;
}) {
  return (
    <View style={[{ marginBottom: 14 }, containerStyle]}>
      {label ? (
        <Text style={[uiStyles.label, { color: theme.inkSecondary }]}>{label}</Text>
      ) : null}
      <View
        style={[
          uiStyles.inputWrap,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.danger : theme.borderStrong,
            borderRadius: theme.name === 'emerald' ? theme.radiusMd : theme.radiusSm,
            minHeight: rest.multiline ? 88 : 48,
            alignItems: rest.multiline ? 'flex-start' : 'center',
            paddingVertical: rest.multiline ? 12 : 0,
          },
        ]}
      >
        {left ? <View style={{ marginRight: 8 }}>{left}</View> : null}
        <TextInput
          placeholderTextColor={theme.inkMuted}
          style={[
            uiStyles.input,
            { color: theme.ink },
            rest.multiline ? { textAlignVertical: 'top' } : undefined,
            style,
          ]}
          {...rest}
        />
        {right ? <View style={{ marginLeft: 8 }}>{right}</View> : null}
      </View>
      {error ? (
        <Text style={[uiStyles.helper, { color: theme.danger }]}>{error}</Text>
      ) : hint ? (
        <Text style={[uiStyles.helper, { color: theme.inkMuted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

// ----------------- Badge -----------------
export function Badge({
  label,
  theme = emeraldTheme,
  tone = 'primary',
  icon,
  style,
}: {
  label: string;
  theme?: FitProTheme;
  tone?: 'primary' | 'neutral' | 'accent' | 'warning' | 'danger' | 'success' | 'dark';
  icon?: React.ReactNode;
  style?: ViewStyle;
}) {
  const palette: Record<string, { bg: string; fg: string }> = {
    primary: { bg: theme.primarySoft, fg: theme.primaryDark },
    neutral: { bg: theme.surfaceMuted, fg: theme.inkSecondary },
    accent: { bg: theme.accentSoft, fg: theme.accent },
    warning: { bg: theme.warningSoft, fg: theme.warning },
    danger: { bg: theme.dangerSoft, fg: theme.danger },
    success: { bg: theme.successSoft, fg: theme.success },
    dark: { bg: theme.frame, fg: '#FFFFFF' },
  };
  const p = palette[tone] || palette.neutral;
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: theme.radiusPill,
          backgroundColor: p.bg,
          alignSelf: 'flex-start',
        },
        style,
      ]}
    >
      {icon}
      <Text style={{ fontSize: 11, fontWeight: '700', color: p.fg }}>{label}</Text>
    </View>
  );
}

// ----------------- Avatar -----------------
export function Avatar({
  name,
  size = 40,
  theme = emeraldTheme,
}: {
  name?: string;
  size?: number;
  theme?: FitProTheme;
}) {
  const initials = (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: theme.primarySoft,
        borderWidth: 1,
        borderColor: theme.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: size * 0.36, fontWeight: '800', color: theme.primaryDark }}>
        {initials || 'U'}
      </Text>
    </View>
  );
}

// ----------------- Chip / Pill Selector -----------------
export function Chip({
  label,
  selected,
  onPress,
  theme = emeraldTheme,
  icon,
  style,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  theme?: FitProTheme;
  icon?: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={onPress}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 14,
          paddingVertical: 9,
          borderRadius: theme.radiusPill,
          backgroundColor: selected ? theme.ink : theme.surface,
          borderWidth: 1,
          borderColor: selected ? theme.ink : theme.borderStrong,
        },
        style,
      ]}
    >
      {icon}
      <Text
        style={{
          fontSize: 13,
          fontWeight: '600',
          color: selected ? '#FFFFFF' : theme.inkSecondary,
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

// ----------------- Empty State -----------------
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  theme = emeraldTheme,
  style,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  theme?: FitProTheme;
  style?: ViewStyle;
}) {
  return (
    <View style={[uiStyles.empty, style]}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: theme.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 14,
        }}
      >
        {icon}
      </View>
      <Text style={{ fontSize: 17, fontWeight: '700', color: theme.ink, textAlign: 'center' }}>
        {title}
      </Text>
      <Text
        style={{
          fontSize: 13,
          color: theme.inkMuted,
          textAlign: 'center',
          marginTop: 6,
          lineHeight: 19,
          maxWidth: 280,
        }}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          theme={theme}
          fullWidth={false}
          size="sm"
          style={{ marginTop: 18 }}
        />
      ) : null}
    </View>
  );
}

// ----------------- Skeleton -----------------
export function Skeleton({
  height = 18,
  width = '100%',
  radius = 12,
  theme = emeraldTheme,
  style,
}: {
  height?: number;
  width?: number | string;
  radius?: number;
  theme?: FitProTheme;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        {
          height,
          width: width as any,
          borderRadius: radius,
          backgroundColor: theme.surfaceMuted,
        },
        style,
      ]}
    />
  );
}

// ----------------- Bottom Sheet Modal -----------------
export function SheetModal({
  visible,
  onClose,
  title,
  subtitle,
  children,
  theme = emeraldTheme,
  maxHeight = '86%',
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  theme?: FitProTheme;
  maxHeight?: `${number}%`;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={uiStyles.modalOverlay}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            uiStyles.sheet,
            {
              backgroundColor: theme.surface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              maxHeight,
            },
          ]}
        >
          <View style={uiStyles.grabberWrap}>
            <View style={[uiStyles.grabber, { backgroundColor: theme.borderStrong }]} />
          </View>
          <View style={[uiStyles.sheetHeader, { borderBottomColor: theme.border }]}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: theme.ink }}>{title}</Text>
              {subtitle ? (
                <Text style={{ fontSize: 13, color: theme.inkMuted, marginTop: 2 }}>{subtitle}</Text>
              ) : null}
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={10}
              style={[uiStyles.closeBtn, { backgroundColor: theme.surfaceMuted }]}
            >
              <X size={18} color={theme.inkSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 18, paddingBottom: 34 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ----------------- Section Header -----------------
export function SectionHeader({
  title,
  actionLabel,
  onAction,
  theme = emeraldTheme,
  style,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  theme?: FitProTheme;
  style?: ViewStyle;
}) {
  return (
    <View style={[uiStyles.sectionRow, style]}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: theme.ink, letterSpacing: -0.2 }}>
        {title}
      </Text>
      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction} hitSlop={8}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: theme.primaryDark }}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// ----------------- Global Toast Banner -----------------
export function ToastBanner() {
  const toast = useAppStore((s) => s.toast);
  const clearToast = useAppStore((s) => s.clearToast);
  if (!toast) return null;

  const isErr = toast.type === 'error';
  const isInfo = toast.type === 'info';
  const bg = isErr ? '#991B1B' : isInfo ? '#101828' : '#14532D';

  return (
    <View pointerEvents="box-none" style={uiStyles.toastWrap}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={clearToast}
        style={[uiStyles.toast, { backgroundColor: bg }, shadowFloat as ViewStyle]}
      >
        {isErr ? (
          <AlertCircle size={18} color="#FCA5A5" />
        ) : isInfo ? (
          <Info size={18} color="#93C5FD" />
        ) : (
          <CheckCircle2 size={18} color="#86EFAC" />
        )}
        <Text style={uiStyles.toastText} numberOfLines={3}>
          {toast.text}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export { Screen } from './Screen';
export { StackHeader } from './StackHeader';

const uiStyles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: 10,
  },
  helper: { fontSize: 12, fontWeight: '500', marginTop: 4 },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 25, 21, 0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    overflow: 'hidden',
  },
  grabberWrap: { alignItems: 'center', paddingTop: 10, paddingBottom: 4 },
  grabber: { width: 40, height: 4, borderRadius: 2 },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  toastWrap: {
    position: 'absolute',
    top: 56,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    maxWidth: '100%',
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
});
