'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Globe, Loader2, MessageCircle, Send, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { LeadStatus } from '@fitpro/constants';
import type { Lead } from '@fitpro/shared-types';
import { useApiClient } from '@/hooks/useApiClient';
import { PageHeader } from '@/components/shared/PageHeader';
import { ClientInviteDialog } from '@/components/invites/InviteDialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const GOAL_LABELS: Record<string, string> = {
  fat_loss: 'Fat Loss & Toning',
  muscle_gain: 'Muscle Building',
  stamina: 'Strength & Mobility',
  lifestyle: 'General Health & PCOD/Thyroid',
};

export default function LeadsDashboardPage() {
  const api = useApiClient();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [invitedId, setInvitedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getTrainerLeads()
      .then((res) => {
        if (!cancelled) {
          setLeads(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch((err: any) => {
        toast.error(err.message || 'Could not load leads.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api]);

  const handleStatusChange = async (leadId: string, status: LeadStatus) => {
    setUpdatingId(leadId);
    try {
      const res = await api.updateLeadStatus(leadId, status);
      const updated = res.data;
      setLeads((prev) =>
        prev.map((item) => {
          const itemId = (item as any)._id || item.id;
          return itemId === leadId ? { ...item, status: updated.status } : item;
        })
      );
      toast.success('Lead status updated');
    } catch (err: any) {
      toast.error(err.message || 'Could not update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const newCount = leads.filter((l) => l.status === LeadStatus.NEW).length;
  const convertedCount = leads.filter((l) => l.status === LeadStatus.CONVERTED).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prospective Leads"
        description="Live inquiries captured from your published coaching website."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/settings/website">
                <Settings className="h-4 w-4" />
                Edit Website
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/site/preview">
                <Globe className="h-4 w-4" />
                Preview Site
              </Link>
            </Button>
          </>
        }
      />

      {/* Pipeline Summary Strip */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3">
        <div className="bg-card px-5 py-3.5">
          <div className="text-xs font-medium text-muted-foreground">Total inquiries</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
            {leads.length}
          </div>
        </div>
        <div className="bg-card px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            New leads
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
            {newCount}
          </div>
        </div>
        <div className="bg-card px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            Converted
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
            {convertedCount}
          </div>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="text-sm font-semibold text-foreground">Inbound inquiries</div>
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
            {leads.length} record{leads.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-xs text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading leads...
          </div>
        ) : leads.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">No leads captured yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Publish your coaching site and share your subdomain link to receive inquiries here.
            </p>
            <Button asChild size="sm" variant="outline" className="mt-4">
              <Link href="/settings/website">Open Website Studio</Link>
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Prospect</TableHead>
                <TableHead>Goal</TableHead>
                <TableHead>Inquiry date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => {
                const leadId = (lead as any)._id || lead.id;
                const cleanPhone = (lead.phone || '').replace(/[^0-9]/g, '');
                const waHref = cleanPhone
                  ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                      `Hi ${lead.name}! Thanks for applying for coaching through my Upward website.`
                    )}`
                  : '#';
                return (
                  <TableRow key={leadId}>
                    <TableCell>
                      <div className="font-medium text-foreground">{lead.name}</div>
                      <div className="font-mono text-xs text-muted-foreground">{lead.phone}</div>
                      {lead.note && (
                        <div className="mt-0.5 max-w-xs truncate text-[11px] text-muted-foreground">
                          {lead.note}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {GOAL_LABELS[lead.goal] || lead.goal}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {lead.createdAt
                        ? new Date(lead.createdAt).toLocaleDateString()
                        : '—'}
                    </TableCell>
                    <TableCell>
                      <select
                        value={lead.status}
                        disabled={updatingId === leadId}
                        onChange={(e) =>
                          handleStatusChange(leadId, e.target.value as LeadStatus)
                        }
                        className="rounded-md border border-input bg-background px-2 py-1 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                      >
                        <option value={LeadStatus.NEW}>New lead</option>
                        <option value={LeadStatus.CONTACTED}>Contacted</option>
                        <option value={LeadStatus.CONVERTED}>Converted</option>
                        <option value={LeadStatus.ARCHIVED}>Archived</option>
                      </select>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        {cleanPhone && (
                          <Button
                            asChild
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            aria-label="Chat on WhatsApp"
                          >
                            <a href={waHref} target="_blank" rel="noopener noreferrer">
                              <MessageCircle className="h-3.5 w-3.5 text-success" />
                            </a>
                          </Button>
                        )}
                        <ClientInviteDialog
                          defaultPhone={lead.phone}
                          clientName={lead.name}
                          onInviteCreated={() => {
                            setInvitedId(leadId);
                            void handleStatusChange(leadId, LeadStatus.CONTACTED);
                          }}
                          trigger={
                            <Button
                              size="sm"
                              className="h-7 px-2.5 text-xs"
                              variant={invitedId === leadId ? 'secondary' : 'default'}
                            >
                              <Send className="h-3 w-3" />
                              {invitedId === leadId ? 'Invite Sent' : 'Send Invite'}
                            </Button>
                          }
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
