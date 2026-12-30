'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  Footprints,
  Pencil,
  Scale,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import type { PersonalRecord } from '@fitpro/shared-types';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { WeightTrendChart } from '@/components/dashboard/WeightTrendChart';
import { cn } from '@/lib/utils';

type ProgressTab = 'measurements' | 'prs' | 'gallery' | 'checkin';

function ScorePillPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-slate-700 dark:text-foreground">{label}</span>
        <span className="font-semibold tabular-nums text-[#2e7d32] dark:text-emerald-400">
          {value}/5
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {['1', '2', '3', '4', '5'].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={cn(
              'h-11 rounded-xl border text-xs font-bold tabular-nums transition-all sm:h-9',
              value === n
                ? 'border-[#4ea854] bg-[#4ea854] text-white shadow-sm'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-border dark:bg-muted dark:text-muted-foreground'
            )}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ClientProgressPage() {
  const api = useApiClient();
  const todayDate = new Date().toISOString().slice(0, 10);

  const [activeTab, setActiveTab] = useState<ProgressTab>('measurements');
  const [entries, setEntries] = useState<any[]>([]);
  const [checkIns, setCheckIns] = useState<any[]>([]);
  const [prs, setPrs] = useState<PersonalRecord[]>([]);
  const [targetWeightKg, setTargetWeightKg] = useState<number | undefined>(undefined);

  // Measurements form
  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [hipsCm, setHipsCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [thighsCm, setThighsCm] = useState('');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Check-in form
  const [energyLevel, setEnergyLevel] = useState('4');
  const [sleepQuality, setSleepQuality] = useState('4');
  const [stressLevel, setStressLevel] = useState('3');
  const [hungerLevel, setHungerLevel] = useState('3');
  const [planAdherenceSelfScore, setPlanAdherenceSelfScore] = useState('4');
  const [checkInNotes, setCheckInNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProgress = useCallback(async () => {
    try {
      const [progRes, profRes, prRes] = await Promise.allSettled([
        api.getMyProgress(),
        api.getMyHealthProfile(),
        api.getPersonalRecords(),
      ]);
      if (progRes.status === 'fulfilled') {
        setEntries(progRes.value.data?.entries || []);
        setCheckIns(progRes.value.data?.checkIns || []);
      }
      if (profRes.status === 'fulfilled' && profRes.value.data?.targetWeightKg) {
        setTargetWeightKg(profRes.value.data.targetWeightKg);
      }
      if (prRes.status === 'fulfilled') {
        setPrs(prRes.value.data || []);
      }
    } catch {
      // ignore
    }
  }, [api]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Photo must be under 10 MB');
      return;
    }
    setUploadingPhoto(true);
    try {
      const sigRes = await api.getProgressPhotoSignature();
      if (!sigRes.success || !sigRes.data) {
        throw new Error(sigRes.message || 'Could not initialize photo upload');
      }
      const sig = sigRes.data;
      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', sig.apiKey);
      fd.append('timestamp', String(sig.timestamp));
      fd.append('signature', sig.signature);
      fd.append('folder', sig.folder);

      const uploadResp = await fetch(sig.uploadUrl, { method: 'POST', body: fd });
      const uploadJson = await uploadResp.json();
      if (!uploadResp.ok || !uploadJson.secure_url) {
        throw new Error(uploadJson?.error?.message || 'Cloudinary upload failed');
      }
      setPhotoUrls((prev) => [...prev, uploadJson.secure_url]);
      toast.success('Photo uploaded — click Save progress entry to attach it.');
    } catch (err: any) {
      toast.error(err.message || 'Photo upload failed');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSaveProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.logProgress({
        date: todayDate,
        weightKg: Number(weightKg),
        measurements: {
          ...(waistCm ? { waistCm: Number(waistCm) } : {}),
          ...(chestCm ? { chestCm: Number(chestCm) } : {}),
          ...(hipsCm ? { hipsCm: Number(hipsCm) } : {}),
          ...(armsCm ? { armsCm: Number(armsCm) } : {}),
          ...(thighsCm ? { thighsCm: Number(thighsCm) } : {}),
        },
        ...(photoUrls.length > 0 ? { photoUrls } : {}),
      });
      toast.success('Progress entry saved!');
      setWeightKg('');
      setPhotoUrls([]);
      await loadProgress();
    } catch (err: any) {
      toast.error(err.message || 'Could not save progress entry');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.submitCheckIn({
        weekOf: todayDate,
        energyLevel: Number(energyLevel),
        sleepQuality: Number(sleepQuality),
        stressLevel: Number(stressLevel),
        hungerLevel: Number(hungerLevel),
        planAdherenceSelfScore: Number(planAdherenceSelfScore),
        ...(checkInNotes.trim() ? { notes: checkInNotes.trim() } : {}),
      });
      toast.success('Weekly check-in submitted!');
      setCheckInNotes('');
      await loadProgress();
    } catch (err: any) {
      toast.error(err.message || 'Could not submit weekly check-in');
    } finally {
      setSaving(false);
    }
  };

  const allPhotos = useMemo(
    () =>
      entries.flatMap((entry) =>
        (entry.photoUrls || []).map((url: string) => ({
          date: entry.date,
          weightKg: entry.weightKg,
          url,
        }))
      ),
    [entries]
  );

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => String(b.date).localeCompare(String(a.date))),
    [entries]
  );
  const latestWeight = sortedEntries[0]?.weightKg ?? null;
  const previousWeight = sortedEntries[1]?.weightKg ?? null;
  const weightDelta =
    latestWeight !== null && previousWeight !== null
      ? Number((latestWeight - previousWeight).toFixed(1))
      : null;

  const tabs: { key: ProgressTab; label: string; count?: number }[] = [
    { key: 'measurements', label: 'Weight & Photos' },
    { key: 'prs', label: 'Personal Records', count: prs.length },
    { key: 'gallery', label: 'Photo Timeline', count: allPhotos.length },
    { key: 'checkin', label: 'Weekly Check-in' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Weight trends, PRs, measurements &amp; transformation photos
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
            Progress
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/client/activity"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            <Footprints className="h-3.5 w-3.5 text-[#4ea854]" />
            Activity
          </Link>
          <Link
            href="/client/profile"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            <Pencil className="h-3.5 w-3.5 text-[#4ea854]" />
            Edit goals
          </Link>
        </div>
      </div>

      {/* Emerald Hero Summary Banner */}
      <div className="overflow-hidden rounded-[28px] bg-gradient-to-br from-[#4ea854] via-[#459c4d] to-[#347f42] p-5 text-white shadow-[0_16px_36px_-14px_rgba(78,168,84,0.55)] sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5 text-center md:text-left">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-sm">
              <Scale className="h-3 w-3" /> Latest weigh-in
            </span>
            <div className="flex items-baseline justify-center gap-2 md:justify-start">
              <span className="text-4xl font-extrabold leading-none tabular-nums">
                {latestWeight !== null ? latestWeight : '—'}
              </span>
              {latestWeight !== null && (
                <span className="text-base font-bold text-white/85">kg</span>
              )}
              {weightDelta !== null && (
                <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs font-bold tabular-nums">
                  {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
                </span>
              )}
            </div>
            <p className="text-xs text-white/85">
              {targetWeightKg
                ? `Goal weight: ${targetWeightKg} kg`
                : 'Set a target weight in Goals & Profile'}
            </p>
          </div>

          {/* 3 White Bento Stat Cards */}
          <div className="grid w-full grid-cols-3 gap-2 sm:gap-2.5 md:w-auto md:min-w-[360px]">
            <div className="min-w-0 rounded-2xl bg-white p-2.5 text-center text-slate-900 shadow-sm sm:p-3.5 dark:bg-card dark:text-foreground">
              <div className="text-lg font-extrabold tabular-nums sm:text-xl">
                {entries.length}
              </div>
              <div className="mt-0.5 truncate text-[10px] font-semibold text-slate-500">
                Weigh-ins
              </div>
            </div>
            <div className="min-w-0 rounded-2xl bg-white p-2.5 text-center text-slate-900 shadow-sm sm:p-3.5 dark:bg-card dark:text-foreground">
              <div className="text-lg font-extrabold tabular-nums text-amber-500 sm:text-xl">
                {prs.length}
              </div>
              <div className="mt-0.5 truncate text-[10px] font-semibold text-slate-500">
                PRs hit
              </div>
            </div>
            <div className="min-w-0 rounded-2xl bg-white p-2.5 text-center text-slate-900 shadow-sm sm:p-3.5 dark:bg-card dark:text-foreground">
              <div className="text-lg font-extrabold tabular-nums text-blue-600 sm:text-xl">
                {allPhotos.length}
              </div>
              <div className="mt-0.5 truncate text-[10px] font-semibold text-slate-500">
                Photos
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Weight Trend Chart */}
      <div className="overflow-hidden rounded-[26px] bg-white p-2 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-3 dark:bg-card">
        <WeightTrendChart entries={entries} targetWeightKg={targetWeightKg} />
      </div>

      {/* Scrollable Pill Tab Bar */}
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={cn(
              'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:min-h-0',
              activeTab === t.key
                ? 'bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground'
                : 'bg-white text-slate-600 shadow-sm hover:bg-slate-50 dark:bg-card dark:text-muted-foreground'
            )}
          >
            <span>{t.label}</span>
            {t.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                  activeTab === t.key
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-muted dark:text-muted-foreground'
                )}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: Weight & Measurements + Cloudinary Photos */}
      {activeTab === 'measurements' && (
        <form
          onSubmit={handleSaveProgress}
          className="space-y-5 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-foreground">
                Log today&apos;s measurements
              </h2>
              <p className="text-xs text-slate-500">
                Record morning weight, tape measurements, and optional private photos.
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-[#4ea854]">
              <Scale className="h-5 w-5" />
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { id: 'weight', label: 'Weight (kg)', placeholder: '78.4', value: weightKg, set: setWeightKg, step: '0.1', required: true, hint: 'Morning body weight in kg' },
              { id: 'waist', label: 'Waist (cm)', placeholder: '84', value: waistCm, set: setWaistCm, step: '0.5', hint: 'At navel in cm' },
              { id: 'chest', label: 'Chest (cm)', placeholder: '98', value: chestCm, set: setChestCm, step: '0.5', hint: 'Widest point in cm' },
              { id: 'hips', label: 'Hips (cm)', placeholder: '96', value: hipsCm, set: setHipsCm, step: '0.5', hint: 'Hip circumference in cm' },
              { id: 'arms', label: 'Arms (cm)', placeholder: '35', value: armsCm, set: setArmsCm, step: '0.5', hint: 'Flexed bicep in cm' },
              { id: 'thighs', label: 'Thighs (cm)', placeholder: '56', value: thighsCm, set: setThighsCm, step: '0.5', hint: 'Mid-thigh in cm' },
            ].map((f) => (
              <div key={f.id} className="space-y-1">
                <Label htmlFor={f.id} className="text-xs font-bold">
                  {f.label}
                </Label>
                <Input
                  id={f.id}
                  type="number"
                  step={f.step}
                  required={f.required}
                  title={f.hint}
                  placeholder={f.placeholder}
                  value={f.value}
                  onChange={(e) => f.set(e.target.value)}
                  className="h-10 rounded-xl tabular-nums"
                />
              </div>
            ))}
          </div>

          {/* Cloudinary Upload */}
          <div className="space-y-3 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-5 text-center dark:border-border dark:bg-muted/20">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm dark:bg-card dark:text-foreground">
              <Camera className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-foreground">
                Upload progress photos
              </p>
              <p className="text-xs text-slate-500">
                Front / Side / Back · JPG, PNG, or WebP up to 10 MB
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handlePhotoUpload}
                disabled={uploadingPhoto}
              />
              <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground">
                <Upload className="h-3.5 w-3.5 text-[#4ea854]" />
                {uploadingPhoto ? 'Uploading...' : 'Choose photo'}
              </span>
            </label>
            {photoUrls.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {photoUrls.map((url, idx) => (
                  <div key={url} className="relative h-20 w-20 overflow-hidden rounded-xl border shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="Progress preview" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotoUrls((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove photo"
                      className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="h-11 w-full rounded-full bg-[#4ea854] px-7 text-sm font-bold hover:bg-[#429248] sm:w-auto"
          >
            {saving ? 'Saving...' : 'Save progress entry'}
          </Button>
        </form>
      )}

      {/* TAB 2: Personal Records */}
      {activeTab === 'prs' && (
        <div className="space-y-4 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-foreground">
                Personal records
              </h2>
              <p className="text-xs text-slate-500">
                Calculated automatically from your completed workout sets.
              </p>
            </div>
          </div>

          {prs.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Log workouts with weights and reps to unlock automatic PR tracking.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {prs.map((pr) => (
                <div
                  key={pr.exerciseId}
                  className="space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-border dark:bg-muted/30"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-foreground">
                      {pr.exerciseName}
                    </span>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold tabular-nums text-slate-500 shadow-sm dark:bg-card">
                      {pr.achievedDate}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] tabular-nums sm:gap-2 sm:text-xs">
                    <div className="min-w-0 rounded-xl bg-white px-1 py-2 shadow-sm dark:bg-card">
                      <div className="text-[10px] text-slate-400">Max Wt</div>
                      <div className="whitespace-nowrap font-extrabold text-slate-900 dark:text-foreground">
                        {pr.maxWeightKg}kg
                      </div>
                    </div>
                    <div className="min-w-0 rounded-xl bg-emerald-50 px-1 py-2 dark:bg-emerald-500/15">
                      <div className="text-[10px] text-[#2e7d32] dark:text-emerald-300">Est. 1RM</div>
                      <div className="whitespace-nowrap font-extrabold text-[#2e7d32] dark:text-emerald-300">
                        {pr.estimated1RM}kg
                      </div>
                    </div>
                    <div className="min-w-0 rounded-xl bg-white px-1 py-2 shadow-sm dark:bg-card">
                      <div className="text-[10px] text-slate-400">Best Reps</div>
                      <div className="font-extrabold text-slate-900 dark:text-foreground">
                        {pr.maxReps}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Photo Gallery */}
      {activeTab === 'gallery' && (
        <div className="space-y-4 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-foreground">
              Transformation timeline
            </h2>
            <p className="text-xs text-slate-500">
              Chronological gallery of your private progress photos.
            </p>
          </div>
          {allPhotos.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No progress photos yet. Upload one under Weight &amp; Photos.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {allPhotos.map((p, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm dark:border-border dark:bg-card"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.url}
                    alt={`Progress ${p.date}`}
                    className="aspect-[3/4] w-full object-cover"
                  />
                  <div className="flex flex-col items-start gap-0.5 px-2.5 py-2 text-[11px] tabular-nums sm:flex-row sm:items-center sm:justify-between sm:px-3 sm:text-xs">
                    <span className="font-bold text-slate-900 dark:text-foreground">{p.date}</span>
                    <span className="font-semibold text-[#2e7d32] dark:text-emerald-400">
                      {p.weightKg} kg
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Weekly Check-in */}
      {activeTab === 'checkin' && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveCheckIn}
            className="space-y-5 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card"
          >
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-foreground">
                Weekly check-in
              </h2>
              <p className="text-xs text-slate-500">
                Rate how your week felt (1 = Low, 5 = High) for yourself and your coach.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ScorePillPicker label="Energy" value={energyLevel} onChange={setEnergyLevel} />
              <ScorePillPicker label="Sleep Quality" value={sleepQuality} onChange={setSleepQuality} />
              <ScorePillPicker label="Stress" value={stressLevel} onChange={setStressLevel} />
              <ScorePillPicker label="Hunger" value={hungerLevel} onChange={setHungerLevel} />
              <ScorePillPicker
                label="Plan Adherence"
                value={planAdherenceSelfScore}
                onChange={setPlanAdherenceSelfScore}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="checkin-notes" className="text-xs font-bold">
                Weekly notes (optional)
              </Label>
              <Textarea
                id="checkin-notes"
                rows={3}
                placeholder="Any soreness, travel, or wins this week..."
                value={checkInNotes}
                onChange={(e) => setCheckInNotes(e.target.value)}
                className="rounded-2xl"
              />
            </div>

            <Button
              type="submit"
              disabled={saving}
              className="h-11 w-full rounded-full bg-[#4ea854] px-7 text-sm font-bold hover:bg-[#429248] sm:w-auto"
            >
              {saving ? 'Submitting...' : 'Submit weekly check-in'}
            </Button>
          </form>

          {checkIns.length > 0 && (
            <div className="space-y-3 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-foreground">
                Recent check-ins &amp; coach feedback
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-border">
                {checkIns.map((ci) => (
                  <div key={ci._id || ci.weekOf} className="space-y-2 py-4 first:pt-1 last:pb-1">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-foreground">
                        Week of {ci.weekOf}
                      </span>
                      <span className="text-[11px] font-medium tabular-nums text-slate-500">
                        Energy {ci.energyLevel}/5 · Sleep {ci.sleepQuality}/5 · Adherence{' '}
                        {ci.planAdherenceSelfScore}/5
                      </span>
                    </div>
                    {ci.notes && (
                      <p className="text-xs text-slate-600 dark:text-muted-foreground">
                        Note: {ci.notes}
                      </p>
                    )}
                    {ci.trainerFeedback && (
                      <div className="rounded-2xl bg-emerald-50 p-3 text-xs text-slate-800 dark:bg-emerald-500/15 dark:text-emerald-100">
                        <span className="font-bold text-[#2e7d32] dark:text-emerald-300">
                          Coach feedback:{' '}
                        </span>
                        {ci.trainerFeedback}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
