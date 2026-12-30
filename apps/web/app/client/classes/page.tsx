'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, Flame, Play, Radio } from 'lucide-react';
import { WorkoutCategory, WorkoutLogSource, WorkoutLogStatus } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { parseYouTubeVideo } from '@/components/plans/VideoMediaManager';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export default function ClientClassesPage() {
  const api = useApiClient();
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>('all');
  const [activeClass, setActiveClass] = useState<any>(null);
  const [logging, setLogging] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getGuidedClasses(category !== 'all' ? { category } : undefined)
      .then((res) => setClasses(res.data || []))
      .catch((err: any) => toast.error(err.message || 'Could not load classes'))
      .finally(() => setLoading(false));
  }, [api, category]);

  const handleCompleteClass = async (cls: any) => {
    setLogging(true);
    try {
      await api.logWorkout({
        date: new Date().toISOString().slice(0, 10),
        status: WorkoutLogStatus.COMPLETED,
        source: WorkoutLogSource.CLASS,
        title: cls.title,
        category: cls.category,
        durationMinutes: cls.durationMinutes,
        caloriesBurned: cls.caloriesEstimate || 150,
        exercises: [],
        notes: `Completed guided class with ${cls.instructorName}`,
      });
      toast.success(`Logged "${cls.title}" (+${cls.durationMinutes} min)`);
      setActiveClass(null);
    } catch (err: any) {
      toast.error(err.message || 'Could not log class');
    } finally {
      setLogging(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          On-demand follow-along sessions &amp; scheduled live streams
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
          Guided Classes
        </h1>
      </div>

      {/* Scrollable Pill Filters */}
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {['all', ...Object.values(WorkoutCategory)].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={cn(
              'min-h-[38px] shrink-0 rounded-full px-4 py-2 text-xs font-semibold capitalize transition-all sm:min-h-0',
              category === cat
                ? 'bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground'
                : 'bg-white text-slate-600 shadow-sm hover:bg-slate-50 dark:bg-card dark:text-muted-foreground'
            )}
          >
            {cat === 'all' ? 'All classes' : cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 w-full rounded-[24px]" />
          ))}
        </div>
      ) : classes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[26px] bg-white px-6 py-16 text-center shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <Play className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-foreground">
            No classes in this category yet
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Check back soon or pick another category above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => (
            <div
              key={cls._id || cls.id}
              className="flex flex-col justify-between overflow-hidden rounded-[24px] bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] transition-transform hover:-translate-y-0.5 dark:bg-card"
            >
              <div className="relative h-36 w-full overflow-hidden bg-gradient-to-r from-[#1e6ae1] to-[#11429a]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cls.thumbnailUrl || '/images/workout-active-hero.jpg'}
                  alt={cls.title}
                  className="h-full w-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/35 to-transparent" />
                <div className="absolute inset-x-3 top-3 flex flex-wrap gap-1.5">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase backdrop-blur-sm',
                      cls.isLive ? 'bg-rose-500 text-white' : 'bg-white/25 text-white'
                    )}
                  >
                    {cls.isLive && <Radio className="h-3 w-3" />}
                    {cls.isLive ? 'Live' : cls.category}
                  </span>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold capitalize text-white backdrop-blur-sm">
                    {cls.level}
                  </span>
                </div>
                <div className="absolute inset-x-4 bottom-3 text-white">
                  <h3 className="line-clamp-2 text-lg font-extrabold leading-tight">{cls.title}</h3>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-600 dark:text-muted-foreground">
                    {cls.instructorName} · {cls.equipment || 'Bodyweight'}
                  </p>
                  {cls.description && (
                    <p className="line-clamp-2 text-xs text-slate-500">{cls.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tabular-nums text-slate-700 dark:text-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-blue-600" /> {cls.durationMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-orange-500" /> ~{cls.caloriesEstimate || 150} kcal
                    </span>
                  </div>
                  {cls.isLive && cls.scheduledAt && (
                    <p className="rounded-xl bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700">
                      Next: {new Date(cls.scheduledAt).toLocaleString()}
                    </p>
                  )}
                </div>

                {cls.isLive && cls.liveUrl ? (
                  <div className="flex gap-2">
                    <a
                      href={cls.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#4ea854] text-xs font-bold text-white hover:bg-[#429248]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Join live
                    </a>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-10 rounded-full px-4"
                      onClick={() => handleCompleteClass(cls)}
                      disabled={logging}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Log
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveClass(cls)}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#4ea854] text-xs font-bold text-white transition-colors hover:bg-[#429248]"
                  >
                    <Play className="h-3.5 w-3.5 fill-white" />
                    Start guided class
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={Boolean(activeClass)} onOpenChange={(o) => !o && setActiveClass(null)}>
        <DialogContent className="max-w-2xl rounded-[26px] border-slate-100 p-5 sm:p-6 dark:border-border">
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">{activeClass?.title}</DialogTitle>
            <DialogDescription>
              {activeClass?.instructorName} · {activeClass?.durationMinutes} min · ~
              {activeClass?.caloriesEstimate || 150} kcal
            </DialogDescription>
          </DialogHeader>
          {activeClass?.videoUrl && (
            <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
              {(() => {
                const yt = parseYouTubeVideo(activeClass.videoUrl);
                return yt ? (
                  <iframe
                    src={yt.embedUrl}
                    title={activeClass.title}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video src={activeClass.videoUrl} controls className="h-full w-full" />
                );
              })()}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setActiveClass(null)}>
              Close
            </Button>
            <Button
              disabled={logging}
              className="rounded-full bg-[#4ea854] px-6 font-bold hover:bg-[#429248]"
              onClick={() => activeClass && handleCompleteClass(activeClass)}
            >
              <CheckCircle2 className="h-4 w-4" />
              {logging ? 'Logging...' : 'Mark completed'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
