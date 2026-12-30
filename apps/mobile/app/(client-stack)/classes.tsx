import React, { useEffect, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ExternalLink, Video, Clock, Flame } from 'lucide-react-native';
import type { GuidedClass } from '@fitpro/shared-types';
import { Screen, Card, Badge, Button, Chip, EmptyState, Skeleton } from '../../src/components/ui';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { FadeInUp, PulseView } from '../../src/components/ui/Motion';
import { SubtleHeaderPattern } from '../../src/components/visuals/VectorArt';
import { emeraldTheme, tabularNums } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { getClassFallbackSource, resolveImageSource } from '../../src/lib/localMedia';
import { useAppStore } from '../../src/store/useAppStore';

const CATEGORIES = ['all', 'strength', 'hiit', 'yoga', 'cardio', 'mobility'];

export default function ClassesScreen() {
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const [category, setCategory] = useState('all');
  const [classes, setClasses] = useState<GuidedClass[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await api.getGuidedClasses(category === 'all' ? undefined : { category });
        setClasses(res.data || []);
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [api, category, showToast]);

  return (
    <Screen theme={emeraldTheme}>
      <View style={styles.decor} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>
      <StackHeader title="Guided Classes" subtitle="Follow-along workouts & live sessions" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 14 }}>
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c[0].toUpperCase() + c.slice(1)}
            selected={category === c}
            onPress={() => setCategory(c)}
            theme={emeraldTheme}
          />
        ))}
      </ScrollView>

      {loading ? (
        <PulseView style={{ gap: 12 }}>
          <Skeleton height={220} radius={24} />
          <Skeleton height={220} radius={24} />
        </PulseView>
      ) : classes.length === 0 ? (
        <Card theme={emeraldTheme}>
          <EmptyState
            icon={<Video size={26} color={emeraldTheme.inkMuted} />}
            title="No classes found"
            description="Try another category or check back soon for new guided sessions."
            theme={emeraldTheme}
          />
        </Card>
      ) : (
        <View style={{ gap: 14 }}>
          {classes.map((cls, idx) => {
            const imgSrc =
              resolveImageSource(cls.thumbnailUrl) || getClassFallbackSource(cls.category);
            return (
              <FadeInUp key={cls.id || cls._id || idx} delay={idx * 55}>
                <Card theme={emeraldTheme} padded={false} style={{ overflow: 'hidden' }}>
                  <View style={{ position: 'relative' }}>
                    <Image source={imgSrc} style={styles.cover} resizeMode="cover" />
                    <View style={styles.overlayBadges}>
                      {cls.isLive ? (
                        <PulseView>
                          <Badge label="LIVE" tone="danger" theme={emeraldTheme} />
                        </PulseView>
                      ) : (
                        <View />
                      )}
                      <Badge label={cls.category.toUpperCase()} tone="primary" theme={emeraldTheme} />
                    </View>
                  </View>
                  <View style={{ padding: 14 }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: emeraldTheme.ink }}>
                      {cls.title}
                    </Text>
                    <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted, marginTop: 2 }}>
                      with {cls.instructorName} · {cls.level}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
                      <View style={styles.metaItem}>
                        <Clock size={13} color={emeraldTheme.inkSecondary} />
                        <Text style={[styles.metaText, tabularNums]}>{cls.durationMinutes} min</Text>
                      </View>
                      {cls.caloriesEstimate ? (
                        <View style={styles.metaItem}>
                          <Flame size={13} color="#EA580C" />
                          <Text style={[styles.metaText, tabularNums]}>~{cls.caloriesEstimate} kcal</Text>
                        </View>
                      ) : null}
                    </View>
                    {cls.liveUrl || cls.videoUrl ? (
                      <Button
                        label={cls.isLive ? 'Join Live Class' : 'Watch Session'}
                        size="sm"
                        icon={<ExternalLink size={14} color="#FFFFFF" />}
                        onPress={() => Linking.openURL((cls.liveUrl || cls.videoUrl)!).catch(() => {})}
                        style={{ marginTop: 12 }}
                      />
                    ) : null}
                  </View>
                </Card>
              </FadeInUp>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  decor: { position: 'absolute', top: 0, left: 0, right: 0, height: 170 },
  cover: { width: '100%', height: 158, backgroundColor: '#EFF4F2' },
  overlayBadges: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, fontWeight: '700', color: '#344054' },
});
