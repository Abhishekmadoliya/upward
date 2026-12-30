import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Dimensions, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import {
  Camera,
  Trophy,
  ClipboardCheck,
  Footprints,
  Settings,
  Plus,
  Scale,
  Lock,
} from 'lucide-react-native';
import type { CheckIn, PersonalRecord, ProgressEntry } from '@fitpro/shared-types';
import { Screen, Card, Badge, Button, Input, SectionHeader, SheetModal, Skeleton } from '../../src/components/ui';
import { FadeInUp, PulseView } from '../../src/components/ui/Motion';
import { SubtleHeaderPattern, VectorTrendArt } from '../../src/components/visuals/VectorArt';
import { TrendLineChart } from '../../src/components/charts/SvgCharts';
import { emeraldTheme, tabularNums } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { uploadToCloudinary } from '../../src/lib/mediaUpload';
import { toISODate } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

const CHART_WIDTH = Math.min(360, Dimensions.get('window').width - 64);

export default function ClientProgressTab() {
  const router = useRouter();
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [prs, setPrs] = useState<PersonalRecord[]>([]);

  const [logOpen, setLogOpen] = useState(false);
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [chest, setChest] = useState('');
  const [arms, setArms] = useState('');
  const [hips, setHips] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const [pRes, prRes] = await Promise.allSettled([
          api.getMyProgress(),
          api.getPersonalRecords(),
        ]);
        if (pRes.status === 'fulfilled') {
          setEntries(pRes.value.data.entries || []);
          setCheckIns(pRes.value.data.checkIns || []);
        }
        if (prRes.status === 'fulfilled') {
          setPrs(prRes.value.data || []);
        }
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [api, showToast]
  );

  useEffect(() => {
    void load();
  }, [load]);

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => a.date.localeCompare(b.date)),
    [entries]
  );

  const latest = sortedEntries[sortedEntries.length - 1];
  const first = sortedEntries[0];
  const weightDelta = latest && first ? latest.weightKg - first.weightKg : 0;

  const chartData = useMemo(
    () => sortedEntries.slice(-12).map((e) => ({ label: e.date.slice(5), value: e.weightKg })),
    [sortedEntries]
  );

  const photos = useMemo(() => {
    const urls: { url: string; date: string }[] = [];
    for (const e of [...sortedEntries].reverse()) {
      const list = e.signedPhotoUrls || e.photoUrls || [];
      for (const u of list) {
        if (u && u.startsWith('http')) urls.push({ url: u, date: e.date });
      }
    }
    return urls;
  }, [sortedEntries]);

  const handleSaveEntry = async () => {
    const w = Number(weight);
    if (!w || w < 20 || w > 350) {
      showToast('Enter a valid weight in kg.', 'error');
      return;
    }
    setSaving(true);
    try {
      const measurements: Record<string, number> = {};
      if (Number(waist) > 0) measurements.waistCm = Number(waist);
      if (Number(chest) > 0) measurements.chestCm = Number(chest);
      if (Number(arms) > 0) measurements.armsCm = Number(arms);
      if (Number(hips) > 0) measurements.hipsCm = Number(hips);

      await api.logProgress({
        date: toISODate(),
        weightKg: w,
        ...(Object.keys(measurements).length ? { measurements } : {}),
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setLogOpen(false);
      setWeight('');
      setWaist('');
      setChest('');
      setArms('');
      setHips('');
      showToast('Progress entry saved!');
      void load(true);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePickPhoto = async (fromCamera: boolean) => {
    try {
      const perm = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('Permission is required to upload progress photos.', 'error');
        return;
      }
      const picked = fromCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.78 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.78 });
      if (picked.canceled || !picked.assets?.[0]) return;

      const asset = picked.assets[0];
      setUploadingPhoto(true);
      const sigRes = await api.getProgressPhotoSignature();
      const uploaded = await uploadToCloudinary({
        localUri: asset.uri,
        mimeType: asset.mimeType || 'image/jpeg',
        fileName: asset.fileName || `progress-${Date.now()}.jpg`,
        signature: sigRes.data,
      });

      const currentWeight = latest?.weightKg || 70;
      await api.logProgress({
        date: toISODate(),
        weightKg: currentWeight,
        photoUrls: [uploaded.secureUrl],
        photoKeys: [uploaded.publicId],
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Private progress photo uploaded!');
      void load(true);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <Screen
      theme={emeraldTheme}
      hasFloatingTabBar
      refreshing={refreshing}
      onRefresh={() => load(true)}
    >
      <View style={styles.headerDecor} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>

      <FadeInUp delay={0}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Progress</Text>
            <Text style={styles.subtitle}>Trends, PRs, check-ins & private photos</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(client-stack)/profile')}
            style={styles.iconCircle}
          >
            <Settings size={19} color={emeraldTheme.ink} />
          </TouchableOpacity>
        </View>
      </FadeInUp>

      <FadeInUp delay={50}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, paddingVertical: 14 }}
        >
          <TouchableOpacity onPress={() => setLogOpen(true)} style={styles.toolChip}>
            <Scale size={15} color={emeraldTheme.primaryDark} />
            <Text style={styles.toolLabel}>Log Weight</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/(client-stack)/check-in')} style={styles.toolChip}>
            <ClipboardCheck size={15} color="#2563EB" />
            <Text style={styles.toolLabel}>Check-in</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/(client-stack)/activity')} style={styles.toolChip}>
            <Footprints size={15} color="#D97706" />
            <Text style={styles.toolLabel}>Activity</Text>
          </TouchableOpacity>
        </ScrollView>
      </FadeInUp>

      {loading ? (
        <PulseView style={{ gap: 12 }}>
          <Skeleton height={220} radius={24} />
          <Skeleton height={120} radius={24} />
        </PulseView>
      ) : (
        <>
          <FadeInUp delay={100}>
            <Card theme={emeraldTheme}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <View>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: emeraldTheme.inkMuted, letterSpacing: 0.6 }}>
                    CURRENT WEIGHT
                  </Text>
                  <Text style={[{ fontSize: 32, fontWeight: '800', color: emeraldTheme.ink, letterSpacing: -0.7 }, tabularNums]}>
                    {latest ? `${latest.weightKg} kg` : '--'}
                  </Text>
                </View>
                {sortedEntries.length >= 2 ? (
                  <Badge
                    label={`${weightDelta > 0 ? '+' : ''}${weightDelta.toFixed(1)} kg`}
                    tone={weightDelta <= 0 ? 'success' : 'warning'}
                    theme={emeraldTheme}
                  />
                ) : null}
              </View>
              {chartData.length > 0 ? (
                <TrendLineChart data={chartData} width={CHART_WIDTH} height={170} color={emeraldTheme.primary} />
              ) : (
                <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                  <VectorTrendArt size={84} />
                  <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, marginTop: 10, marginBottom: 12 }}>
                    Log your first weight to see your trend curve.
                  </Text>
                  <Button label="Log First Weight" size="sm" fullWidth={false} onPress={() => setLogOpen(true)} />
                </View>
              )}
            </Card>
          </FadeInUp>

          <FadeInUp delay={150}>
            <SectionHeader title="Private Progress Photos" theme={emeraldTheme} />
            <Card theme={emeraldTheme}>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: photos.length ? 14 : 0 }}>
                <Button
                  label="Take Photo"
                  size="sm"
                  icon={<Camera size={15} color="#FFFFFF" />}
                  onPress={() => handlePickPhoto(true)}
                  loading={uploadingPhoto}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Gallery"
                  size="sm"
                  variant="secondary"
                  icon={<Plus size={15} color={emeraldTheme.primaryDark} />}
                  onPress={() => handlePickPhoto(false)}
                  loading={uploadingPhoto}
                  style={{ flex: 1 }}
                />
              </View>
              {photos.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {photos.map((p, idx) => (
                    <View key={`${p.url}-${idx}`} style={styles.photoCard}>
                      <View style={styles.photoFrame}>
                        <Image source={{ uri: p.url }} style={styles.photoImg} />
                        <View style={styles.photoDateChip}>
                          <Text style={styles.photoDateText}>{p.date}</Text>
                        </View>
                        <View style={styles.lockChip}>
                          <Lock size={9} color="#FFFFFF" />
                          <Text style={styles.lockChipText}>Coach-only</Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
                  <Lock size={12} color={emeraldTheme.inkMuted} />
                  <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted }}>
                    Strictly private — visible only to you and your assigned coach.
                  </Text>
                </View>
              )}
            </Card>
          </FadeInUp>

          {checkIns[0] ? (
            <FadeInUp delay={200}>
              <SectionHeader
                title="Latest Weekly Check-in"
                actionLabel="New Check-in"
                onAction={() => router.push('/(client-stack)/check-in')}
                theme={emeraldTheme}
              />
              <Card theme={emeraldTheme} tinted={Boolean(checkIns[0].trainerFeedback)}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: emeraldTheme.ink }}>
                  Week of {checkIns[0].weekOf}
                </Text>
                <Text style={{ fontSize: 12, color: emeraldTheme.inkSecondary, marginTop: 4 }}>
                  Energy {checkIns[0].energyLevel}/5 · Sleep {checkIns[0].sleepQuality}/5 · Adherence {checkIns[0].planAdherenceSelfScore}/5
                </Text>
                {checkIns[0].trainerFeedback ? (
                  <View style={styles.feedbackBox}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: emeraldTheme.primaryDark, marginBottom: 3 }}>
                      COACH FEEDBACK
                    </Text>
                    <Text style={{ fontSize: 13, color: emeraldTheme.ink, lineHeight: 19 }}>
                      {checkIns[0].trainerFeedback}
                    </Text>
                  </View>
                ) : null}
              </Card>
            </FadeInUp>
          ) : null}

          <FadeInUp delay={240}>
            <SectionHeader title="Personal Records (PRs)" theme={emeraldTheme} />
            {prs.length === 0 ? (
              <Card theme={emeraldTheme}>
                <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, textAlign: 'center' }}>
                  Complete workouts with weights & reps to unlock automatic PR tracking.
                </Text>
              </Card>
            ) : (
              <View style={{ gap: 8 }}>
                {prs.slice(0, 6).map((pr) => (
                  <Card key={pr.exerciseId} theme={emeraldTheme} style={styles.prRow}>
                    <View style={styles.prIcon}>
                      <Trophy size={17} color="#D97706" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: emeraldTheme.ink }}>
                        {pr.exerciseName}
                      </Text>
                      <Text style={[{ fontSize: 12, color: emeraldTheme.inkMuted }, tabularNums]}>
                        Est. 1RM: {Math.round(pr.estimated1RM)} kg · {pr.achievedDate}
                      </Text>
                    </View>
                    <Badge label={`${pr.maxWeightKg} kg`} tone="warning" theme={emeraldTheme} />
                  </Card>
                ))}
              </View>
            )}
          </FadeInUp>
        </>
      )}

      <SheetModal visible={logOpen} onClose={() => setLogOpen(false)} title="Log weight & measurements" theme={emeraldTheme}>
        <Input label="Body weight (kg) *" placeholder="70.5" keyboardType="decimal-pad" value={weight} onChangeText={setWeight} theme={emeraldTheme} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Waist (cm)" keyboardType="decimal-pad" value={waist} onChangeText={setWaist} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
          <Input label="Chest (cm)" keyboardType="decimal-pad" value={chest} onChangeText={setChest} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Arms (cm)" keyboardType="decimal-pad" value={arms} onChangeText={setArms} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
          <Input label="Hips (cm)" keyboardType="decimal-pad" value={hips} onChangeText={setHips} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
        </View>
        <Button label="Save Entry" onPress={handleSaveEntry} loading={saving} size="lg" />
      </SheetModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerDecor: { position: 'absolute', top: -12, left: -16, right: -16, height: 180 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  title: { fontSize: 28, fontWeight: '800', color: '#101828', letterSpacing: -0.6 },
  subtitle: { fontSize: 13, color: '#667085', fontWeight: '600', marginTop: 1 },
  iconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  toolChip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999 },
  toolLabel: { fontSize: 13, fontWeight: '700', color: '#101828' },
  photoCard: { alignItems: 'center' },
  photoFrame: { width: 126, height: 158, borderRadius: 18, overflow: 'hidden', backgroundColor: '#EFF4F2', position: 'relative' },
  photoImg: { width: '100%', height: '100%' },
  photoDateChip: { position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(16,24,40,0.72)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  photoDateText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  lockChip: { position: 'absolute', bottom: 8, left: 8, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(16,24,40,0.72)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999 },
  lockChipText: { fontSize: 9.5, fontWeight: '700', color: '#FFFFFF' },
  feedbackBox: { marginTop: 12, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#CFE5D2' },
  prRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  prIcon: { width: 38, height: 38, borderRadius: 14, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' },
});
