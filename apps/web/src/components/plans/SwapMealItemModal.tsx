'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Minus, Plus, Search, Shuffle } from 'lucide-react';
import { FoodPreference } from '@fitpro/constants';
import { PickerFood } from '@/components/plans/FoodPickerModal';
import { getMealImageUrl } from '@/components/plans/meal-visuals';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const PREF_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Veg', value: FoodPreference.VEG },
  { label: 'Non-Veg', value: FoodPreference.NON_VEG },
  { label: 'Egg', value: FoodPreference.EGGETARIAN },
  { label: 'Vegan', value: FoodPreference.VEGAN },
];

interface SwapMealItemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  currentName?: string;
  currentPortion?: number;
  mealType?: string;
  substitutions?: string[];
  foods: PickerFood[];
  showApplyScope?: boolean;
  dayLabel?: string;
  onConfirmSwap: (
    pickedFood: PickerFood,
    portionMultiplier: number,
    applyScope: 'day' | 'all'
  ) => Promise<void> | void;
}

export function SwapMealItemModal({
  open,
  onOpenChange,
  title,
  currentName,
  currentPortion = 1,
  mealType = 'lunch',
  substitutions = [],
  foods,
  showApplyScope = false,
  dayLabel = 'today',
  onConfirmSwap,
}: SwapMealItemModalProps) {
  const [search, setSearch] = useState('');
  const [pref, setPref] = useState('all');
  const [selectedId, setSelectedId] = useState<string>('');
  const [portion, setPortion] = useState<number>(currentPortion || 1);
  const [applyScope, setApplyScope] = useState<'day' | 'all'>('day');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSearch('');
    setPref('all');
    setSelectedId('');
    setPortion(Math.max(0.5, Number(currentPortion) || 1));
    setApplyScope('day');
  }, [open, currentPortion]);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foods.filter((f) => {
      if (pref !== 'all' && f.preference !== pref) return false;
      if (q && !f.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [foods, search, pref]);

  const selectedFood = useMemo(
    () => foods.find((f) => String(f._id || f.id) === selectedId) || null,
    [foods, selectedId]
  );

  const handleRandomPick = () => {
    const pool = filteredFoods.length > 0 ? filteredFoods : foods;
    if (pool.length === 0) return;
    const candidates = pool.filter((f) => f.name !== currentName);
    const list = candidates.length > 0 ? candidates : pool;
    const random = list[Math.floor(Math.random() * list.length)];
    setSelectedId(String(random._id || random.id));
  };

  const adjustPortion = (delta: number) => {
    setPortion((p) => Math.min(10, Math.max(0.5, Math.round((p + delta) * 2) / 2)));
  };

  const handleConfirm = async () => {
    if (!selectedFood) return;
    setSaving(true);
    try {
      await onConfirmSwap(selectedFood, portion, applyScope);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-[24px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-extrabold">
            <ArrowLeftRight className="h-4 w-4 text-[#4ea854]" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {currentName ? (
              <>
                Replacing <strong className="text-foreground">{currentName}</strong>. Choose a food and set its quantity below.
              </>
            ) : (
              'Search the food database, pick a replacement, and set the portion quantity.'
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5">
          {/* Coach-approved substitution quick search chips */}
          {substitutions.length > 0 && (
            <div className="rounded-2xl bg-amber-50/70 p-3 dark:bg-amber-500/10">
              <p className="mb-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                Coach-approved swaps (tap to search)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {substitutions.map((sub, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSearch(sub.replace(/^\d+[a-zA-Z]*\s+/, ''))}
                    className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-800 shadow-sm hover:bg-amber-100 dark:bg-card dark:text-amber-300"
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Search + Random */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search replacement food (e.g., Paneer, Eggs, Oats)..."
                className="rounded-full pl-9"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={handleRandomPick}
              title="Highlight a random food matching your filter"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#4ea854]" />
              Surprise me
            </Button>
          </div>

          {/* Dietary Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {PREF_FILTERS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPref(p.value)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                  pref === p.value
                    ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-muted dark:text-muted-foreground'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Food Results Grid */}
          <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {filteredFoods.length === 0 ? (
              <p className="col-span-full py-8 text-center text-xs text-muted-foreground">
                No foods match &ldquo;{search}&rdquo;.
              </p>
            ) : (
              filteredFoods.map((f) => {
                const id = String(f._id || f.id);
                const selected = id === selectedId;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedId(id)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-2xl border p-2 text-left transition-all',
                      selected
                        ? 'border-[#4ea854] bg-emerald-50/70 ring-1 ring-[#4ea854] dark:bg-emerald-500/15'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-border dark:bg-card dark:hover:bg-muted/40'
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getMealImageUrl(f.name, mealType, f.imageUrl)}
                      alt={f.name}
                      className="h-12 w-12 shrink-0 rounded-xl bg-muted object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-foreground">{f.name}</div>
                      <div className="truncate text-[10px] text-muted-foreground">
                        {f.servingSize}
                      </div>
                      <div className="mt-0.5 text-[10px] font-semibold tabular-nums text-slate-600 dark:text-muted-foreground">
                        {f.calories} cal · {f.protein}P / {f.carbs}C / {f.fat}F
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Quantity & Preview Bar */}
          {selectedFood && (
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold text-foreground">
                    {selectedFood.name}
                  </div>
                  <div className="text-xs font-medium tabular-nums text-[#2e7d32] dark:text-emerald-300">
                    {Math.round(selectedFood.calories * portion)} cal ·{' '}
                    {Number((selectedFood.protein * portion).toFixed(1))}P /{' '}
                    {Number((selectedFood.carbs * portion).toFixed(1))}C /{' '}
                    {Number((selectedFood.fat * portion).toFixed(1))}F
                  </div>
                </div>

                {/* Quantity Stepper */}
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-1 shadow-sm dark:bg-card">
                  <button
                    type="button"
                    title="Decrease quantity by 0.5×"
                    disabled={portion <= 0.5}
                    onClick={() => adjustPortion(-0.5)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40 dark:bg-muted dark:text-foreground"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[44px] text-center text-xs font-extrabold tabular-nums text-foreground">
                    {portion}×
                  </span>
                  <button
                    type="button"
                    title="Increase quantity by 0.5×"
                    disabled={portion >= 10}
                    onClick={() => adjustPortion(0.5)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40 dark:bg-muted dark:text-foreground"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {showApplyScope && (
                <div className="flex flex-wrap items-center gap-2 border-t border-emerald-200/70 pt-2.5 text-xs dark:border-emerald-500/20">
                  <span className="font-semibold text-slate-600 dark:text-muted-foreground">
                    Apply to:
                  </span>
                  <button
                    type="button"
                    onClick={() => setApplyScope('day')}
                    className={cn(
                      'rounded-full px-3 py-1 font-semibold',
                      applyScope === 'day'
                        ? 'bg-[#4ea854] text-white'
                        : 'bg-white text-slate-600 dark:bg-card dark:text-muted-foreground'
                    )}
                  >
                    {dayLabel} only
                  </button>
                  <button
                    type="button"
                    onClick={() => setApplyScope('all')}
                    className={cn(
                      'rounded-full px-3 py-1 font-semibold',
                      applyScope === 'all'
                        ? 'bg-[#4ea854] text-white'
                        : 'bg-white text-slate-600 dark:bg-card dark:text-muted-foreground'
                    )}
                  >
                    All 7 days
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!selectedFood || saving}
            onClick={handleConfirm}
            className="rounded-full bg-[#4ea854] font-bold hover:bg-[#429248]"
          >
            {saving
              ? 'Swapping...'
              : selectedFood
                ? `Swap with ${selectedFood.name} (${portion}×)`
                : 'Select a food to swap'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
