import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useUser, useAuth } from '@clerk/clerk-expo';
import { UserRole } from '@fitpro/constants';
import { Activity, ClipboardList, Check, ArrowRight, LogOut } from 'lucide-react-native';
import { Screen, Button } from '../../src/components/ui';
import { emeraldTheme, forestTheme, shadowCard } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';

export default function RoleSelectionScreen() {
  const router = useRouter();
  const { user } = useUser();
  const { signOut } = useAuth();
  const api = useMobileApiClient();
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);
  const showToast = useAppStore((s) => s.showToast);

  const [selected, setSelected] = useState<UserRole>(UserRole.CLIENT);
  const [saving, setSaving] = useState(false);

  const handleContinue = async () => {
    setSaving(true);
    try {
      const res = await api.setRole(selected);
      setCurrentUser(res.data);
      await user?.reload().catch(() => {});
      if (selected === UserRole.TRAINER) {
        router.replace('/(auth)/trainer-setup');
      } else {
        router.replace('/(auth)/client-intake');
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen theme={emeraldTheme} contentStyle={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.stepPill}>One-time setup</Text>
        <TouchableOpacity
          onPress={async () => {
            await signOut();
            router.replace('/(auth)/sign-in');
          }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
        >
          <LogOut size={15} color={emeraldTheme.inkMuted} />
          <Text style={{ fontSize: 13, fontWeight: '600', color: emeraldTheme.inkMuted }}>Sign out</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>How will you use Upward?</Text>
      <Text style={styles.subtitle}>
        Choose your account role. This is locked after setup so your workspace stays clean and private.
      </Text>

      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => setSelected(UserRole.CLIENT)}
        style={[
          styles.card,
          shadowCard,
          selected === UserRole.CLIENT && {
            borderColor: emeraldTheme.primary,
            borderWidth: 2,
            backgroundColor: emeraldTheme.surfaceTint,
          },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: emeraldTheme.primarySoft }]}>
          <Activity size={24} color={emeraldTheme.primaryDark} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.roleTitle}>I'm a Client</Text>
          <Text style={styles.roleDesc}>
            Track workouts, Indian meals, weight, PRs, and habits — solo or connected with your coach.
          </Text>
        </View>
        <View
          style={[
            styles.radio,
            selected === UserRole.CLIENT && { backgroundColor: emeraldTheme.primary, borderColor: emeraldTheme.primary },
          ]}
        >
          {selected === UserRole.CLIENT ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => setSelected(UserRole.TRAINER)}
        style={[
          styles.card,
          shadowCard,
          selected === UserRole.TRAINER && {
            borderColor: forestTheme.primary,
            borderWidth: 2,
            backgroundColor: forestTheme.surfaceTint,
          },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: forestTheme.primarySoft }]}>
          <ClipboardList size={24} color={forestTheme.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.roleTitle}>I'm a Coach / Trainer</Text>
          <Text style={styles.roleDesc}>
            Manage clients, monitor adherence, chat live, respond to check-ins, and capture leads from your site.
          </Text>
        </View>
        <View
          style={[
            styles.radio,
            selected === UserRole.TRAINER && { backgroundColor: forestTheme.primary, borderColor: forestTheme.primary },
          ]}
        >
          {selected === UserRole.TRAINER ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
        </View>
      </TouchableOpacity>

      <View style={{ marginTop: 28 }}>
        <Button
          label={selected === UserRole.CLIENT ? 'Continue as Client' : 'Continue as Trainer'}
          onPress={handleContinue}
          loading={saving}
          size="lg"
          theme={selected === UserRole.TRAINER ? forestTheme : emeraldTheme}
          icon={<ArrowRight size={18} color="#FFFFFF" />}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 24 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  stepPill: {
    fontSize: 12,
    fontWeight: '700',
    color: '#38843D',
    backgroundColor: '#E8F6E9',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  title: { fontSize: 28, fontWeight: '800', color: '#101828', letterSpacing: -0.6 },
  subtitle: { fontSize: 14, color: '#667085', marginTop: 8, marginBottom: 28, lineHeight: 20 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#E4ECE6',
    padding: 18,
    marginBottom: 14,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTitle: { fontSize: 17, fontWeight: '800', color: '#101828' },
  roleDesc: { fontSize: 13, color: '#667085', lineHeight: 18, marginTop: 4 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#CFDCD2',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
