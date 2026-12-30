import React, { useCallback, useEffect, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Search, ExternalLink, Plus } from 'lucide-react-native';
import { MuscleGroup } from '@fitpro/constants';
import type { Exercise } from '@fitpro/shared-types';
import { Screen, Card, Badge, Button, Chip, Input, SheetModal, Skeleton } from '../../src/components/ui';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { FadeInUp, PulseView } from '../../src/components/ui/Motion';
import { SubtleHeaderPattern } from '../../src/components/visuals/VectorArt';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { getMuscleFallbackSource, resolveImageSource } from '../../src/lib/localMedia';
import { extractYouTubeThumbnail } from '../../src/lib/media';
import { useAppStore } from '../../src/store/useAppStore';

const MUSCLES = ['all', ...Object.values(MuscleGroup)];

export default function ExercisesScreen() {
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('all');
  const [items, setItems] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState('Dumbbells');
  const [newMuscle, setNewMuscle] = useState<MuscleGroup>(MuscleGroup.CHEST);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getExercises({
        q: query.trim() || undefined,
        muscleGroup: muscle === 'all' ? undefined : muscle,
        limit: 80,
      });
      setItems(res.data || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [api, muscle, query, showToast]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  const handleCreate = async () => {
    if (name.trim().length < 2) {
      showToast('Enter an exercise name.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.createMyExercise({
        name: name.trim(),
        muscleGroup: newMuscle,
        equipment: equipment.trim() || 'Bodyweight',
      });
      setCreateOpen(false);
      setName('');
      showToast('Custom exercise added!');
      void load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen theme={emeraldTheme}>
      <View style={styles.decor} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>
      <StackHeader
        title="Exercise Library"
        subtitle={`${items.length} exercises available`}
        right={
          <TouchableOpacity onPress={() => setCreateOpen(true)} style={styles.addBtn}>
            <Plus size={19} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />

      <Input
        placeholder="Search squat, push-up, bench..."
        value={query}
        onChangeText={setQuery}
        left={<Search size={17} color={emeraldTheme.inkMuted} />}
        theme={emeraldTheme}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 14 }}>
        {MUSCLES.map((m) => (
          <Chip
            key={m}
            label={m.replace('_', ' ')}
            selected={muscle === m}
            onPress={() => setMuscle(m)}
            theme={emeraldTheme}
          />
        ))}
      </ScrollView>

      {loading ? (
        <PulseView style={{ gap: 10 }}>
          <Skeleton height={78} radius={18} />
          <Skeleton height={78} radius={18} />
          <Skeleton height={78} radius={18} />
        </PulseView>
      ) : (
        <View style={{ gap: 10 }}>
          {items.map((ex, idx) => {
            const imgSrc =
              resolveImageSource((ex as any).imageUrl) ||
              resolveImageSource(ex.media?.thumbnailUrl) ||
              resolveImageSource(extractYouTubeThumbnail(ex.videoUrl)) ||
              getMuscleFallbackSource(ex.muscleGroup);

            return (
              <FadeInUp key={ex.id || (ex as any)._id || idx} delay={Math.min(idx * 25, 250)}>
                <Card theme={emeraldTheme} style={styles.row}>
                  <Image source={imgSrc} style={styles.thumb} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: emeraldTheme.ink }}>{ex.name}</Text>
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 5, flexWrap: 'wrap' }}>
                      <Badge label={ex.muscleGroup.replace('_', ' ')} tone="primary" theme={emeraldTheme} />
                      <Badge label={ex.equipment} tone="neutral" theme={emeraldTheme} />
                    </View>
                  </View>
                  {ex.videoUrl ? (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(ex.videoUrl!).catch(() => {})}
                      style={styles.videoBtn}
                    >
                      <ExternalLink size={15} color={emeraldTheme.accent} />
                    </TouchableOpacity>
                  ) : null}
                </Card>
              </FadeInUp>
            );
          })}
        </View>
      )}

      <SheetModal visible={createOpen} onClose={() => setCreateOpen(false)} title="Add Custom Exercise" theme={emeraldTheme}>
        <Input label="Exercise name" placeholder="Cable Lateral Raise" value={name} onChangeText={setName} theme={emeraldTheme} />
        <Input label="Equipment" placeholder="Cable, Dumbbells, Bodyweight" value={equipment} onChangeText={setEquipment} theme={emeraldTheme} />
        <Text style={{ fontSize: 13, fontWeight: '700', color: emeraldTheme.inkSecondary, marginBottom: 8 }}>Muscle group</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
          {Object.values(MuscleGroup).map((m) => (
            <Chip key={m} label={m.replace('_', ' ')} selected={newMuscle === m} onPress={() => setNewMuscle(m)} theme={emeraldTheme} />
          ))}
        </View>
        <Button label="Save Exercise" onPress={handleCreate} loading={saving} size="lg" />
      </SheetModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  decor: { position: 'absolute', top: 0, left: 0, right: 0, height: 170 },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#4EA854', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  thumb: { width: 56, height: 56, borderRadius: 14, backgroundColor: '#EFF4F2' },
  videoBtn: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#EBF2FF', alignItems: 'center', justifyContent: 'center' },
});
