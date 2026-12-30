'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarDays,
  Copy,
  Dumbbell,
  Film,
  LayoutGrid,
  LayoutList,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Utensils,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { AssignPlanDialog } from '@/components/plans/AssignPlanDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DateCalendarPicker } from '@/components/shared/DateCalendarPicker';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface PlanRecord {
  _id?: string;
  id?: string;
  name: string;
  description?: string;
  isTemplate: boolean;
  isActive?: boolean;
  startDate?: string;
  createdAt?: string;
  days?: any[];
  meals?: any[];
  videos?: any[];
  waterGoalMl?: number;
  clientId?: {
    _id?: string;
    name?: string;
    phone?: string;
  } | null;
}

interface PlanTemplatesPanelProps {
  type: 'workout' | 'diet';
}

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getPlanAssignedDate(plan: PlanRecord): string | null {
  if (plan.startDate) {
    return plan.startDate.slice(0, 10);
  }
  if (plan.createdAt) {
    const parsed = new Date(plan.createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      return toLocalDateStr(parsed);
    }
  }
  return null;
}

function sumMealsKcal(meals: any[]): number {
  return (meals || []).reduce(
    (sum: number, m: any) =>
      sum +
      (m.items || []).reduce((s: number, it: any) => s + (Number(it.cachedCalories) || 0), 0),
    0
  );
}

function getDietPlanCardStats(plan: PlanRecord): {
  isWeekly: boolean;
  dayCount: number;
  kcal: number;
  mealCount: number;
} {
  const days = Array.isArray(plan.days) ? plan.days : [];
  if (days.length > 0) {
    const totalAcrossDays = days.reduce((s: number, d: any) => s + sumMealsKcal(d.meals || []), 0);
    return {
      isWeekly: true,
      dayCount: days.length,
      kcal: Math.round(totalAcrossDays / days.length),
      mealCount: (days[0]?.meals || plan.meals || []).length,
    };
  }
  return {
    isWeekly: false,
    dayCount: 1,
    kcal: Math.round(sumMealsKcal(plan.meals || [])),
    mealCount: (plan.meals || []).length,
  };
}

export function PlanTemplatesPanel({ type }: PlanTemplatesPanelProps) {
  const api = useApiClient();
  const todayStr = useMemo(() => toLocalDateStr(new Date()), []);
  const [plans, setPlans] = useState<PlanRecord[]>([]);
  const [filterMode, setFilterMode] = useState<'templates' | 'assigned'>('templates');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [selectedDate, setSelectedDate] = useState<string | null>(() => toLocalDateStr(new Date()));
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClientFilter, setSelectedClientFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const handleDuplicate = async (planId: string) => {
    setDuplicatingId(planId);
    try {
      if (type === 'workout') {
        await api.duplicateWorkoutPlan(planId);
      } else {
        await api.duplicateDietPlan(planId);
      }
      toast.success('Plan duplicated as a new template');
      setFilterMode('templates');
      await loadPlans();
    } catch (err: any) {
      toast.error(err.message || 'Could not duplicate plan');
    } finally {
      setDuplicatingId(null);
    }
  };

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const isTemplate = filterMode === 'templates';
      const res =
        type === 'workout'
          ? await api.getWorkoutPlans({ isTemplate })
          : await api.getDietPlans({ isTemplate });
      setPlans((res.data as unknown as PlanRecord[]) || []);
    } catch (err: any) {
      toast.error(err.message || `Failed to load ${type} plans`);
    } finally {
      setLoading(false);
    }
  }, [api, type, filterMode]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (type === 'workout') {
        await api.deleteWorkoutPlan(deleteTarget.id);
      } else {
        await api.deleteDietPlan(deleteTarget.id);
      }
      setPlans((prev) => prev.filter((p) => (p._id || p.id) !== deleteTarget.id));
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || 'Could not delete plan');
    } finally {
      setDeleting(false);
    }
  };

  const clientOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of plans) {
      if (p.clientId?._id && p.clientId?.name) {
        map.set(p.clientId._id, p.clientId.name);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [plans]);

  const baseFilteredPlans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return plans.filter((p) => {
      if (filterMode === 'assigned' && selectedClientFilter !== 'all') {
        if (p.clientId?._id !== selectedClientFilter) return false;
      }
      if (q) {
        const nameMatch = p.name.toLowerCase().includes(q);
        const clientMatch = (p.clientId?.name || '').toLowerCase().includes(q);
        if (!nameMatch && !clientMatch) return false;
      }
      return true;
    });
  }, [plans, filterMode, selectedClientFilter, searchQuery]);

  const markedDates = useMemo(() => {
    const set = new Set<string>();
    if (filterMode !== 'assigned') return set;
    for (const p of baseFilteredPlans) {
      const d = getPlanAssignedDate(p);
      if (d) set.add(d);
    }
    return set;
  }, [baseFilteredPlans, filterMode]);

  const visiblePlans = useMemo(() => {
    if (filterMode !== 'assigned' || !selectedDate) return baseFilteredPlans;
    return baseFilteredPlans.filter((p) => getPlanAssignedDate(p) === selectedDate);
  }, [baseFilteredPlans, filterMode, selectedDate]);

  const selectedDateLabel = useMemo(() => {
    if (!selectedDate) return 'All Assigned Dates';
    if (selectedDate === todayStr) return 'Today';
    const d = new Date(`${selectedDate}T12:00:00`);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedDate, todayStr]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filterMode} onValueChange={(v) => setFilterMode(v as 'templates' | 'assigned')}>
          <TabsList className="h-9">
            <TabsTrigger value="templates" className="text-xs">
              Reusable Templates
            </TabsTrigger>
            <TabsTrigger value="assigned" className="text-xs">
              Assigned to Clients
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                filterMode === 'assigned' ? 'Search plan or client...' : 'Search templates...'
              }
              className="h-9 pl-8 text-xs"
            />
          </div>

          {filterMode === 'assigned' && (
            <Select value={selectedClientFilter} onValueChange={setSelectedClientFilter}>
              <SelectTrigger className="h-9 w-44 text-xs">
                <SelectValue placeholder="All Clients" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Clients</SelectItem>
                {clientOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Table / Cards View Switcher */}
          <div className="inline-flex h-9 items-center rounded-md border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="Table view"
              aria-label="Table view"
              className={cn(
                'inline-flex h-full items-center gap-1 rounded-sm px-2.5 text-xs font-medium transition-colors',
                viewMode === 'table'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              title="Card view"
              aria-label="Card view"
              className={cn(
                'inline-flex h-full items-center gap-1 rounded-sm px-2.5 text-xs font-medium transition-colors',
                viewMode === 'cards'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Cards</span>
            </button>
          </div>

          <Button asChild variant="outline" size="sm" className="h-9">
            <Link href="/plans/new">
              <Plus className="h-3.5 w-3.5" />
              Create {type === 'workout' ? 'Workout' : 'Diet'} Template
            </Link>
          </Button>
        </div>
      </div>

      {filterMode === 'assigned' && (
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <div className="w-full shrink-0 lg:w-[280px]">
            <DateCalendarPicker
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              markedDates={markedDates}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-4 py-2.5">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <CalendarDays className="h-4 w-4 text-primary" />
                <span>
                  {selectedDate === null
                    ? 'Showing all assigned plans'
                    : `Assigned for ${selectedDateLabel}`}
                </span>
                <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {visiblePlans.length}
                </span>
              </div>
              {selectedDate !== todayStr && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setSelectedDate(todayStr)}
                >
                  Back to Today
                </Button>
              )}
            </div>

            {loading ? (
              <Card className="space-y-3 p-5">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </Card>
            ) : visiblePlans.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  {type === 'workout' ? (
                    <Dumbbell className="h-8 w-8 text-muted-foreground" />
                  ) : (
                    <Utensils className="h-8 w-8 text-muted-foreground" />
                  )}
                  <p className="mt-3 text-sm font-medium text-foreground">
                    No {type} plans assigned for {selectedDateLabel}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Select another date on the calendar or view all assigned plans.
                  </p>
                  <div className="mt-4 flex gap-2">
                    {selectedDate !== null && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedDate(null)}
                      >
                        Show All Dates
                      </Button>
                    )}
                    {selectedDate !== todayStr && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setSelectedDate(todayStr)}
                      >
                        Jump to Today
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : viewMode === 'table' ? (
              <Card className="overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Plan name</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Start date</TableHead>
                      <TableHead>{type === 'workout' ? 'Structure' : 'Nutrition'}</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visiblePlans.map((plan) => {
                      const planId = plan._id || plan.id || '';
                      const dietStats = getDietPlanCardStats(plan);
                      return (
                        <TableRow key={planId}>
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              {type === 'workout' ? (
                                <Dumbbell className="h-4 w-4 shrink-0 text-muted-foreground" />
                              ) : (
                                <Utensils className="h-4 w-4 shrink-0 text-muted-foreground" />
                              )}
                              <div className="min-w-0">
                                <Link
                                  href={`/plans/${planId}/edit?type=${type}`}
                                  className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                                >
                                  {plan.name}
                                </Link>
                                {plan.description && (
                                  <span className="block max-w-[240px] truncate text-xs text-muted-foreground">
                                    {plan.description}
                                  </span>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-foreground">
                            {plan.clientId?.name || '—'}
                          </TableCell>
                          <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                            {plan.startDate ? new Date(plan.startDate).toLocaleDateString() : '—'}
                          </TableCell>
                          <TableCell className="text-xs tabular-nums text-muted-foreground">
                            {type === 'workout' ? (
                              <span className="inline-flex items-center gap-2">
                                <span>{plan.days?.length || 0} day(s)</span>
                                {Array.isArray(plan.videos) && plan.videos.length > 0 && (
                                  <span className="inline-flex items-center gap-1 rounded-sm border bg-muted/40 px-1.5 py-0.5 text-[11px] text-foreground">
                                    <Film className="h-3 w-3 text-primary" />
                                    {plan.videos.length}
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span>
                                {dietStats.kcal} kcal{dietStats.isWeekly ? '/day' : ''} ·{' '}
                                {dietStats.isWeekly ? `Weekly (${dietStats.dayCount}d)` : 'Single day'}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {plan.isActive !== false ? (
                              <span className="inline-flex items-center gap-1.5 rounded-md border border-success/30 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
                                Past
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button asChild variant="ghost" size="icon" className="h-7 w-7" title="Edit plan">
                                <Link href={`/plans/${planId}/edit?type=${type}`}>
                                  <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                                </Link>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                disabled={duplicatingId === planId}
                                onClick={() => handleDuplicate(planId)}
                                title="Duplicate plan as template"
                              >
                                <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                              </Button>
                              <AssignPlanDialog
                                planId={planId}
                                planName={plan.name}
                                planType={type}
                                trigger={
                                  <Button variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                                    <UserPlus className="h-3 w-3" />
                                    Copy to Client
                                  </Button>
                                }
                                onAssigned={loadPlans}
                              />
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => setDeleteTarget({ id: planId, name: plan.name })}
                                title="Delete plan"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {visiblePlans.map((plan) => {
                  const planId = plan._id || plan.id || '';
                  const dietStats = getDietPlanCardStats(plan);

                  return (
                    <Card key={planId} className="flex flex-col justify-between">
                      <CardHeader>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-accent text-primary">
                            {type === 'workout' ? (
                              <Dumbbell className="h-4 w-4" />
                            ) : (
                              <Utensils className="h-4 w-4" />
                            )}
                          </div>
                          {type === 'workout' ? (
                            <div className="flex items-center gap-1.5">
                              <Badge variant="secondary" className="tabular-nums">
                                {plan.days?.length || 0} Day(s)
                              </Badge>
                              {Array.isArray(plan.videos) && plan.videos.length > 0 && (
                                <Badge variant="outline" className="gap-1 tabular-nums">
                                  <Film className="h-3 w-3 text-primary" />
                                  {plan.videos.length}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              {dietStats.isWeekly && (
                                <Badge variant="outline" className="tabular-nums">
                                  Weekly · {dietStats.dayCount}d
                                </Badge>
                              )}
                              <Badge variant="secondary" className="tabular-nums">
                                {dietStats.kcal} kcal{dietStats.isWeekly ? '/day' : ''}
                              </Badge>
                            </div>
                          )}
                        </div>
                        <CardTitle className="pt-2">{plan.name}</CardTitle>
                        <CardDescription>
                          {plan.clientId?.name
                            ? `Assigned to ${plan.clientId.name}${
                                plan.startDate
                                  ? ` · ${new Date(plan.startDate).toLocaleDateString()}`
                                  : ''
                              }`
                            : 'Assigned plan'}
                        </CardDescription>
                        <div className="pt-1">
                          <Badge variant={plan.isActive !== false ? 'success' : 'secondary'}>
                            {plan.isActive !== false ? 'Active' : 'Past'}
                          </Badge>
                        </div>
                      </CardHeader>

                      <CardFooter className="justify-between border-t pt-4">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteTarget({ id: planId, name: plan.name })}
                            title="Delete plan"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                          <Button asChild variant="ghost" size="icon" title="Edit plan">
                            <Link href={`/plans/${planId}/edit?type=${type}`}>
                              <Pencil className="h-4 w-4 text-muted-foreground" />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={duplicatingId === planId}
                            onClick={() => handleDuplicate(planId)}
                            title="Duplicate plan as template"
                          >
                            <Copy className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </div>

                        <AssignPlanDialog
                          planId={planId}
                          planName={plan.name}
                          planType={type}
                          trigger={
                            <Button variant="outline" size="sm">
                              <UserPlus className="h-3.5 w-3.5" />
                              Copy to Client
                            </Button>
                          }
                          onAssigned={loadPlans}
                        />
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {filterMode === 'templates' && (
        loading ? (
          <Card className="space-y-3 p-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </Card>
        ) : visiblePlans.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              {type === 'workout' ? (
                <Dumbbell className="h-8 w-8 text-muted-foreground" />
              ) : (
                <Utensils className="h-8 w-8 text-muted-foreground" />
              )}
              <p className="mt-3 text-sm font-medium text-foreground">
                No reusable templates yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Create your first {type} template in the Plan Builder.
              </p>
              <Button asChild size="sm" className="mt-4">
                <Link href="/plans/new">Open Plan Builder</Link>
              </Button>
            </CardContent>
          </Card>
        ) : viewMode === 'table' ? (
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Template name</TableHead>
                  <TableHead>{type === 'workout' ? 'Days' : 'Schedule'}</TableHead>
                  <TableHead>{type === 'workout' ? 'Media' : 'Meals & water'}</TableHead>
                  {type === 'diet' && <TableHead className="text-right">Avg calories</TableHead>}
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visiblePlans.map((plan) => {
                  const planId = plan._id || plan.id || '';
                  const dietStats = getDietPlanCardStats(plan);
                  return (
                    <TableRow key={planId}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          {type === 'workout' ? (
                            <Dumbbell className="h-4 w-4 shrink-0 text-muted-foreground" />
                          ) : (
                            <Utensils className="h-4 w-4 shrink-0 text-muted-foreground" />
                          )}
                          <div className="min-w-0">
                            <Link
                              href={`/plans/${planId}/edit?type=${type}`}
                              className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                            >
                              {plan.name}
                            </Link>
                            <span className="block max-w-[320px] truncate text-xs text-muted-foreground">
                              {plan.description ||
                                (type === 'diet'
                                  ? 'Reusable IFCT diet template'
                                  : 'Reusable workout template')}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs tabular-nums text-foreground">
                        {type === 'workout' ? (
                          <span>{plan.days?.length || 0} day(s)</span>
                        ) : (
                          <span>
                            {dietStats.isWeekly ? `Weekly · ${dietStats.dayCount}d` : 'Single day'}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums text-muted-foreground">
                        {type === 'workout' ? (
                          Array.isArray(plan.videos) && plan.videos.length > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-sm border bg-muted/40 px-1.5 py-0.5 text-[11px] text-foreground">
                              <Film className="h-3 w-3 text-primary" />
                              {plan.videos.length} video(s)
                            </span>
                          ) : (
                            '—'
                          )
                        ) : (
                          <span>
                            {dietStats.mealCount} meal(s) · {plan.waterGoalMl || 2500} ml
                          </span>
                        )}
                      </TableCell>
                      {type === 'diet' && (
                        <TableCell className="text-right font-mono text-xs font-medium tabular-nums text-foreground">
                          {dietStats.kcal} kcal{dietStats.isWeekly ? '/d' : ''}
                        </TableCell>
                      )}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button asChild variant="ghost" size="icon" className="h-7 w-7" title="Edit plan">
                            <Link href={`/plans/${planId}/edit?type=${type}`}>
                              <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            disabled={duplicatingId === planId}
                            onClick={() => handleDuplicate(planId)}
                            title="Duplicate plan as template"
                          >
                            <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                          <AssignPlanDialog
                            planId={planId}
                            planName={plan.name}
                            planType={type}
                            onAssigned={loadPlans}
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setDeleteTarget({ id: planId, name: plan.name })}
                            title="Delete plan"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {visiblePlans.map((plan) => {
              const planId = plan._id || plan.id || '';
              const dietStats = getDietPlanCardStats(plan);

              return (
                <Card key={planId} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      {type === 'workout' ? (
                        <Dumbbell className="h-5 w-5 text-primary" />
                      ) : (
                        <Utensils className="h-5 w-5 text-primary" />
                      )}
                      {type === 'workout' ? (
                        <div className="flex items-center gap-1.5">
                          <Badge variant="secondary" className="tabular-nums">
                            {plan.days?.length || 0} Day(s)
                          </Badge>
                          {Array.isArray(plan.videos) && plan.videos.length > 0 && (
                            <Badge variant="outline" className="gap-1 tabular-nums">
                              <Film className="h-3 w-3 text-primary" />
                              {plan.videos.length}
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          {dietStats.isWeekly && (
                            <Badge variant="outline" className="tabular-nums">
                              Weekly · {dietStats.dayCount}d
                            </Badge>
                          )}
                          <Badge variant="secondary" className="tabular-nums">
                            {dietStats.kcal} kcal{dietStats.isWeekly ? '/day' : ''}
                          </Badge>
                        </div>
                      )}
                    </div>
                    <CardTitle className="pt-2">{plan.name}</CardTitle>
                    <CardDescription>
                      {plan.description ||
                        (type === 'diet'
                          ? `${dietStats.isWeekly ? `${dietStats.dayCount}-day plan • ` : ''}${dietStats.mealCount} meal(s) • ${plan.waterGoalMl || 2500}ml water`
                          : 'Reusable workout template')}
                    </CardDescription>
                  </CardHeader>

                  <CardFooter className="justify-between border-t pt-4">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget({ id: planId, name: plan.name })}
                        title="Delete plan"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                      <Button asChild variant="ghost" size="icon" title="Edit plan">
                        <Link href={`/plans/${planId}/edit?type=${type}`}>
                          <Pencil className="h-4 w-4 text-muted-foreground" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={duplicatingId === planId}
                        onClick={() => handleDuplicate(planId)}
                        title="Duplicate plan as template"
                      >
                        <Copy className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>

                    <AssignPlanDialog
                      planId={planId}
                      planName={plan.name}
                      planType={type}
                      onAssigned={loadPlans}
                    />
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Delete ${type} plan`}
        description={`Are you sure you want to delete "${deleteTarget?.name || 'this plan'}"? This action cannot be undone.`}
        confirmLabel="Delete plan"
        variant="destructive"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
