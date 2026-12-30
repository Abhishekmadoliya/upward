import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { emeraldTheme, FitProTheme } from '../../theme/tokens';

export function StackHeader({
  title,
  subtitle,
  right,
  theme = emeraldTheme,
  onBack,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  theme?: FitProTheme;
  onBack?: () => void;
}) {
  const router = useRouter();
  return (
    <View style={styles.row}>
      <TouchableOpacity
        onPress={onBack || (() => router.back())}
        hitSlop={8}
        style={[
          styles.backBtn,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <ArrowLeft size={19} color={theme.ink} />
      </TouchableOpacity>
      <View style={{ flex: 1, marginHorizontal: 12 }}>
        <Text style={[styles.title, { color: theme.ink }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: theme.inkMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? right : <View style={{ width: 40 }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { fontSize: 12, fontWeight: '600', marginTop: 1 },
});
