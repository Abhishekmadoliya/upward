import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Play,
  Timer,
  Video,
  BookOpen,
  Plus,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Layers,
} from 'lucide-react-native';
import type { OverloadSuggestion, WorkoutLog, WorkoutPlan } from '@fitpro/shared-types';
import { Screen, Card, Badge, Button, SectionHeader, Skeleton } from '../../src/components/ui';
import { FadeInUp, PulseView, ScalePress } from '../../src/components/ui/Motion';
import {
  DarkPhotoScrim,
  SubtleHeaderPattern,
  VectorDumbbellArt,
} from '../../src/components/visuals/VectorArt';
import { emeraldTheme, shadowHero, tabularNums } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import {
  getMuscleFallbackSource,
  getWorkoutHeroSource,
  resolveImageSource,
} from '../../src/lib/localMedia';
import { extractYouTubeThumbnail } from '../../src/lib/media';
import { getIsoWeekday, toISODate } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

export default function ClientWorkoutTab() {
  const router = useRouter();
  const api = useMobileApiClient();
  const activePlanSource = useAppStore((s) => s.activePlanSource);
  const showToast = useAppStore((s) => s.showToast);

  const today = toISODate();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [todayLog, setTodayLog] = useState<WorkoutLog | null>(null);
  const [overload, setOverload] = useState<Record<string, OverloadSuggestion>>({});
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [recentLogs, setRecentLogs] = useState<WorkoutLog[]>([]);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const [todayRes, logsRes] = await Promise.allSettled([
          api.getTodayWorkout(today, activePlanSource),
          api.getMyWorkoutLogs(8),
        ]);
        if (todayRes.status === 'fulfilled') {
          const p = todayRes.value.data.plan;
          setPlan(p);
          setTodayLog(todayRes.value.data.todayLog);
          setOverload(todayRes.value.data.overloadSuggestions || {});
          if (p?.days?.length) {
            const wd = getIsoWeekday(today);
            const foundIdx = p.days.findIndex((d) => d.dayOfWeek === wd);
            setSelectedDayIdx(foundIdx >= 0 ? foundIdx : 0);
          }
        }
        if (logsRes.status === 'fulfilled') {
          setRecentLogs(logsRes.value.data || []);
        }
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activePlanSource, api, showToast, today]
  );

  useEffect(() => {
    void load();
  }, [load]);

  const activeDay = useMemo(() => plan?.days?.[selectedDayIdx] || null, [plan, selectedDayIdx]);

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
            <Text style={styles.title}>Workout</Text>
            <Text style={styles.subtitle}>{plan?.name || 'Train & track sets'}</Text>
          </View>
          <ScalePress onPress={() => router.push('/(client-stack)/workout-plan-editor')}>
            <View style={styles.addBtn}>
              <Plus size={20} color="#FFFFFF" />
            </View>
          </ScalePress>
        </View>
      </FadeInUp>

      <FadeInUp delay={50}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: 14 }}
        >
          {[
            { label: 'My Plans', icon: Layers, route: '/(client-stack)/my-plans?tab=workout', bg: emeraldTheme.primarySoft, color: emeraldTheme.primaryDark },
            { label: 'Timers', icon: Timer, route: '/(client-stack)/timer', bg: '#EBF2FF', color: '#2563EB' },
            { label: 'Classes', icon: Video, route: '/(client-stack)/classes', bg: '#FEF3C7', color: '#D97706' },
            { label: 'Library', icon: BookOpen, route: '/(client-stack)/exercises', bg: '#E6F4F2', color: '#0D8075' },
          ].map((item) => (
            <TouchableOpacity
              key={item.label}
              onPress={() => router.push(item.route as any)}
              style={styles.toolChip}
            >
              <View style={[styles.toolIcon, { backgroundColor: item.bg }]}>
                <item.icon size={14} color={item.color} />
              </View>
              <Text style={styles.toolLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </FadeInUp>

      {loading ? (
        <PulseView style={{ gap: 12 }}>
          <Skeleton height={44} radius={16} />
          <Skeleton height={180} radius={24} />
          <Skeleton height={100} radius={22} />
        </PulseView>
      ) : !plan ? (
        <FadeInUp delay={100}>
          <Card theme={emeraldTheme} style={{ alignItems: 'center', paddingVertical: 28 }}>
            <VectorDumbbellArt size={92} />
            <Text style={{ fontSize: 18, fontWeight: '800', color: emeraldTheme.ink, marginTop: 12 }}>
              No workout plan active
            </Text>
            <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, textAlign: 'center', marginTop: 6, maxWidth: 260, lineHeight: 19 }}>
              Build your own multi-day split right on mobile or clone a starter program in seconds.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
              <Button
                label="Browse Plans"
                size="sm"
                fullWidth={false}
                onPress={() => router.push('/(client-stack)/my-plans?tab=workout')}
              />
              <Button
                label="Build Custom"
                size="sm"
                variant="secondary"
                fullWidth={false}
                onPress={() => router.push('/(client-stack)/workout-plan-editor')}
              />
            </View>
          </Card>

          {/* Featured Studio Class Preview */}
          <SectionHeader
            title="Start a Guided Session"
            actionLabel="All Classes"
            onAction={() => router.push('/(client-stack)/classes')}
            theme={emeraldTheme}
          />
          <ScalePress onPress={() => router.push('/(client-stack)/classes')}>
            <View style={[styles.heroCard, shadowHero as ViewStyle]}>
              <Image
                source={getWorkoutHeroSource(false, true)}
                style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
                resizeMode="cover"
              />
              <DarkPhotoScrim borderRadius={24} />
              <Badge label="Featured" tone="primary" theme={emeraldTheme} />
              <Text style={styles.heroTitle}>Strength & Conditioning</Text>
              <Text style={styles.heroSub}>Follow along with guided demos, HIIT intervals & rest timers.</Text>
            </View>
          </ScalePress>
        </FadeInUp>
      ) : (
        <>
          <FadeInUp delay={80}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, marginBottom: 14 }}
            >
              {plan.days.map((d, idx) => {
                const active = idx === selectedDayIdx;
                return (
                  <TouchableOpacity
                    key={`${d.dayOfWeek}-${idx}`}
                    onPress={() => setSelectedDayIdx(idx)}
                    style={[styles.dayPill, active && styles.dayPillActive]}
                  >
                    <Text style={[styles.dayPillText, active && { color: '#FFFFFF' }]}>
                      {d.dayName || `Day ${idx + 1}`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </FadeInUp>

          <FadeInUp delay={130}>
            <ScalePress
              onPress={() =>
                !activeDay?.isRestDay
                  ? router.push(`/(client-stack)/workout-active?date=${today}&dayIndex=${selectedDayIdx}`)
                  : undefined
              }
            >
              <View style={[styles.heroCard, shadowHero as ViewStyle]}>
                <Image
                  source={getWorkoutHeroSource(Boolean(activeDay?.isRestDay), true)}
                  style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
                  resizeMode="cover"
                />
                <DarkPhotoScrim borderRadius={24} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Badge
                    label={
                      todayLog?.status === 'completed'
                        ? 'Logged Today'
                        : activeDay?.isRestDay
                          ? 'Rest Day'
                          : `${activeDay?.exercises.length || 0} exercises`
                    }
                    tone={todayLog?.status === 'completed' ? 'success' : 'accent'}
                    theme={emeraldTheme}
                  />
                  <TouchableOpacity onPress={() => router.push('/(client-stack)/my-plans?tab=workout')}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#86EFAC' }}>Switch plan</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.heroTitle}>{activeDay?.dayName}</Text>
                <Text style={styles.heroSub}>
                  {activeDay?.isRestDay
                    ? 'Active recovery walk, light stretching, and hydration.'
                    : 'Log actual weights and reps set-by-set with built-in rest timers.'}
                </Text>
                {!activeDay?.isRestDay ? (
                  <View style={styles.startPill}>
                    <Play size={14} color="#101828" fill="#101828" />
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#101828' }}>
                      {todayLog?.status === 'completed' ? 'Log Another Session' : 'Start Active Workout'}
                    </Text>
                  </View>
                ) : null}
              </View>
            </ScalePress>
          </FadeInUp>

          {!activeDay?.isRestDay ? (
            <FadeInUp delay={180}>
              <SectionHeader title="Exercise Breakdown" theme={emeraldTheme} />
              <View style={{ gap: 10 }}>
                {activeDay?.exercises.map((item, i) => {
                  const exName = item.exercise?.name || `Exercise ${i + 1}`;
                  const sug = overload[item.exerciseId];
                  const videoUrl = item.videos?.[0]?.url || item.exercise?.videoUrl;
                  const localSrc =
                    resolveImageSource(item.videos?.[0]?.thumbnailUrl) ||
                    resolveImageSource((item.exercise as any)?.imageUrl) ||
                    resolveImageSource(item.exercise?.media?.thumbnailUrl) ||
                    resolveImageSource(extractYouTubeThumbnail(videoUrl)) ||
                    getMuscleFallbackSource(item.exercise?.muscleGroup);

                  return (
                    <Card key={`${item.exerciseId}-${i}`} theme={emeraldTheme} style={{ padding: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <Image source={localSrc} style={styles.exThumb} />
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <Text style={{ fontSize: 14.5, fontWeight: '800', color: emeraldTheme.ink }}>
                              {exName}
                            </Text>
                            {item.supersetGroup ? (
                              <Badge label={`SS ${item.supersetGroup}`} tone="warning" theme={emeraldTheme} />
                            ) : null}
                          </View>
                          <Text
                            style={[
                              { fontSize: 12, color: emeraldTheme.inkMuted, marginTop: 3, fontWeight: '600' },
                              tabularNums,
                            ]}
                          >
                            {item.sets.length} sets · {item.sets[0]?.targetReps || 10} reps · {item.restSeconds}s rest
                          </Text>
                          {sug?.reason ? (
                            <View style={styles.overloadPill}>
                              <Text style={[styles.overloadText, tabularNums]}>
                                Next: {sug.suggestedWeightKg ? `${sug.suggestedWeightKg} kg × ` : ''}
                                {sug.suggestedReps || item.sets[0]?.targetReps}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        {videoUrl ? (
                          <TouchableOpacity
                            onPress={() => Linking.openURL(videoUrl).catch(() => {})}
                            style={styles.videoBtn}
                          >
                            <ExternalLink size={15} color={emeraldTheme.accent} />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </Card>
                  );
                })}
              </View>
            </FadeInUp>
          ) : null}
        </>
      )}

      <FadeInUp delay={220}>
        <SectionHeader
          title="Recent Sessions"
          actionLabel="View PRs"
          onAction={() => router.push('/(client)/progress')}
          theme={emeraldTheme}
        />
        {recentLogs.length === 0 ? (
          <Card theme={emeraldTheme}>
            <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, textAlign: 'center' }}>
              Completed workouts will appear here with your duration and set history.
            </Text>
          </Card>
        ) : (
          <View style={{ gap: 8 }}>
            {recentLogs.slice(0, 5).map((log) => (
              <Card key={log.id} theme={emeraldTheme} style={styles.logRow}>
                <CheckCircle2
                  size={18}
                  color={log.status === 'completed' ? emeraldTheme.success : emeraldTheme.warning}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: emeraldTheme.ink }}>
                    {log.title || `${log.exercises?.length || 0} exercises`}
                  </Text>
                  <Text style={[{ fontSize: 12, color: emeraldTheme.inkMuted }, tabularNums]}>
                    {log.date} · {log.durationMinutes || 45} min · {log.status}
                  </Text>
                </View>
                <ChevronRight size={16} color={emeraldTheme.inkMuted} />
              </Card>
            ))}
          </View>
        )}
      </FadeInUp>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerDecor: { position: 'absolute', top: -12, left: -16, right: -16, height: 180 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  title: { fontSize: 28, fontWeight: '800', color: '#101828', letterSpacing: -0.6 },
  subtitle: { fontSize: 13, color: '#667085', fontWeight: '600', marginTop: 1 },
  addBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#4EA854', alignItems: 'center', justifyContent: 'center' },
  toolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 7,
    paddingLeft: 7,
    paddingRight: 13,
    borderRadius: 999,
  },
  toolIcon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  toolLabel: { fontSize: 12.5, fontWeight: '700', color: '#101828' },
  dayPill: { paddingHorizontal: 15, paddingVertical: 9, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0' },
  dayPillActive: { backgroundColor: '#4EA854', borderColor: '#4EA854' },
  dayPillText: { fontSize: 13, fontWeight: '700', color: '#344054' },
  heroCard: { borderRadius: 24, padding: 18, overflow: 'hidden', position: 'relative', backgroundColor: '#101828' },
  heroTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginTop: 16, letterSpacing: -0.4 },
  heroSub: { fontSize: 13, color: '#E2E8F0', marginTop: 4, lineHeight: 18 },
  startPill: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 999,
  },
  exThumb: { width: 60, height: 60, borderRadius: 14, backgroundColor: '#EFF4F2' },
  overloadPill: { marginTop: 5, alignSelf: 'flex-start', backgroundColor: '#E8F6E9', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  overloadText: { fontSize: 11, fontWeight: '800', color: '#2E7D32' },
  videoBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#EBF2FF', alignItems: 'center', justifyContent: 'center' },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
});
