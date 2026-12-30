'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface DateCalendarPickerProps {
  selectedDate: string | null; // YYYY-MM-DD or null for "All dates"
  onSelectDate: (date: string | null) => void;
  markedDates?: Set<string>;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function DateCalendarPicker({
  selectedDate,
  onSelectDate,
  markedDates,
}: DateCalendarPickerProps) {
  const todayStr = useMemo(() => toLocalDateStr(new Date()), []);
  const initialDate = selectedDate ? new Date(`${selectedDate}T12:00:00`) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-11

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth]
  );

  const cells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    // Convert JS getDay() (0=Sun..6=Sat) to Mon-first (0=Mon..6=Sun)
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const gridStart = new Date(viewYear, viewMonth, 1 - startOffset);

    const result: { dateStr: string; dayNum: number; inMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      result.push({
        dateStr: toLocalDateStr(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === viewMonth,
      });
    }
    return result;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    onSelectDate(todayStr);
  };

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        {/* Month navigation */}
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={prevMonth}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold text-foreground">{monthLabel}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={nextMonth}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted-foreground">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

        {/* 6x7 day grid */}
        <div className="grid grid-cols-7 gap-y-1 text-center">
          {cells.map((cell) => {
            const isSelected = selectedDate === cell.dateStr;
            const isToday = todayStr === cell.dateStr;
            const hasItems = markedDates?.has(cell.dateStr);

            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => onSelectDate(cell.dateStr)}
                className={cn(
                  'relative mx-auto flex h-8 w-8 flex-col items-center justify-center rounded-md text-xs transition-colors',
                  !cell.inMonth && 'text-muted-foreground/45',
                  cell.inMonth && !isSelected && 'text-foreground hover:bg-accent',
                  isToday && !isSelected && 'font-semibold ring-1 ring-primary/50',
                  isSelected && 'bg-primary font-semibold text-primary-foreground'
                )}
              >
                <span className="tabular-nums leading-none">{cell.dayNum}</span>
                {hasItems && (
                  <span
                    className={cn(
                      'mt-0.5 h-1 w-1 rounded-full',
                      isSelected ? 'bg-primary-foreground' : 'bg-primary'
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Quick actions */}
        <div className="flex items-center justify-between gap-2 border-t pt-2.5">
          <Button
            type="button"
            variant={selectedDate === todayStr ? 'secondary' : 'outline'}
            size="sm"
            className="h-7 flex-1 text-xs"
            onClick={jumpToToday}
          >
            Today
          </Button>
          <Button
            type="button"
            variant={selectedDate === null ? 'secondary' : 'outline'}
            size="sm"
            className="h-7 flex-1 text-xs"
            onClick={() => onSelectDate(null)}
          >
            All Dates
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
