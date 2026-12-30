'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth, useClerk, useUser } from '@clerk/nextjs';
import { Activity, AlertTriangle, CheckCircle2, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useApiClient } from '@/hooks/useApiClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface InviteMetadata {
  token: string;
  name?: string;
  email?: string;
  goal?: string;
  expiresAt: string;
}

export default function InviteAcceptPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const api = useApiClient();
  const [inviteInfo, setInviteInfo] = useState<InviteMetadata | null>(null);
  const [inviteLoading, setInviteLoading] = useState(true);
  const [inviteInvalid, setInviteInvalid] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'accepted' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setInviteLoading(true);
    setInviteInvalid(false);
    api
      .getInviteByToken(params.token)
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) {
          setInviteInvalid(true);
        } else {
          setInviteInfo(res.data);
        }
      })
      .catch(() => {
        if (active) setInviteInvalid(true);
      })
      .finally(() => {
        if (active) setInviteLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, params.token]);

  const userEmails = (user?.emailAddresses || [])
    .map((e) => e.emailAddress?.trim().toLowerCase())
    .filter((e): e is string => Boolean(e));
  const requiredEmail = inviteInfo?.email?.trim().toLowerCase();
  const isEmailMismatch = Boolean(
    isSignedIn && requiredEmail && !userEmails.includes(requiredEmail)
  );
  const currentPrimaryEmail =
    user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress;

  const handleAccept = async () => {
    if (isEmailMismatch) {
      setStatus('error');
      setErrorMsg(
        `This invite is restricted to ${inviteInfo?.email}. Please sign in with that email address.`
      );
      return;
    }

    setStatus('loading');
    setErrorMsg(null);
    try {
      const json = await api.acceptInvite(params.token);
      if (!json.success) {
        throw new Error(json.message || 'Invalid or expired invite');
      }
      setStatus('accepted');
      setTimeout(() => router.replace('/client'), 1000);
    } catch (err: any) {
      setStatus('error');
      setErrorMsg(err.message || 'Could not accept invite');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Activity className="h-6 w-6" />
          </div>
          <Badge variant="secondary" className="mx-auto">
            Personal Coaching Invite
          </Badge>
          <CardTitle className="text-2xl">
            {inviteInfo?.name ? `Welcome, ${inviteInfo.name}` : "You're invited to Upward"}
          </CardTitle>
          <CardDescription>
            Accept this invite to link your account with your coach and access your daily workout and Indian meal plans.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {inviteLoading ? (
            <div className="py-4 text-center text-sm text-muted-foreground">
              Verifying invite link...
            </div>
          ) : inviteInvalid ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              This invite link is invalid, already used, or has expired. Ask your coach for a new invite.
            </div>
          ) : (
            <>
              {inviteInfo?.email && (
                <div className="flex items-start gap-2.5 rounded-md border border-primary/30 bg-primary/5 p-3 text-xs text-foreground">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="font-semibold">Email-locked invite</p>
                    <p className="text-muted-foreground">
                      Only <span className="font-medium text-foreground">{inviteInfo.email}</span> can register or accept this invite.
                    </p>
                  </div>
                </div>
              )}

              {status === 'accepted' && (
                <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 p-3 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Invite accepted! Redirecting to your Client Portal...</span>
                </div>
              )}

              {isEmailMismatch && (
                <div className="space-y-2.5 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs">
                  <div className="flex items-start gap-2 text-foreground">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                    <div>
                      <p className="font-semibold">Wrong account signed in</p>
                      <p className="text-muted-foreground">
                        You are signed in as <span className="font-medium text-foreground">{currentPrimaryEmail || 'another user'}</span>, but this invite belongs to{' '}
                        <span className="font-medium text-foreground">{inviteInfo?.email}</span>.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => signOut({ redirectUrl: `/invite/${params.token}` })}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out &amp; switch to {inviteInfo?.email}
                  </Button>
                </div>
              )}

              {status === 'error' && errorMsg && (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  {errorMsg}
                </div>
              )}

              {isSignedIn ? (
                <Button
                  onClick={handleAccept}
                  disabled={status === 'loading' || status === 'accepted' || isEmailMismatch}
                  className="w-full"
                  size="lg"
                >
                  {status === 'loading' ? 'Linking your account...' : 'Accept Invite & Continue'}
                </Button>
              ) : (
                <div className="space-y-2.5">
                  <Button asChild className="w-full" size="lg">
                    <Link href={`/sign-up?redirect_url=/invite/${params.token}`}>
                      {inviteInfo?.email
                        ? `Sign Up with ${inviteInfo.email}`
                        : 'Sign Up to Accept Invite'}
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/sign-in?redirect_url=/invite/${params.token}`}>
                      Already have an account? Sign In
                    </Link>
                  </Button>
                </div>
              )}
            </>
          )}

          <div className="flex items-center justify-center gap-1.5 pt-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            <span>Private health data protected under DPDP standards</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
