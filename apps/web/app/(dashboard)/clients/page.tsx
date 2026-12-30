'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Lock,
  Mail,
  MessageCircle,
  Trash2,
  PauseCircle,
  Archive,
  PlayCircle,
} from 'lucide-react';
import { ClientStatus } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ClientInviteDialog } from '@/components/invites/InviteDialog';
import { BulkInviteDialog } from '@/components/invites/BulkInviteDialog';
import { ManagedClientDialog } from '@/components/clients/ManagedClientDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface PopulatedClient {
  _id?: string;
  id?: string;
  goal?: string;
  foodPreference?: string;
  tags?: string[];
  isManaged?: boolean;
  status?: ClientStatus | string;
  currentWeightKg?: number;
  userId?: {
    _id?: string;
    name?: string;
    phone?: string;
    email?: string;
    avatarUrl?: string;
  };
}

interface PendingInvite {
  _id?: string;
  id?: string;
  token: string;
  phone?: string;
  email?: string;
  status: string;
  expiresAt: string;
  createdAt?: string;
}

export default function ClientsPage() {
  const api = useApiClient();
  const [clients, setClients] = useState<PopulatedClient[]>([]);
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('all');
  const [activeTab, setActiveTab] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [clientsRes, invitesRes] = await Promise.all([
        api.getClients(),
        api.getInvites('pending'),
      ]);
      setClients((clientsRes.data as unknown as PopulatedClient[]) || []);
      setPendingInvites((invitesRes.data as unknown as PendingInvite[]) || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load clients and invites');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCopyInvite = async (invite: PendingInvite) => {
    const id = invite._id || invite.id || invite.token;
    const url = `${window.location.origin}/invite/${invite.token}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success('Invite link copied to clipboard');
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleRevokeInvite = (invite: PendingInvite) => {
    const id = invite._id || invite.id;
    if (!id) return;
    setConfirmState({
      open: true,
      title: 'Revoke pending invite',
      description: `Are you sure you want to revoke the invite for ${invite.email || invite.phone || 'this contact'}? The onboarding link will stop working.`,
      confirmLabel: 'Revoke invite',
      onConfirm: async () => {
        try {
          await api.revokeInvite(id);
          setPendingInvites((prev) => prev.filter((i) => (i._id || i.id) !== id));
          toast.success('Pending invite revoked');
        } catch (err: any) {
          toast.error(err.message || 'Could not revoke invite');
        }
      },
    });
  };

  const handleStatusChange = async (clientId: string, nextStatus: ClientStatus) => {
    const runUpdate = async () => {
      try {
        await api.updateClient(clientId, { status: nextStatus });
        setClients((prev) =>
          prev.map((c) => ((c._id || c.id) === clientId ? { ...c, status: nextStatus } : c))
        );
        const label =
          nextStatus === ClientStatus.ARCHIVED
            ? 'Client archived'
            : nextStatus === ClientStatus.PAUSED
            ? 'Client paused'
            : 'Client activated';
        toast.success(label);
      } catch (err: any) {
        toast.error(err.message || 'Could not update client status');
      }
    };

    if (nextStatus === ClientStatus.ARCHIVED) {
      setConfirmState({
        open: true,
        title: 'Archive client',
        description:
          'Archiving hides this client from your active roster while preserving their workout and nutrition history.',
        confirmLabel: 'Archive client',
        onConfirm: runUpdate,
      });
      return;
    }

    await runUpdate();
  };

  const activeCount = clients.filter(
    (c) => c.status === ClientStatus.ACTIVE || c.status === ClientStatus.NEEDS_ATTENTION || !c.status
  ).length;
  const pausedCount = clients.filter((c) => c.status === ClientStatus.PAUSED).length;
  const archivedCount = clients.filter((c) => c.status === ClientStatus.ARCHIVED).length;

  const allTags = Array.from(
    new Set(clients.flatMap((c) => c.tags || []).filter(Boolean))
  ).sort();

  const filteredClients = clients.filter((c) => {
    const name = c.userId?.name || 'Client';
    const goal = c.goal || '';
    const phone = c.userId?.phone || '';
    const email = c.userId?.email || '';
    const matchesSearch =
      name.toLowerCase().includes(search.toLowerCase()) ||
      goal.toLowerCase().includes(search.toLowerCase()) ||
      phone.toLowerCase().includes(search.toLowerCase()) ||
      email.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (selectedTag !== 'all' && !(c.tags || []).includes(selectedTag)) return false;

    if (activeTab === 'all') return c.status !== ClientStatus.ARCHIVED;
    if (activeTab === ClientStatus.ACTIVE) {
      return c.status === ClientStatus.ACTIVE || c.status === ClientStatus.NEEDS_ATTENTION || !c.status;
    }
    if (activeTab === ClientStatus.PAUSED) return c.status === ClientStatus.PAUSED;
    if (activeTab === ClientStatus.ARCHIVED) return c.status === ClientStatus.ARCHIVED;
    return true;
  });

  const filteredInvites = pendingInvites.filter((inv) => {
    const contact = inv.email || inv.phone || 'Open invite';
    return (
      contact.toLowerCase().includes(search.toLowerCase()) ||
      (inv.phone || '').toLowerCase().includes(search.toLowerCase()) ||
      (inv.email || '').toLowerCase().includes(search.toLowerCase()) ||
      inv.token.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        description="Manage active, invited, paused, and archived clients."
        actions={
          <>
            <ManagedClientDialog onCreated={loadData} />
            <BulkInviteDialog onCreated={loadData} />
            <ClientInviteDialog onInviteCreated={loadData} />
          </>
        }
      />

      {/* Roster KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4">
        <div className="bg-card px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            Active roster
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
            {loading ? '—' : activeCount}
          </div>
        </div>
        <div className="bg-card px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-warning" />
            Pending invites
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
            {loading ? '—' : pendingInvites.length}
          </div>
        </div>
        <div className="bg-card px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
            Paused
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
            {loading ? '—' : pausedCount}
          </div>
        </div>
        <div className="bg-card px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/30" />
            Archived
          </div>
          <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
            {loading ? '—' : archivedCount}
          </div>
        </div>
      </div>

      {/* Unified Toolbar + Table Panel */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b bg-card px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="h-9 flex-wrap">
              <TabsTrigger value="all" className="text-xs">
                All
                <span className="ml-1.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {clients.length - archivedCount}
                </span>
              </TabsTrigger>
              <TabsTrigger value={ClientStatus.ACTIVE} className="text-xs">
                Active
                <span className="ml-1.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {activeCount}
                </span>
              </TabsTrigger>
              <TabsTrigger value="invited" className="gap-1.5 text-xs">
                Invited
                <span
                  className={
                    pendingInvites.length > 0
                      ? 'rounded-sm bg-warning/15 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-warning'
                      : 'font-mono text-[11px] tabular-nums text-muted-foreground'
                  }
                >
                  {pendingInvites.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value={ClientStatus.PAUSED} className="text-xs">
                Paused
                <span className="ml-1.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {pausedCount}
                </span>
              </TabsTrigger>
              <TabsTrigger value={ClientStatus.ARCHIVED} className="text-xs">
                Archived
                <span className="ml-1.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {archivedCount}
                </span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {allTags.length > 0 && activeTab !== 'invited' && (
              <Select value={selectedTag} onValueChange={setSelectedTag}>
                <SelectTrigger className="h-9 w-full text-xs sm:w-40">
                  <SelectValue placeholder="Filter by tag" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All tags</SelectItem>
                  {allTags.map((tag) => (
                    <SelectItem key={tag} value={tag}>
                      {tag}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <div className="relative w-full lg:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder={
                  activeTab === 'invited'
                    ? 'Search pending invites...'
                    : 'Search name, phone, goal...'
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pl-8 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : activeTab === 'invited' ? (
          /* Invited (Pending Invites) Table */
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invited contact</TableHead>
                <TableHead>Invite link</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvites.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-sm text-muted-foreground">
                    No pending invites. Click &ldquo;Invite Client&rdquo; to generate a link.
                  </TableCell>
                </TableRow>
              ) : (
                filteredInvites.map((invite) => {
                  const inviteId = invite._id || invite.id || invite.token;
                  const inviteUrl =
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/invite/${invite.token}`
                      : `/invite/${invite.token}`;
                  const waHref = `https://wa.me/${(invite.phone || '').replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                    `Join my Upward coaching program here: ${inviteUrl}`
                  )}`;

                  return (
                    <TableRow key={inviteId}>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2 font-medium text-foreground">
                          <span>{invite.email || invite.phone || 'Open invite link'}</span>
                          {invite.email && (
                            <Badge variant="outline" className="gap-1 px-1.5 py-0 text-[10px] font-normal">
                              <Lock className="h-2.5 w-2.5" />
                              Email-locked
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {invite.email && invite.phone
                            ? `${invite.phone} · 7-day onboarding link`
                            : '7-day onboarding link'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="rounded-sm border bg-muted/60 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                          /invite/{invite.token.slice(0, 10)}...
                        </code>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-warning/30 bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning">
                          <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                          Invited
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                        {new Date(invite.expiresAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2.5 text-xs"
                            onClick={() => handleCopyInvite(invite)}
                            title="Copy invite link"
                          >
                            {copiedId === inviteId ? (
                              <Check className="h-3 w-3 text-success" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            Copy
                          </Button>
                          {invite.email && (
                            <Button asChild variant="outline" size="icon" className="h-7 w-7" title="Send via Email">
                              <a
                                href={`mailto:${encodeURIComponent(invite.email)}?subject=${encodeURIComponent(
                                  'Your Upward Coaching Invite'
                                )}&body=${encodeURIComponent(
                                  `Join my Upward coaching program here: ${inviteUrl}`
                                )}`}
                              >
                                <Mail className="h-3.5 w-3.5 text-primary" />
                              </a>
                            </Button>
                          )}
                          <Button asChild variant="outline" size="icon" className="h-7 w-7" title="Share on WhatsApp">
                            <a href={waHref} target="_blank" rel="noopener noreferrer">
                              <MessageCircle className="h-3.5 w-3.5 text-success" />
                            </a>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleRevokeInvite(invite)}
                            title="Cancel invite"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        ) : (
          /* Clients Table */
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Goal</TableHead>
                <TableHead>Diet pref</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead className="text-right">Weight</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                    No clients in this view.
                  </TableCell>
                </TableRow>
              ) : (
                filteredClients.map((client) => {
                  const clientId = client._id || client.id || '';
                  const name = client.userId?.name || 'Unnamed Client';
                  const phone = client.userId?.phone || client.userId?.email || '—';
                  const initials = name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  const tags = client.tags || [];

                  return (
                    <TableRow key={clientId}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarFallback className="bg-muted text-xs font-medium">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/clients/${clientId}`}
                                className="truncate font-medium text-foreground hover:text-primary hover:underline"
                              >
                                {name}
                              </Link>
                              {client.isManaged && (
                                <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-normal">
                                  Managed
                                </Badge>
                              )}
                            </div>
                            <div className="truncate text-xs tabular-nums text-muted-foreground">
                              {phone}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-sm text-foreground">
                        {client.goal || <span className="text-muted-foreground">Not set</span>}
                      </TableCell>
                      <TableCell className="text-xs capitalize text-muted-foreground">
                        {(client.foodPreference || '—').replace('_', ' ')}
                      </TableCell>
                      <TableCell>
                        {tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {tags.slice(0, 2).map((t) => (
                              <Badge key={t} variant="secondary" className="px-1.5 py-0 text-[10px] font-normal">
                                {t}
                              </Badge>
                            ))}
                            {tags.length > 2 && (
                              <span className="px-1 font-mono text-[10px] text-muted-foreground">
                                +{tags.length - 2}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-medium tabular-nums">
                        {client.currentWeightKg ? `${client.currentWeightKg} kg` : '—'}
                      </TableCell>
                      <TableCell>
                        {client.status === ClientStatus.PAUSED ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-warning/30 bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning">
                            <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                            Paused
                          </span>
                        ) : client.status === ClientStatus.ARCHIVED ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
                            Archived
                          </span>
                        ) : client.status === ClientStatus.NEEDS_ATTENTION ? (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
                            <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
                            Needs attention
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-success/30 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                            <span className="h-1.5 w-1.5 rounded-full bg-success" />
                            Active
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {client.status === ClientStatus.PAUSED ||
                          client.status === ClientStatus.ARCHIVED ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              title="Activate client"
                              onClick={() => handleStatusChange(clientId, ClientStatus.ACTIVE)}
                            >
                              <PlayCircle className="h-3.5 w-3.5 text-success" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              title="Pause client"
                              onClick={() => handleStatusChange(clientId, ClientStatus.PAUSED)}
                            >
                              <PauseCircle className="h-3.5 w-3.5 text-warning" />
                            </Button>
                          )}

                          {client.status !== ClientStatus.ARCHIVED && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              title="Archive client"
                              onClick={() => handleStatusChange(clientId, ClientStatus.ARCHIVED)}
                            >
                              <Archive className="h-3.5 w-3.5 text-muted-foreground" />
                            </Button>
                          )}

                          <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                            <Link href={`/clients/${clientId}`}>
                              Open
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      {confirmState && (
        <ConfirmDialog
          open={confirmState.open}
          onOpenChange={(open) => {
            if (!open) setConfirmState(null);
          }}
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          variant="destructive"
          loading={confirmLoading}
          onConfirm={async () => {
            setConfirmLoading(true);
            await confirmState.onConfirm();
            setConfirmLoading(false);
            setConfirmState(null);
          }}
        />
      )}
    </div>
  );
}
