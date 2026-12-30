'use client';

import React, { useState } from 'react';
import { Check, Copy, FileSpreadsheet, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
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

interface BulkInviteDialogProps {
  onCreated?: () => void;
}

type BulkInviteRow = { name?: string; phone?: string; email?: string; goal?: string };

function parseCsvRows(raw: string): BulkInviteRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstCols = lines[0].split(',').map((p) => p.trim().toLowerCase());
  const hasHeader =
    firstCols.includes('phone') || firstCols.includes('email') || firstCols.includes('name');

  const nameIdx = hasHeader ? firstCols.indexOf('name') : 0;
  const phoneIdx = hasHeader ? firstCols.indexOf('phone') : -1;
  const emailIdx = hasHeader ? firstCols.indexOf('email') : -1;
  const goalIdx = hasHeader ? firstCols.indexOf('goal') : 2;

  const rows: BulkInviteRow[] = [];
  for (let i = hasHeader ? 1 : 0; i < lines.length; i++) {
    const parts = lines[i].split(',').map((p) => p.trim());
    if (hasHeader) {
      const name = nameIdx >= 0 ? parts[nameIdx] : undefined;
      const phone = phoneIdx >= 0 ? parts[phoneIdx] : undefined;
      const email = emailIdx >= 0 ? parts[emailIdx]?.toLowerCase() : undefined;
      const goal = goalIdx >= 0 ? parts[goalIdx] : undefined;
      if (phone || email) {
        rows.push({
          ...(name ? { name } : {}),
          ...(phone ? { phone } : {}),
          ...(email ? { email } : {}),
          ...(goal ? { goal } : {}),
        });
      }
    } else if (parts.length === 1 && parts[0]) {
      if (parts[0].includes('@')) {
        rows.push({ email: parts[0].toLowerCase() });
      } else {
        rows.push({ phone: parts[0] });
      }
    } else if (parts.length >= 2) {
      const [col1, col2, col3] = parts;
      if (col2) {
        const isEmail = col2.includes('@');
        rows.push({
          ...(col1 ? { name: col1 } : {}),
          ...(isEmail ? { email: col2.toLowerCase() } : { phone: col2 }),
          ...(col3 ? { goal: col3 } : {}),
        });
      }
    }
  }
  return rows;
}

export function BulkInviteDialog({ onCreated }: BulkInviteDialogProps) {
  const api = useApiClient();
  const [open, setOpen] = useState(false);
  const [csvText, setCsvText] = useState(
    'name,phone,email,goal\nRahul Sharma,+91 9876543210,,Fat Loss\nPriya Nair,,priya@example.com,Strength'
  );
  const [loading, setLoading] = useState(false);
  const [createdLinks, setCreatedLinks] = useState<string[]>([]);
  const [copiedAll, setCopiedAll] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const parsed = parseCsvRows(csvText);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsed.length === 0) {
      toast.error('No valid rows found. Format: name,phone,goal');
      return;
    }
    setLoading(true);

    try {
      const res = await api.createBulkInvites(parsed);
      const links = (res.data || []).map(
        (inv) => `${window.location.origin}/invite/${inv.token}`
      );
      setCreatedLinks(links);
      toast.success(`Generated ${links.length} invite link(s)`);
      onCreated?.();
    } catch (err: any) {
      toast.error(err.message || 'Could not generate bulk invites');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyAll = async () => {
    await navigator.clipboard.writeText(createdLinks.join('\n'));
    setCopiedAll(true);
    toast.success('All invite links copied');
    setTimeout(() => setCopiedAll(false), 1500);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <FileSpreadsheet className="h-4 w-4" />
          Bulk CSV Invites
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Bulk Import &amp; Invites (CSV)</DialogTitle>
          <DialogDescription>
            Upload a CSV or paste rows in <code className="font-mono">name,phone,email,goal</code> or <code className="font-mono">name,email,goal</code> format to generate up to 100 invite links at once.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="csv-upload" className="cursor-pointer">
              <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/60 px-3 py-1.5 text-xs font-medium hover:bg-muted">
                <Upload className="h-3.5 w-3.5" />
                Upload .CSV file
              </span>
              <input
                id="csv-upload"
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleFileUpload}
              />
            </Label>
            <span className="text-xs tabular-nums text-muted-foreground">
              {parsed.length} row(s) detected
            </span>
          </div>

          <Textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="font-mono text-xs"
          />

          {createdLinks.length > 0 && (
            <div className="space-y-2 rounded-lg border bg-muted/50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-success">
                  Generated {createdLinks.length} invite link(s)
                </span>
                <Button type="button" variant="outline" size="sm" onClick={handleCopyAll}>
                  {copiedAll ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy All
                </Button>
              </div>
              <div className="max-h-28 space-y-1 overflow-y-auto font-mono text-[11px] text-muted-foreground">
                {createdLinks.map((l) => (
                  <div key={l} className="truncate">
                    {l}
                  </div>
                ))}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="submit" disabled={loading || parsed.length === 0}>
              {loading ? 'Generating...' : `Generate ${parsed.length} Invite(s)`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
