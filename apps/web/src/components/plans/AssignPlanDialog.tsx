'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface ClientOption {
  _id?: string;
  id?: string;
  userId?: {
    _id?: string;
    name?: string;
    phone?: string;
  };
}

interface AssignPlanDialogProps {
  planId: string;
  planName: string;
  planType: 'workout' | 'diet';
  trigger?: React.ReactNode;
  onAssigned?: () => void;
}

export function AssignPlanDialog({
  planId,
  planName,
  planType,
  trigger,
  onAssigned,
}: AssignPlanDialogProps) {
  const api = useApiClient();
  const [open, setOpen] = useState(false);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loadingClients, setLoadingClients] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [checkingCompatibility, setCheckingCompatibility] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoadingClients(true);

    api
      .getClients()
      .then((res) => {
        const list = (res.data as unknown as ClientOption[]) || [];
        setClients(list);
        if (list.length > 0 && !selectedClientId) {
          setSelectedClientId(list[0]._id || list[0].id || '');
        }
      })
      .catch((err: any) => toast.error(err.message || 'Could not load clients'))
      .finally(() => setLoadingClients(false));
  }, [open, api, selectedClientId]);

  useEffect(() => {
    if (!open || planType !== 'diet' || !selectedClientId) {
      setWarnings([]);
      return;
    }
    let active = true;
    setCheckingCompatibility(true);
    api
      .checkDietCompatibility(planId, selectedClientId)
      .then((res) => {
        if (active) setWarnings(res.data?.warnings || []);
      })
      .catch(() => {
        if (active) setWarnings([]);
      })
      .finally(() => {
        if (active) setCheckingCompatibility(false);
      });
    return () => {
      active = false;
    };
  }, [open, planType, planId, selectedClientId, api]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId) return;
    setAssigning(true);

    try {
      if (planType === 'workout') {
        await api.assignWorkoutPlan(planId, selectedClientId, startDate || undefined);
        toast.success(`"${planName}" assigned to client`);
      } else {
        const res = await api.assignDietPlan(planId, selectedClientId, startDate || undefined);
        toast.success(`"${planName}" assigned to client`);
        if (res.warnings && res.warnings.length > 0) {
          toast.warning(res.warnings[0]);
        }
      }
      onAssigned?.();
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to assign plan');
    } finally {
      setAssigning(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== undefined ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <UserPlus className="h-3.5 w-3.5" />
            Assign
          </Button>
        </DialogTrigger>
      )}

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign {planType === 'workout' ? 'Workout' : 'Diet'} Plan</DialogTitle>
          <DialogDescription>
            Clone &ldquo;{planName}&rdquo; and assign it as an active plan for a client.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleAssign} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Select Client</Label>
            {loadingClients ? (
              <div className="text-xs text-muted-foreground">Loading your clients...</div>
            ) : clients.length === 0 ? (
              <div className="text-xs text-muted-foreground">
                No active clients found. Invite a client first.
              </div>
            ) : (
              <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => {
                    const id = c._id || c.id || '';
                    const label = c.userId?.name || c.userId?.phone || id;
                    return (
                      <SelectItem key={id} value={id}>
                        {label}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="assign-start-date">Assigned Date</Label>
            <Input
              id="assign-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          {planType === 'diet' && checkingCompatibility && (
            <p className="text-xs text-muted-foreground">
              Checking client allergies &amp; food preference...
            </p>
          )}

          {planType === 'diet' && warnings.length > 0 && (
            <div className="space-y-1.5 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
                <span>Client Allergy / Diet Warnings ({warnings.length})</span>
              </div>
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                {warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <DialogFooter>
            <Button
              type="submit"
              disabled={assigning || loadingClients || clients.length === 0 || !selectedClientId}
            >
              {assigning ? 'Assigning...' : 'Assign Plan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
