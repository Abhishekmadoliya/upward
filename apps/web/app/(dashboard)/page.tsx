'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  MessageSquare,
  Plus,
  Target,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { ClientInviteDialog } from '@/components/invites/InviteDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { WeeklyAdherenceBarChart } from '@/components/dashboard/WeeklyAdherenceBarChart';

export default function DashboardPage() {
  const api = useApiClient();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<{
    stats: {
      activeClients: number;
      adherence7d: number;
      checkInsDue: number;
      unreadMessages: number;
    };
    needsAttention: {
      clientId: string;
      userId: string;
      name: string;
      reason: string;
      chip: string;
    }[];
    weeklyAdherence: { day: string; date: string; adherence: number }[];
  } | null>(null);

  useEffect(() => {
    api
      .getTrainerDashboard()
      .then((res) => setDashboard(res.data || null))
      .catch((err: any) => {
        toast.error(err?.message || 'Could not load coaching overview');
      })
      .finally(() => setLoading(false));
  }, [api]);

  const stats = dashboard?.stats || {
    activeClients: 0,
    adherence7d: 0,
    checkInsDue: 0,
    unreadMessages: 0,
  };
  const needsAttention = dashboard?.needsAttention || [];

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Coach Overview"
        description={`${todayFormatted} · ${needsAttention.length} client${needsAttention.length === 1 ? '' : 's'} requiring review`}
        actions={
          <ClientInviteDialog
            trigger={
              <Button>
                <Plus className="h-4 w-4" />
                Add client
              </Button>
            }
          />
        }
      />

      {/* Unified 4-Column KPI Strip — Hairline Divided, Numbers Only */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          <>
            <Skeleton className="h-[104px] w-full rounded-none" />
            <Skeleton className="h-[104px] w-full rounded-none" />
            <Skeleton className="h-[104px] w-full rounded-none" />
            <Skeleton className="h-[104px] w-full rounded-none" />
          </>
        ) : (
          <>
            <StatCard
              label="Active clients"
              value={stats.activeClients}
              hint="Current coaching roster"
              className="rounded-none border-0"
            />
            <StatCard
              label="Plan adherence"
              value={`${stats.adherence7d}%`}
              hint="7-day workout & meal logs"
              tone={stats.adherence7d >= 70 ? 'success' : 'default'}
              className="rounded-none border-0"
            />
            <StatCard
              label="Check-ins due"
              value={stats.checkInsDue}
              hint="Awaiting trainer feedback"
              tone={stats.checkInsDue > 0 ? 'warning' : 'default'}
              className="rounded-none border-0"
            />
            <StatCard
              label="Unread messages"
              value={stats.unreadMessages}
              hint="Client chat inbox"
              tone={stats.unreadMessages > 0 ? 'warning' : 'default'}
              className="rounded-none border-0"
            />
          </>
        )}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Needs Attention Queue (Operational Table) */}
        <Card className="overflow-hidden lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b px-5 py-3.5">
            <div>
              <CardTitle className="text-sm font-semibold">Needs attention</CardTitle>
              <p className="text-xs text-muted-foreground">
                Clients flagged for missed logs or overdue check-ins
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-1 text-xs font-medium tabular-nums text-foreground">
              <span
                className={
                  needsAttention.length > 0
                    ? 'h-1.5 w-1.5 rounded-full bg-destructive'
                    : 'h-1.5 w-1.5 rounded-full bg-success'
                }
              />
              {needsAttention.length > 0
                ? `${needsAttention.length} require action`
                : 'All on track'}
            </span>
          </CardHeader>

          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
            ) : needsAttention.length === 0 ? (
              <div className="flex items-center gap-2.5 px-5 py-8 text-sm text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>All active clients have logged activity in the last 48 hours.</span>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Status note</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {needsAttention.map((item, idx) => {
                    const initials = item.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();
                    const priority = idx === 0 ? 'high' : idx === 1 ? 'medium' : 'review';

                    return (
                      <TableRow key={item.clientId}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-7 w-7 shrink-0">
                              <AvatarFallback className="bg-muted text-[11px] font-medium">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <Link
                              href={`/clients/${item.clientId}`}
                              className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                            >
                              {item.name}
                            </Link>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {item.reason}
                        </TableCell>
                        <TableCell>
                          {priority === 'high' ? (
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
                              <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
                              High
                            </span>
                          ) : priority === 'medium' ? (
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-warning/30 bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning">
                              <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                              Medium
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              <span className="h-1.5 w-1.5 rounded-full bg-info" />
                              Review
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                            <Link href={`/clients/${item.clientId}`}>
                              Review
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Adherence Chart + Compact Shortcuts List */}
        <div className="space-y-6 lg:col-span-5">
          <WeeklyAdherenceBarChart
            data={dashboard?.weeklyAdherence}
            headlineRate={stats.adherence7d}
          />

          <Card className="overflow-hidden">
            <CardHeader className="border-b px-5 py-3.5">
              <CardTitle className="text-sm font-semibold">Coaching shortcuts</CardTitle>
            </CardHeader>
            <CardContent className="divide-y p-0">
              {[
                {
                  href: '/clients',
                  icon: Users,
                  title: 'Client roster',
                  meta: 'Filter, pause, or invite clients',
                },
                {
                  href: '/plans/new',
                  icon: ClipboardList,
                  title: 'Build plan template',
                  meta: 'Workout schedule or IFCT diet plan',
                },
                {
                  href: '/messages',
                  icon: MessageSquare,
                  title: 'Messages',
                  meta: '1-on-1 client check-in inbox',
                },
                {
                  href: '/leads',
                  icon: Target,
                  title: 'Leads',
                  meta: 'Website inquiries & conversion',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-muted/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground">{item.title}</div>
                        <div className="truncate text-xs text-muted-foreground">{item.meta}</div>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
