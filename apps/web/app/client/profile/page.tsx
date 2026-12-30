'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Download, Save, ShieldCheck, Target, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ClientProfilePage() {
  const api = useApiClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [targetWeightKg, setTargetWeightKg] = useState('');
  const [dailyCalories, setDailyCalories] = useState('');
  const [dailyProteinG, setDailyProteinG] = useState('');
  const [dailyWaterMl, setDailyWaterMl] = useState('2500');
  const [dailySteps, setDailySteps] = useState('8000');
  const [dailyActiveMinutes, setDailyActiveMinutes] = useState('30');
  const [weeklyWorkoutDays, setWeeklyWorkoutDays] = useState('4');

  const [workoutEnabled, setWorkoutEnabled] = useState(true);
  const [workoutTime, setWorkoutTime] = useState('07:00');
  const [mealEnabled, setMealEnabled] = useState(true);
  const [waterEnabled, setWaterEnabled] = useState(false);
  const [waterIntervalMin, setWaterIntervalMin] = useState('90');
  const [weighInEnabled, setWeighInEnabled] = useState(true);
  const [weighInDay, setWeighInDay] = useState('sunday');
  const [notifPermission, setNotifPermission] = useState<string>('default');

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPermission(Notification.permission);
    }
    api
      .getMyGoals()
      .then((res) => {
        const g = res.data;
        if (!g) return;
        if (g.targetWeightKg) setTargetWeightKg(String(g.targetWeightKg));
        if (g.dailyCalories) setDailyCalories(String(g.dailyCalories));
        if (g.dailyProteinG) setDailyProteinG(String(g.dailyProteinG));
        if (g.dailyWaterMl) setDailyWaterMl(String(g.dailyWaterMl));
        if (g.dailySteps) setDailySteps(String(g.dailySteps));
        if (g.dailyActiveMinutes) setDailyActiveMinutes(String(g.dailyActiveMinutes));
        if (g.weeklyWorkoutDays) setWeeklyWorkoutDays(String(g.weeklyWorkoutDays));
        if (g.reminders) {
          setWorkoutEnabled(Boolean(g.reminders.workoutEnabled));
          setWorkoutTime(g.reminders.workoutTime || '07:00');
          setMealEnabled(Boolean(g.reminders.mealEnabled));
          setWaterEnabled(Boolean(g.reminders.waterEnabled));
          setWaterIntervalMin(String(g.reminders.waterIntervalMin || 90));
          setWeighInEnabled(Boolean(g.reminders.weighInEnabled));
          setWeighInDay(g.reminders.weighInDay || 'sunday');
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [api]);

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateMyGoals({
        ...(targetWeightKg ? { targetWeightKg: Number(targetWeightKg) } : {}),
        ...(dailyCalories ? { dailyCalories: Number(dailyCalories) } : {}),
        ...(dailyProteinG ? { dailyProteinG: Number(dailyProteinG) } : {}),
        dailyWaterMl: Math.max(500, Number(dailyWaterMl) || 2500),
        dailySteps: Math.max(500, Number(dailySteps) || 8000),
        dailyActiveMinutes: Math.max(10, Number(dailyActiveMinutes) || 30),
        weeklyWorkoutDays: Math.min(7, Math.max(1, Number(weeklyWorkoutDays) || 4)),
        reminders: {
          workoutEnabled,
          workoutTime,
          mealEnabled,
          waterEnabled,
          waterIntervalMin: Math.min(240, Math.max(30, Number(waterIntervalMin) || 90)),
          weighInEnabled,
          weighInDay,
        },
      });
      toast.success('Goals & reminder settings saved');
    } catch (err: any) {
      toast.error(err.message || 'Could not save goals');
    } finally {
      setSaving(false);
    }
  };

  const requestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      toast.error('Browser notifications are not supported on this device.');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      new Notification('Upward Reminders Enabled', {
        body: `You'll receive in-browser reminders while Upward is open.`,
      });
      toast.success('Browser notifications enabled');
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await api.exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `upward-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Health & activity export downloaded');
    } catch (err: any) {
      toast.error(err.message || 'Could not export data');
    } finally {
      setExporting(false);
    }
  };

  const handleDeletion = async () => {
    setDeleting(true);
    try {
      await api.requestAccountDeletion('User requested data deletion from Profile & Privacy');
      toast.success('Your Upward data has been cleared.');
      setDeleteOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Could not process deletion request');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Personal targets, reminders &amp; privacy controls
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
            Goals &amp; Profile
          </h1>
        </div>
        <Button asChild variant="outline" size="sm" className="self-start rounded-full px-5 sm:self-auto">
          <Link href="/client/onboarding">Edit health profile</Link>
        </Button>
      </div>

      <form onSubmit={handleSaveGoals} className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-[#4ea854]">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-foreground">
                  Daily &amp; weekly goals
                </h2>
                <p className="text-xs text-slate-500">Used for rings, bars, and daily streaks.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-foreground">Target Weight (kg)</Label>
                <Input type="number" step="0.1" value={targetWeightKg} onChange={(e) => setTargetWeightKg(e.target.value)} placeholder="72" className="h-10 rounded-xl bg-slate-50/70 tabular-nums dark:bg-muted/40" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-foreground">Workouts / Week</Label>
                <Input type="number" min="1" max="7" value={weeklyWorkoutDays} onChange={(e) => setWeeklyWorkoutDays(e.target.value)} className="h-10 rounded-xl bg-slate-50/70 tabular-nums dark:bg-muted/40" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-foreground">Daily Calories (kcal)</Label>
                <Input type="number" step="50" value={dailyCalories} onChange={(e) => setDailyCalories(e.target.value)} placeholder="2000" className="h-10 rounded-xl bg-slate-50/70 tabular-nums dark:bg-muted/40" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-foreground">Daily Protein (g)</Label>
                <Input type="number" step="5" value={dailyProteinG} onChange={(e) => setDailyProteinG(e.target.value)} placeholder="120" className="h-10 rounded-xl bg-slate-50/70 tabular-nums dark:bg-muted/40" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-foreground">Daily Water (ml)</Label>
                <Input type="number" step="250" value={dailyWaterMl} onChange={(e) => setDailyWaterMl(e.target.value)} className="h-10 rounded-xl bg-slate-50/70 tabular-nums dark:bg-muted/40" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-foreground">Daily Steps</Label>
                <Input type="number" step="500" value={dailySteps} onChange={(e) => setDailySteps(e.target.value)} className="h-10 rounded-xl bg-slate-50/70 tabular-nums dark:bg-muted/40" />
              </div>
              <div className="col-span-1 space-y-1 sm:col-span-2">
                <Label className="text-xs font-bold text-slate-700 dark:text-foreground">Daily Active Minutes</Label>
                <Input type="number" step="5" value={dailyActiveMinutes} onChange={(e) => setDailyActiveMinutes(e.target.value)} className="h-10 rounded-xl bg-slate-50/70 tabular-nums dark:bg-muted/40" />
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-foreground">
                  Reminder schedule
                </h2>
                <p className="text-xs text-slate-500">Persisted preferences &amp; browser alerts.</p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3 dark:bg-muted/30">
                <div className="flex items-center gap-2.5">
                  <Checkbox id="rem-workout" checked={workoutEnabled} onCheckedChange={(c) => setWorkoutEnabled(Boolean(c))} />
                  <Label htmlFor="rem-workout" className="text-xs font-semibold">Workout reminder</Label>
                </div>
                <Input type="time" value={workoutTime} onChange={(e) => setWorkoutTime(e.target.value)} className="h-10 w-auto min-w-[7.5rem] rounded-xl bg-white sm:h-9 dark:bg-card" />
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl bg-slate-50 px-4 py-3 dark:bg-muted/30">
                <Checkbox id="rem-meal" checked={mealEnabled} onCheckedChange={(c) => setMealEnabled(Boolean(c))} />
                <Label htmlFor="rem-meal" className="text-xs font-semibold">Meal logging reminders</Label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3 dark:bg-muted/30">
                <div className="flex items-center gap-2.5">
                  <Checkbox id="rem-water" checked={waterEnabled} onCheckedChange={(c) => setWaterEnabled(Boolean(c))} />
                  <Label htmlFor="rem-water" className="text-xs font-semibold">Water nudges (min)</Label>
                </div>
                <Input type="number" min="30" max="240" value={waterIntervalMin} onChange={(e) => setWaterIntervalMin(e.target.value)} className="h-10 w-24 rounded-xl bg-white tabular-nums sm:h-9 dark:bg-card" />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3 dark:bg-muted/30">
                <div className="flex items-center gap-2.5">
                  <Checkbox id="rem-weigh" checked={weighInEnabled} onCheckedChange={(c) => setWeighInEnabled(Boolean(c))} />
                  <Label htmlFor="rem-weigh" className="text-xs font-semibold">Weekly weigh-in day</Label>
                </div>
                <select
                  value={weighInDay}
                  onChange={(e) => setWeighInDay(e.target.value)}
                  className="h-10 rounded-xl border border-input bg-white px-2.5 text-base capitalize sm:h-9 sm:text-xs dark:bg-card"
                >
                  {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={requestBrowserNotifications}>
                <Bell className="h-3.5 w-3.5" />
                {notifPermission === 'granted' ? 'Browser notifications active' : 'Enable browser notifications'}
              </Button>
            </div>
          </section>
        </div>

        <button
          type="submit"
          disabled={saving || loading}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#4ea854] px-7 text-sm font-bold text-white shadow-[0_10px_24px_-10px_rgba(78,168,84,0.65)] transition-colors hover:bg-[#429248] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save goals & reminders'}
        </button>
      </form>

      <section className="space-y-4 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-foreground">
              Privacy &amp; data controls
            </h2>
            <p className="text-xs text-slate-500">
              Export your Upward records as JSON or permanently clear your personal health data.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" className="rounded-full" onClick={handleExport} disabled={exporting}>
            <Download className="h-4 w-4" />
            {exporting ? 'Preparing export...' : 'Export data (JSON)'}
          </Button>
          <Button variant="destructive" className="rounded-full" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete my personal data
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete personal Upward data"
        description="This permanently clears your health profile, personal plans, workouts, meal logs, activity logs, recipes, and check-ins. This cannot be undone."
        confirmLabel="Delete My Data"
        loading={deleting}
        onConfirm={handleDeletion}
      />
    </div>
  );
}
