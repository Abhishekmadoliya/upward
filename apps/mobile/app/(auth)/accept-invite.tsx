import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, useUser } from '@clerk/clerk-expo';
import * as SecureStore from 'expo-secure-store';
import { Sparkles, AlertTriangle, LogOut } from 'lucide-react-native';
import { Screen, Card, Button } from '../../src/components/ui';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';
import { INVITE_TOKEN_STORAGE_KEY } from '../_layout';

export default function AcceptInviteScreen() {
  const router = useRouter();
  const api = useMobileApiClient();
  const { signOut } = useAuth();
  const { user } = useUser();
  const pendingInviteToken = useAppStore((s) => s.pendingInviteToken);
  const setPendingInviteToken = useAppStore((s) => s.setPendingInviteToken);
  const showToast = useAppStore((s) => s.showToast);

  const [inviteInfo, setInviteInfo] = useState<{ name?: string; email?: string; goal?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearToken = async () => {
    setPendingInviteToken(null);
    await SecureStore.deleteItemAsync(INVITE_TOKEN_STORAGE_KEY).catch(() => {});
  };

  useEffect(() => {
    if (!pendingInviteToken) {
      router.replace('/');
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const res = await api.getInviteByToken(pendingInviteToken);
        setInviteInfo(res.data);
      } catch (err) {
        setError(extractErrorMessage(err, 'This invite link is invalid or has expired.'));
      } finally {
        setLoading(false);
      }
    })();
  }, [api, pendingInviteToken, router]);

  const handleAccept = async () => {
    if (!pendingInviteToken) return;
    setAccepting(true);
    setError(null);
    try {
      await api.acceptInvite(pendingInviteToken);
      await clearToken();
      await user?.reload().catch(() => {});
      showToast('Connected with your coach!');
      router.replace('/(auth)/client-intake');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setAccepting(false);
    }
  };

  return (
    <Screen theme={emeraldTheme} contentStyle={styles.center}>
      <Card theme={emeraldTheme} style={{ width: '100%', alignItems: 'center', padding: 24 }}>
        <View style={[styles.iconCircle, { backgroundColor: error ? emeraldTheme.dangerSoft : emeraldTheme.primarySoft }]}>
          {error ? (
            <AlertTriangle size={28} color={emeraldTheme.danger} />
          ) : (
            <Sparkles size={28} color={emeraldTheme.primaryDark} />
          )}
        </View>

        <Text style={styles.title}>{error ? 'Invite issue' : 'You have a coach invite'}</Text>

        {loading ? (
          <ActivityIndicator size="large" color={emeraldTheme.primary} style={{ marginVertical: 24 }} />
        ) : (
          <>
            {inviteInfo ? (
              <View style={styles.infoBox}>
                {inviteInfo.name ? <Text style={styles.infoLine}>Invited as: {inviteInfo.name}</Text> : null}
                {inviteInfo.email ? <Text style={styles.infoLine}>Account: {inviteInfo.email}</Text> : null}
                {inviteInfo.goal ? <Text style={styles.infoLine}>Goal: {inviteInfo.goal}</Text> : null}
              </View>
            ) : null}

            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : (
              <Text style={styles.desc}>
                Accepting links your Upward account directly to your trainer so your workout and diet plans appear automatically.
              </Text>
            )}

            <View style={{ width: '100%', gap: 10, marginTop: 18 }}>
              {!error ? (
                <Button label="Accept & Connect" onPress={handleAccept} loading={accepting} size="lg" />
              ) : (
                <Button
                  label="Switch account"
                  icon={<LogOut size={16} color="#FFFFFF" />}
                  onPress={async () => {
                    await signOut();
                    router.replace('/(auth)/sign-in');
                  }}
                />
              )}
              <Button
                label="Skip for now"
                variant="outline"
                onPress={async () => {
                  await clearToken();
                  router.replace('/');
                }}
              />
            </View>
          </>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  iconCircle: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800', color: '#101828', textAlign: 'center' },
  desc: { fontSize: 14, color: '#667085', textAlign: 'center', marginTop: 10, lineHeight: 20 },
  errorText: { fontSize: 13, color: '#B91C1C', textAlign: 'center', marginTop: 10, lineHeight: 19, fontWeight: '600' },
  infoBox: {
    width: '100%',
    backgroundColor: '#F4F7F5',
    borderRadius: 14,
    padding: 14,
    marginTop: 14,
    gap: 4,
  },
  infoLine: { fontSize: 13, fontWeight: '600', color: '#344054' },
});
