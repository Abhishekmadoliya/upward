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

interface TemplateOption {
  _id?: string;
  id?: string;
  name: string;
  days?: any[];
  meals?: any[];
}

interface AssignClientTemplateDialogProps {
  clientId: string;
  clientName: string;
  planType: 'workout' | 'diet';
  trigger?: React.ReactNode;
  onAssigned?: () => void;
}

export function AssignClientTemplateDialog({
  clientId,
  clientName,
  planType,
  trigger,
  onAssigned,
}: AssignClientTemplateDialogProps) {
  const api = useApiClient();
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState<TemplateOption[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    const req =
      planType === 'workout'
        ? api.getWorkoutPlans({ isTemplate: true })
        : api.getDietPlans({ isTemplate: true });

    req
      .then((res) => {
        const list = (res.data as unknown as TemplateOption[]) || [];
        setTemplates(list);
        if (list.length > 0) {
          setSelectedPlanId((prev) => prev || list[0]._id || list[0].id || '');
        }
      })
      .catch((err: any) => toast.error(err.message || 'Could not load templates'))
      .finally(() => setLoading(false));
  }, [open, planType, api]);

  useEffect(() => {
    if (!open || planType !== 'diet' || !selectedPlanId) {
      setWarnings([]);
      return;
    }
    let active = true;
    setChecking(true);
    api
      .checkDietCompatibility(selectedPlanId, clientId)
      .then((res) => {
        if (active) setWarnings(res.data?.warnings || []);
      })
      .catch(() => {
        if (active) setWarnings([]);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [open, planType, selectedPlanId, clientId, api]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanId) return;
    setAssigning(true);
    try {
      if (planType === 'workout') {
        await api.assignWorkoutPlan(selectedPlanId, clientId, startDate || undefined);
        toast.success(`Workout plan assigned to ${clientName}`);
      } else {
        const res = await api.assignDietPlan(selectedPlanId, clientId, startDate || undefined);
        toast.success(`Diet plan assigned to ${clientName}`);
        if (res.warnings && res.warnings.length > 0) {
          toast.warning(res.warnings[0]);
        }
      }
      setOpen(false);
      onAssigned?.();
    } catch (err: any) {
      toast.error(err.message || 'Could not assign plan');
    } finally {
      setAssigning(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <UserPlus className="h-3.5 w-3.5" />
            Assign {planType === 'workout' ? 'Workout' : 'Diet'}
          </Button>
        )}
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Assign {planType === 'workout' ? 'Workout' : 'Diet'} Plan to {clientName}
          </DialogTitle>
          <DialogDescription>
            Choose a reusable template to clone and activate for this client.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleAssign} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Select Template</Label>
            {loading ? (
              <div className="text-xs text-muted-foreground">Loading templates...</div>
            ) : templates.length === 0 ? (
              <div className="text-xs text-muted-foreground">
                No reusable {planType} templates found. Create one in Plans first.
              </div>
            ) : (
              <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a template" />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((t) => {
                    const id = t._id || t.id || '';
                    const meta =
                      planType === 'workout'
                        ? `${t.days?.length || 0} day(s)`
                        : `${t.meals?.length || 0} meal(s)`;
                    return (
                      <SelectItem key={id} value={id}>
                        {t.name} ({meta})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="client-assign-date">Assigned Date</Label>
            <Input
              id="client-assign-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          {planType === 'diet' && checking && (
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
              disabled={assigning || loading || templates.length === 0 || !selectedPlanId}
            >
              {assigning ? 'Assigning...' : 'Assign Plan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
