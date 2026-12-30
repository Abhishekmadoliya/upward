'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Columns3,
  MoreVertical,
  Plus,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ClientRow {
  id: string;
  name: string;
  goalType: string;
  status: 'active' | 'needs_attention';
  adherence: number;
  streakDays: number;
  assignedPlan: string;
}

const INITIAL_ROWS: ClientRow[] = [
  { id: 'c1', name: 'Rahul Verma', goalType: 'Fat Loss', status: 'needs_attention', adherence: 48, streakDays: 0, assignedPlan: 'Beginner 4-Day' },
  { id: 'c2', name: 'Amit Kumar', goalType: 'Muscle Gain', status: 'active', adherence: 92, streakDays: 14, assignedPlan: 'PPL Hypertrophy' },
  { id: 'c3', name: 'Sneha Nair', goalType: 'Fat Loss', status: 'active', adherence: 86, streakDays: 9, assignedPlan: 'Full Body 3x' },
  { id: 'c4', name: 'Priya Patel', goalType: 'General Fitness', status: 'needs_attention', adherence: 55, streakDays: 0, assignedPlan: 'Home Mobility' },
  { id: 'c5', name: 'Vikram Singh', goalType: 'Strength', status: 'active', adherence: 89, streakDays: 11, assignedPlan: 'Upper / Lower' },
  { id: 'c6', name: 'Neha Kapoor', goalType: 'Fat Loss', status: 'active', adherence: 94, streakDays: 18, assignedPlan: '1500 kcal Veg' },
];

export function ClientDataTable() {
  const [tab, setTab] = useState('all');
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [pageSize, setPageSize] = useState('10');

  const filtered = rows.filter((r) => {
    if (tab === 'attention') return r.status === 'needs_attention';
    if (tab === 'active') return r.status === 'active';
    return true;
  });

  const selectedCount = Object.values(selected).filter(Boolean).length;
  const allSelected = filtered.length > 0 && filtered.every((r) => selected[r.id]);

  const toggleAll = () => {
    if (allSelected) {
      setSelected({});
    } else {
      const next: Record<string, boolean> = {};
      filtered.forEach((r) => {
        next[r.id] = true;
      });
      setSelected(next);
    }
  };

  const updatePlan = (id: string, plan: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, assignedPlan: plan } : r)));
  };

  const attentionCount = rows.filter((r) => r.status === 'needs_attention').length;
  const activeCount = rows.filter((r) => r.status === 'active').length;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="all">Roster</TabsTrigger>
            <TabsTrigger value="attention" className="gap-1.5">
              Needs Attention
              <Badge variant="coral" className="h-5 px-1.5 text-[11px] tabular-nums">
                {attentionCount}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="active" className="gap-1.5">
              On Track
              <Badge variant="secondary" className="h-5 px-1.5 font-mono text-[11px]">
                {activeCount}
              </Badge>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Columns3 className="h-3.5 w-3.5" />
            Customize Columns
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/clients">
              <Plus className="h-3.5 w-3.5" />
              Add Client
            </Link>
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all" />
              </TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Goal Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Adherence</TableHead>
              <TableHead className="text-right">Streak</TableHead>
              <TableHead>Assigned Plan</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((row) => (
              <TableRow key={row.id} data-state={selected[row.id] ? 'selected' : undefined}>
                <TableCell>
                  <Checkbox
                    checked={!!selected[row.id]}
                    onCheckedChange={(checked) =>
                      setSelected((prev) => ({ ...prev, [row.id]: !!checked }))
                    }
                    aria-label={`Select ${row.name}`}
                  />
                </TableCell>
                <TableCell className="font-medium">
                  <Link href={`/clients/${row.id}`} className="hover:text-primary hover:underline">
                    {row.name}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="font-normal text-muted-foreground">
                    {row.goalType}
                  </Badge>
                </TableCell>
                <TableCell>
                  {row.status === 'active' ? (
                    <Badge variant="success" className="gap-1.5 font-medium">
                      <CheckCircle2 className="h-3 w-3" />
                      On Track
                    </Badge>
                  ) : (
                    <Badge variant="warning" className="gap-1.5 font-medium">
                      <AlertTriangle className="h-3 w-3" />
                      Needs Attention
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">{row.adherence}%</TableCell>
                <TableCell className="text-right font-mono tabular-nums">{row.streakDays}d</TableCell>
                <TableCell>
                  <Select value={row.assignedPlan} onValueChange={(val) => updatePlan(row.id, val)}>
                    <SelectTrigger className="h-8 w-[160px] text-xs">
                      <SelectValue placeholder="Assign plan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Beginner 4-Day">Beginner 4-Day</SelectItem>
                      <SelectItem value="PPL Hypertrophy">PPL Hypertrophy</SelectItem>
                      <SelectItem value="Full Body 3x">Full Body 3x</SelectItem>
                      <SelectItem value="Home Mobility">Home Mobility</SelectItem>
                      <SelectItem value="Upper / Lower">Upper / Lower</SelectItem>
                      <SelectItem value="1500 kcal Veg">1500 kcal Veg</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Button asChild variant="ghost" size="icon" aria-label="Open client">
                    <Link href={`/clients/${row.id}`}>
                      <MoreVertical className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Pagination Footer */}
      <div className="flex flex-col gap-3 px-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div>
          {selectedCount} of {filtered.length} row(s) selected.
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span>Rows per page</span>
            <Select value={pageSize} onValueChange={setPageSize}>
              <SelectTrigger className="h-8 w-[68px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <span className="font-medium text-foreground">Page 1 of 1</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" disabled>
              <ChevronsLeft className="h-3.5 w-3.5" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled>
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled>
              <ChevronsRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
