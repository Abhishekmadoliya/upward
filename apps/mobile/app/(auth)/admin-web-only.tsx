import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { ShieldAlert, LogOut } from 'lucide-react-native';
import { Screen, Card, Button } from '../../src/components/ui';
import { forestTheme } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';

export default function AdminWebOnlyScreen() {
  const { signOut } = useAuth();
  const router = useRouter();
  const resetSession = useAppStore((s) => s.resetSession);

  return (
    <Screen theme={forestTheme} contentStyle={styles.center}>
      <Card theme={forestTheme} style={{ width: '100%', padding: 24, alignItems: 'center' }}>
        <View style={styles.iconWrap}>
          <ShieldAlert size={30} color={forestTheme.primary} />
        </View>
        <Text style={styles.title}>Admin Console is Web-Only</Text>
        <Text style={styles.desc}>
          Your account has administrator privileges. Please use the Upward Admin Panel on desktop to manage users, trainers, foods, exercises, and media assets.
        </Text>
        <Button
          label="Sign out"
          theme={forestTheme}
          icon={<LogOut size={16} color="#FFFFFF" />}
          style={{ marginTop: 22 }}
          onPress={async () => {
            await signOut();
            resetSession();
            router.replace('/(auth)/sign-in');
          }}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#E6F4F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 20, fontWeight: '800', color: '#10251F', textAlign: 'center' },
  desc: { fontSize: 13, color: '#5C706A', textAlign: 'center', marginTop: 8, lineHeight: 20 },
});
