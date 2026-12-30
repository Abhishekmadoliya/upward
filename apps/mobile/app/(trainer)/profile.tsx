import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { LogOut, Globe, Layers } from 'lucide-react-native';
import { Screen, Card, Button, Avatar } from '../../src/components/ui';
import { forestTheme } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';

export default function TrainerProfileScreen() {
  const { signOut } = useAuth();
  const router = useRouter();
  const currentUser = useAppStore((s) => s.currentUser);
  const resetSession = useAppStore((s) => s.resetSession);

  return (
    <Screen theme={forestTheme}>
      <Text style={{ fontSize: 24, fontWeight: '800', color: forestTheme.ink, marginTop: 8, marginBottom: 14 }}>
        More
      </Text>
      <Card theme={forestTheme} style={styles.identity}>
        <Avatar name={currentUser?.name} size={48} theme={forestTheme} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: forestTheme.ink }}>
            {currentUser?.name || 'Coach'}
          </Text>
          <Text style={{ fontSize: 12, color: forestTheme.inkMuted }}>Trainer Account</Text>
        </View>
      </Card>

      <Card theme={forestTheme} style={{ marginTop: 12, gap: 10 }}>
        <View style={styles.row}>
          <Layers size={18} color={forestTheme.primary} />
          <Text style={styles.rowText}>Templates & Quick Assign (Phase 4)</Text>
        </View>
        <View style={styles.row}>
          <Globe size={18} color={forestTheme.primary} />
          <Text style={styles.rowText}>Website Studio stays on Upward Web</Text>
        </View>
      </Card>

      <Button
        label="Sign Out"
        theme={forestTheme}
        variant="dark"
        icon={<LogOut size={16} color="#FFFFFF" />}
        style={{ marginTop: 20 }}
        onPress={async () => {
          await signOut();
          resetSession();
          router.replace('/(auth)/sign-in');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  rowText: { fontSize: 14, fontWeight: '600', color: '#2C423B' },
});
