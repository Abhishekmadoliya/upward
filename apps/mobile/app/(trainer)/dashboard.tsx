import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Users, Activity, MessageSquare, ClipboardCheck } from 'lucide-react-native';
import { Screen, Card, Badge, SectionHeader, Skeleton } from '../../src/components/ui';
import { forestTheme } from '../../src/theme/tokens';
import { useMobileApiClient } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';

export default function TrainerDashboardScreen() {
  const api = useMobileApiClient();
  const currentUser = useAppStore((s) => s.currentUser);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    stats: { activeClients: number; adherence7d: number; checkInsDue: number; unreadMessages: number };
    needsAttention: { clientId: string; userId: string; name: string; reason: string; chip: string }[];
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getTrainerDashboard();
      setData(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen theme={forestTheme} refreshing={loading} onRefresh={load}>
      <Text style={styles.eyebrow}>COACH CONSOLE</Text>
      <Text style={styles.title}>Welcome, {(currentUser?.name || 'Coach').split(/\s+/)[0]}</Text>

      {loading ? (
        <View style={{ gap: 12, marginTop: 14 }}>
          <Skeleton height={92} radius={14} theme={forestTheme} />
          <Skeleton height={92} radius={14} theme={forestTheme} />
        </View>
      ) : (
        <>
          <View style={styles.kpiGrid}>
            {[
              { label: 'Active Clients', value: data?.stats.activeClients ?? 0, icon: Users },
              { label: '7d Adherence', value: `${Math.round(data?.stats.adherence7d ?? 0)}%`, icon: Activity },
              { label: 'Check-ins Due', value: data?.stats.checkInsDue ?? 0, icon: ClipboardCheck },
              { label: 'Unread Msgs', value: data?.stats.unreadMessages ?? 0, icon: MessageSquare },
            ].map((kpi) => (
              <Card key={kpi.label} theme={forestTheme} style={styles.kpiCard}>
                <kpi.icon size={16} color={forestTheme.primary} />
                <Text style={styles.kpiVal}>{kpi.value}</Text>
                <Text style={styles.kpiLabel}>{kpi.label}</Text>
              </Card>
            ))}
          </View>

          <SectionHeader title="Needs Attention" theme={forestTheme} />
          {(data?.needsAttention || []).length === 0 ? (
            <Card theme={forestTheme}>
              <Text style={{ fontSize: 13, color: forestTheme.inkMuted }}>
                All active clients are on track right now.
              </Text>
            </Card>
          ) : (
            <View style={{ gap: 8 }}>
              {data!.needsAttention.map((item) => (
                <Card key={item.clientId} theme={forestTheme} style={styles.attnRow}>
                  <AlertTriangle size={16} color={forestTheme.warning} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: forestTheme.ink }}>{item.name}</Text>
                    <Text style={{ fontSize: 12, color: forestTheme.inkMuted }}>{item.reason}</Text>
                  </View>
                  <Badge label={item.chip} tone="warning" theme={forestTheme} />
                </Card>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontSize: 11, fontWeight: '800', color: '#0D8075', letterSpacing: 1, marginTop: 6 },
  title: { fontSize: 24, fontWeight: '800', color: '#10251F', marginTop: 4, letterSpacing: -0.4 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  kpiCard: { width: '48%', padding: 14, gap: 4 },
  kpiVal: { fontSize: 24, fontWeight: '800', color: '#10251F', marginTop: 4 },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: '#5C706A' },
  attnRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13 },
});
