import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminApi } from '@/hooks/useAdminApi';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/primitives';

export function TrainersPage() {
  const api = useAdminApi();
  const [trainers, setTrainers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminTrainers(debounced || undefined);
      setTrainers(res.data || []);
    } catch (err: any) {
      toast.error(err?.message || 'Could not load trainers');
    } finally {
      setLoading(false);
    }
  }, [api, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trainers & Clients"
        description="Inspect coaches, their roster counts, created plans, and individual client lists."
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {trainers.length} trainer{trainers.length === 1 ? '' : 's'}
          </span>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trainer name, email, phone..."
              className="pl-8"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Trainer</TableHead>
                <TableHead>Brand / Slug</TableHead>
                <TableHead>Specialization</TableHead>
                <TableHead className="text-right">Clients</TableHead>
                <TableHead className="text-right">Workout plans</TableHead>
                <TableHead className="text-right">Diet plans</TableHead>
                <TableHead className="text-right">Roster</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trainers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                    No trainers found.
                  </TableCell>
                </TableRow>
              ) : (
                trainers.map((t) => (
                  <TableRow key={t._id}>
                    <TableCell>
                      <div className="font-medium text-foreground">{t.name}</div>
                      <div className="text-xs text-muted-foreground">{t.email || t.phone || '—'}</div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="text-foreground">{t.profile?.brandName || '—'}</div>
                      {t.profile?.slug && (
                        <code className="font-mono text-[11px] text-muted-foreground">
                          /{t.profile.slug}
                        </code>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(t.profile?.specialization || []).length > 0 ? (
                          t.profile.specialization.slice(0, 2).map((s: string) => (
                            <Badge key={s} variant="secondary" className="text-[10px]">
                              {s}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                      {t.clientCount}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {t.workoutPlanCount}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {t.dietPlanCount}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link to={`/trainers/${t._id}`}>
                        <Button variant="outline" size="sm" className="h-7 px-2.5">
                          View clients
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
