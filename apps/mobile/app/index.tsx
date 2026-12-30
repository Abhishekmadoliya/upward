import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { UserRole } from '@fitpro/constants';
import { WifiOff } from 'lucide-react-native';
import { API_BASE_URL, extractErrorMessage, useMobileApiClient } from '../src/lib/api';
import { useAppStore } from '../src/store/useAppStore';
import { Button } from '../src/components/ui';
import { emeraldTheme } from '../src/theme/tokens';

export default function IndexGateway() {
  const router = useRouter();
  const { isSignedIn, isLoaded, signOut } = useAuth();
  const { user } = useUser();
  const api = useMobileApiClient();
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);
  const setHealthProfile = useAppStore((s) => s.setHealthProfile);
  const pendingInviteToken = useAppStore((s) => s.pendingInviteToken);

  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const resolveRoute = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.replace('/(auth)/sign-in');
      return;
    }

    setError(null);
    setChecking(true);
    try {
      const meRes = await api.getMe();
      const me = meRes.data;
      setCurrentUser(me);

      if (pendingInviteToken) {
        router.replace('/(auth)/accept-invite');
        return;
      }

      const effectiveRole = (me?.role || (user?.publicMetadata?.role as UserRole | undefined) || null) as
        | UserRole
        | null;

      if (!effectiveRole) {
        router.replace('/(auth)/role-selection');
        return;
      }

      if (effectiveRole === UserRole.ADMIN) {
        router.replace('/(auth)/admin-web-only');
        return;
      }

      if (effectiveRole === UserRole.TRAINER) {
        router.replace('/(trainer)/dashboard');
        return;
      }

      // Client role: softly check if health intake is completed
      try {
        const hpRes = await api.getMyHealthProfile();
        setHealthProfile(hpRes.data || null);
      } catch {
        setHealthProfile(null);
      }
      router.replace('/(client)');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setChecking(false);
    }
  }, [api, isLoaded, isSignedIn, pendingInviteToken, router, setCurrentUser, setHealthProfile, user]);

  useEffect(() => {
    void resolveRoute();
  }, [resolveRoute]);

  return (
    <View style={styles.root}>
      <View style={styles.brandMark}>
        <Text style={styles.brandInitials}>FP</Text>
      </View>
      <Text style={styles.brandTitle}>Upward</Text>
      <Text style={styles.brandSubtitle}>Coaching & Daily Performance</Text>

      {error ? (
        <View style={styles.errorCard}>
          <WifiOff size={22} color="#FCA5A5" />
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.apiHint}>{API_BASE_URL}</Text>
          <View style={{ width: '100%', gap: 10, marginTop: 8 }}>
            <Button label="Retry connection" onPress={resolveRoute} theme={emeraldTheme} loading={checking} />
            <Button
              label="Sign out"
              variant="outline"
              theme={emeraldTheme}
              style={{ backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.2)' }}
              textStyle={{ color: '#FFFFFF' }}
              onPress={async () => {
                await signOut();
                router.replace('/(auth)/sign-in');
              }}
            />
          </View>
        </View>
      ) : (
        <ActivityIndicator size="large" color="#4EA854" style={{ marginTop: 28 }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B1915',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  brandMark: {
    width: 78,
    height: 78,
    borderRadius: 26,
    backgroundColor: '#4EA854',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  brandInitials: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -1,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  brandSubtitle: {
    color: '#9CB3AA',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 4,
  },
  errorCard: {
    marginTop: 28,
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    gap: 8,
  },
  errorText: {
    color: '#F3F4F6',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  apiHint: {
    color: '#86A398',
    fontSize: 11,
    fontWeight: '600',
  },
});
