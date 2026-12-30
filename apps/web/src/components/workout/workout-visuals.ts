import type { WorkoutMediaItem } from '@fitpro/shared-types';

export interface SetDraft {
  setNumber: number;
  targetReps: number;
  targetLabel?: string;
  actualWeightKg: string;
  actualReps: string;
  isCompleted: boolean;
}

export interface ExerciseDraft {
  exerciseId: string;
  name: string;
  exerciseType: 'reps' | 'time' | 'distance';
  muscleGroup?: string;
  equipment?: string;
  supersetGroup?: string | null;
  restSeconds: number;
  notes?: string;
  videoUrl?: string;
  videos: WorkoutMediaItem[];
  instructions?: string;
  sets: SetDraft[];
}

export function getWorkoutHeroImage(isRestDay: boolean): string {
  return isRestDay ? '/images/workout-rest-hero.jpg' : '/images/workout-active-hero.jpg';
}

export function getExerciseThumbUrl(
  name = '',
  muscleGroup = '',
  videos: WorkoutMediaItem[] = []
): string {
  const readyThumb = videos.find((v) => v.status === 'ready' && v.thumbnailUrl)?.thumbnailUrl;
  if (readyThumb) return readyThumb;

  const key = `${name} ${muscleGroup}`.toLowerCase();
  if (
    key.includes('plank') ||
    key.includes('core') ||
    key.includes('abs') ||
    key.includes('crunch') ||
    key.includes('yoga') ||
    key.includes('stretch') ||
    key.includes('mobility') ||
    key.includes('dead bug') ||
    key.includes('bird dog')
  ) {
    return '/images/exercise-core-demo.jpg';
  }
  if (
    key.includes('pull') ||
    key.includes('row') ||
    key.includes('back') ||
    key.includes('lat') ||
    key.includes('shoulder') ||
    key.includes('press') ||
    key.includes('chest') ||
    key.includes('push') ||
    key.includes('curl') ||
    key.includes('arm') ||
    key.includes('bicep') ||
    key.includes('tricep')
  ) {
    return '/images/client-workout-hero.jpg';
  }
  return '/images/exercise-strength-demo.jpg';
}

export function getTargetSummary(ex: Pick<ExerciseDraft, 'exerciseType' | 'sets' | 'restSeconds'>): string {
  const first = ex.sets[0];
  const raw = first?.targetLabel;
  let perSet = raw;
  if (!perSet) {
    const val = first?.targetReps || (ex.exerciseType === 'time' ? 30 : ex.exerciseType === 'distance' ? 400 : 10);
    if (ex.exerciseType === 'time') {
      const m = Math.floor(val / 60);
      const s = val % 60;
      perSet = `${m}:${String(s).padStart(2, '0')}`;
    } else if (ex.exerciseType === 'distance') {
      perSet = `${val}m`;
    } else {
      perSet = `${val} reps`;
    }
  }
  return `${ex.sets.length} × ${perSet}${ex.restSeconds ? ` · ${ex.restSeconds}s rest` : ''}`;
}

export function estimateSessionMinutesRange(day: any): string {
  if (!day || day.isRestDay) return '0';
  const exercises: any[] = day.exercises || [];
  if (exercises.length === 0) return '15-20';
  const totalSeconds = exercises.reduce((sum, ex) => {
    const setCount = Array.isArray(ex.sets) ? ex.sets.length : 3;
    const rest = Number(ex.restSeconds) || 60;
    return sum + setCount * (40 + rest);
  }, 0);
  const mins = Math.max(5, Math.round(totalSeconds / 60));
  const low = Math.max(5, Math.floor(mins / 5) * 5);
  const high = Math.max(low + 5, Math.ceil((mins + 3) / 5) * 5);
  return `${low}-${high}`;
}

export function getWeeksInPlan(plan: any): number {
  const raw = plan?.startDate || plan?.createdAt;
  if (!raw) return 1;
  const startMs = new Date(raw).getTime();
  if (Number.isNaN(startMs)) return 1;
  const diffDays = Math.max(0, Math.floor((Date.now() - startMs) / (1000 * 60 * 60 * 24)));
  return Math.max(1, Math.floor(diffDays / 7) + 1);
}

export function formatDateISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getWeekDates(weekOffset: -1 | 0 | 1): Date[] {
  const now = new Date();
  const day = now.getDay(); // 0=Sun..6=Sat
  const diffToMonday = (day === 0 ? -6 : 1 - day) + weekOffset * 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, i) =>
    new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
  );
}

export function mapWeekdayToPlanDayIndex(plan: any, date: Date): number | null {
  const days: any[] = plan?.days || [];
  if (days.length === 0) return null;

  // Single-day plans repeat daily so assigned 1-day workouts don't show "Rest day" Tue–Sun
  if (days.length === 1) {
    return 0;
  }

  const jsDay = date.getDay();
  const isoWeekday = jsDay === 0 ? 7 : jsDay; // 1=Mon..7=Sun

  // Check if the plan uses distinct explicit weekdays
  const dows = days.map((d) => Number(d.dayOfWeek));
  const hasDistinctDows = new Set(dows.filter((n) => n >= 1 && n <= 7)).size === days.length;

  if (hasDistinctDows) {
    const exactIdx = days.findIndex((d) => Number(d.dayOfWeek) === isoWeekday);
    return exactIdx !== -1 ? exactIdx : null;
  }

  // Fallback for plans with repeated/default dayOfWeek values: place days starting on Monday
  return isoWeekday - 1 < days.length ? isoWeekday - 1 : null;
}

export function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
