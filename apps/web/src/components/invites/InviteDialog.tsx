'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, Mail, MessageCircle, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface CreatedInviteResult {
  token: string;
  inviteUrl: string;
  phone?: string;
  email?: string;
}

export interface ClientInviteDialogProps {
  trigger?: React.ReactNode;
  defaultPhone?: string;
  defaultEmail?: string;
  clientName?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onInviteCreated?: (invite: CreatedInviteResult) => void;
}

export function ClientInviteDialog({
  trigger,
  defaultPhone = '',
  defaultEmail = '',
  clientName,
  open,
  onOpenChange,
  onInviteCreated,
}: ClientInviteDialogProps) {
  const api = useApiClient();
  const [internalOpen, setInternalOpen] = useState(false);
  const [invitePhone, setInvitePhone] = useState(defaultPhone);
  const [inviteEmail, setInviteEmail] = useState(defaultEmail);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const isControlled = open !== undefined;
  const dialogOpen = isControlled ? open : internalOpen;

  const setDialogOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    setInvitePhone(defaultPhone);
  }, [defaultPhone]);

  useEffect(() => {
    setInviteEmail(defaultEmail);
  }, [defaultEmail]);

  const handleGenerateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const cleanPhone = invitePhone.trim() || undefined;
      const cleanEmail = inviteEmail.trim().toLowerCase() || undefined;
      const json = await api.createInvite({
        ...(cleanPhone ? { phone: cleanPhone } : {}),
        ...(cleanEmail ? { email: cleanEmail } : {}),
      });
      if (!json.success || !json.data?.token) {
        throw new Error(json.message || 'Could not generate invite link');
      }

      const inviteToken = json.data.token;
      const inviteUrl = `${window.location.origin}/invite/${inviteToken}`;
      setGeneratedLink(inviteUrl);
      toast.success(
        cleanEmail
          ? `Email-locked invite generated for ${cleanEmail}`
          : 'Invite link generated'
      );
      onInviteCreated?.({
        token: inviteToken,
        inviteUrl,
        phone: cleanPhone,
        email: cleanEmail,
      });
    } catch (err: any) {
      toast.error(err.message || 'Failed to create invite');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!generatedLink) return;
    await navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    toast.success('Invite link copied');
    setTimeout(() => setCopied(false), 1500);
  };

  const whatsappHref = generatedLink
    ? `https://wa.me/${invitePhone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
        `Hi${clientName ? ` ${clientName}` : ''}! Join my Upward coaching program here: ${generatedLink}`
      )}`
    : '#';

  const mailtoHref =
    generatedLink && inviteEmail.trim()
      ? `mailto:${encodeURIComponent(inviteEmail.trim())}?subject=${encodeURIComponent(
          'Your Upward Coaching Invite'
        )}&body=${encodeURIComponent(
          `Hi${clientName ? ` ${clientName}` : ''},\n\nJoin my Upward coaching program using this link (register with ${inviteEmail.trim()}):\n${generatedLink}\n`
        )}`
      : '#';

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      {trigger !== undefined ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button>
            <Plus className="h-4 w-4" />
            Invite Client
          </Button>
        </DialogTrigger>
      )}

      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {clientName ? `Invite ${clientName}` : 'Invite a New Client'}
          </DialogTitle>
          <DialogDescription>
            Generate a 7-day onboarding link to send via Email or WhatsApp. Adding an email locks registration to that exact email address.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleGenerateInvite} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="invite-email">Client Email (optional, locks link to this email)</Label>
            <Input
              id="invite-email"
              type="email"
              placeholder="client@example.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="invite-phone">Client WhatsApp Number (optional)</Label>
            <Input
              id="invite-phone"
              placeholder="+91 98765 43210"
              value={invitePhone}
              onChange={(e) => setInvitePhone(e.target.value)}
            />
          </div>

          {generatedLink && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 rounded-md border bg-muted p-2.5">
                <code className="flex-1 truncate font-mono text-xs">{generatedLink}</code>
                <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>

              <div className="flex gap-2">
                {inviteEmail.trim() && (
                  <Button asChild type="button" variant="outline" size="sm" className="flex-1">
                    <a href={mailtoHref}>
                      <Mail className="h-4 w-4 text-primary" />
                      Send via Email
                    </a>
                  </Button>
                )}
                <Button asChild type="button" variant="outline" size="sm" className="flex-1">
                  <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4 text-success" />
                    Send via WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading ? 'Generating...' : generatedLink ? 'Generate New Link' : 'Generate Invite Link'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default ClientInviteDialog;
