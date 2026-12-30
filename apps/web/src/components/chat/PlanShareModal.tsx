'use client';

import React, { useEffect, useState } from 'react';
import { Dumbbell, Loader2, Search, Utensils } from 'lucide-react';
import { toast } from 'sonner';
import type { DietPlan, WorkoutPlan } from '@fitpro/shared-types';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';

interface PlanShareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientName?: string;
  onShare: (payload: {
    planType: 'workout' | 'diet';
    planId: string;
    assignToClient: boolean;
    note?: string;
  }) => Promise<void>;
}

export function PlanShareModal({
  open,
  onOpenChange,
  clientName,
  onShare,
}: PlanShareModalProps) {
  const api = useApiClient();
  const [tab, setTab] = useState<'workout' | 'diet'>('workout');
  const [loading, setLoading] = useState(false);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [assignToClient, setAssignToClient] = useState(true);
  const [workouts, setWorkouts] = useState<WorkoutPlan[]>([]);
  const [diets, setDiets] = useState<DietPlan[]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      api.getWorkoutPlans({ isTemplate: true }).catch(() => ({ data: [] as WorkoutPlan[] })),
      api.getDietPlans({ isTemplate: true }).catch(() => ({ data: [] as DietPlan[] })),
    ])
      .then(([wRes, dRes]) => {
        if (cancelled) return;
        setWorkouts(Array.isArray(wRes.data) ? wRes.data : []);
        setDiets(Array.isArray(dRes.data) ? dRes.data : []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, api]);

  const items =
    tab === 'workout'
      ? workouts.filter((w) => w.name.toLowerCase().includes(query.trim().toLowerCase()))
      : diets.filter((d) => d.name.toLowerCase().includes(query.trim().toLowerCase()));

  const handlePick = async (id: string) => {
    setSharingId(id);
    try {
      await onShare({ planType: tab, planId: id, assignToClient });
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || 'Could not share plan.');
    } finally {
      setSharingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Share coaching plan</DialogTitle>
          <DialogDescription>
            Send a personalized workout or diet plan card{clientName ? ` to ${clientName}` : ''}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={tab === 'workout' ? 'default' : 'outline'}
                className="h-8 text-xs"
                onClick={() => setTab('workout')}
              >
                <Dumbbell className="h-3.5 w-3.5" />
                Workouts ({workouts.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={tab === 'diet' ? 'default' : 'outline'}
                className="h-8 text-xs"
                onClick={() => setTab('diet')}
              >
                <Utensils className="h-3.5 w-3.5" />
                Diets ({diets.length})
              </Button>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${tab} plans...`}
              className="h-8 pl-8 text-xs"
            />
          </div>

          <label className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2.5">
            <div>
              <div className="text-xs font-medium">Also assign as client&apos;s active plan</div>
              <div className="text-[11px] text-muted-foreground">
                Copies this template straight to their active schedule.
              </div>
            </div>
            <Switch checked={assignToClient} onCheckedChange={setAssignToClient} />
          </label>

          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {loading ? (
              <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading templates...
              </div>
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No {tab} templates found. Create one in Plans &amp; Library first.
              </p>
            ) : (
              items.map((item: any) => {
                const id = item._id || item.id;
                const meta =
                  tab === 'workout'
                    ? `${item.days?.length || 0} day(s) · ${item.level || 'all levels'}`
                    : `${item.targetCalories ? `${Math.round(item.targetCalories)} kcal` : 'Custom kcal'} · ${item.meals?.length || 0} meal(s)`;
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between gap-3 rounded-md border p-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{item.name}</div>
                      <div className="text-[11px] text-muted-foreground">{meta}</div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={sharingId === id}
                      className="h-7 shrink-0 text-xs"
                      onClick={() => void handlePick(id)}
                    >
                      {sharingId === id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        'Send'
                      )}
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
