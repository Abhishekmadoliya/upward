import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminApi } from '@/hooks/useAdminApi';
import {
  Card,
  Input,
  PageHeader,
  Skeleton,
  TabBar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/primitives';

export function ClientsPage() {
  const api = useAdminApi();
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminClients({
        type,
        q: debounced || undefined,
      });
      setClients(res.data || []);
    } catch (err: any) {
      toast.error(err?.message || 'Could not load clients');
    } finally {
      setLoading(false);
    }
  }, [api, type, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Clients"
        description="Browse every coached and solo client account across FitPro."
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <TabBar
            value={type}
            onChange={setType}
            tabs={[
              { value: 'all', label: 'All' },
              { value: 'coached', label: 'Coached' },
              { value: 'solo', label: 'Solo' },
            ]}
          />
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, goal, trainer..."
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
                <TableHead>Client</TableHead>
                <TableHead>Trainer</TableHead>
                <TableHead>Goal</TableHead>
                <TableHead>Diet pref</TableHead>
                <TableHead className="text-right">Weight</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                    No clients match this filter.
                  </TableCell>
                </TableRow>
              ) : (
                clients.map((c) => (
                  <TableRow key={c._id}>
                    <TableCell>
                      <div className="font-medium text-foreground">{c.userId?.name || 'Client'}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.userId?.email || c.userId?.phone || '—'}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      {c.trainerId?._id ? (
                        <Link
                          to={`/trainers/${c.trainerId._id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {c.trainerId.name}
                        </Link>
                      ) : (
                        <span className="rounded-md border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground">
                          Solo
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-sm">{c.goal || '—'}</TableCell>
                    <TableCell className="text-xs capitalize text-muted-foreground">
                      {String(c.foodPreference || '—').replace('_', ' ')}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {c.currentWeightKg ? `${c.currentWeightKg} kg` : '—'}
                    </TableCell>
                    <TableCell>
                      <span className="rounded-md border bg-muted/40 px-2 py-0.5 text-[11px] font-medium capitalize">
                        {c.status || 'active'}
                      </span>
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
