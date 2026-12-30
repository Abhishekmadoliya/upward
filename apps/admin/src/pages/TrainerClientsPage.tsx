import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminApi } from '@/hooks/useAdminApi';
import {
  Button,
  Card,
  PageHeader,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/primitives';

export function TrainerClientsPage() {
  const { id = '' } = useParams();
  const api = useAdminApi();
  const [loading, setLoading] = useState(true);
  const [trainer, setTrainer] = useState<any>(null);
  const [clients, setClients] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    api
      .getAdminTrainerClients(id)
      .then((res) => {
        setTrainer(res.data?.trainer || null);
        setClients(res.data?.clients || []);
      })
      .catch((err: any) => toast.error(err?.message || 'Could not load trainer clients'))
      .finally(() => setLoading(false));
  }, [api, id]);

  return (
    <div className="space-y-6">
      <Link to="/trainers">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="h-4 w-4" />
          Back to Trainers
        </Button>
      </Link>

      <PageHeader
        title={trainer ? `${trainer.name} — Clients` : 'Trainer Clients'}
        description={
          trainer
            ? `${trainer.email || trainer.phone || ''} · ${clients.length} client(s) assigned`
            : 'Loading trainer roster...'
        }
      />

      <Card className="overflow-hidden">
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
                <TableHead>Goal</TableHead>
                <TableHead>Active workout</TableHead>
                <TableHead>Active diet</TableHead>
                <TableHead className="text-right">Weight</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                    This trainer has no assigned clients yet.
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
                    <TableCell className="text-sm">{c.goal || '—'}</TableCell>
                    <TableCell className="text-xs text-foreground">
                      {c.activeWorkout?.name || <span className="text-muted-foreground">None</span>}
                    </TableCell>
                    <TableCell className="text-xs text-foreground">
                      {c.activeDiet?.name || <span className="text-muted-foreground">None</span>}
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
