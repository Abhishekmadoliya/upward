import React, { useEffect, useState } from 'react';
import { SignIn, useAuth, useClerk } from '@clerk/clerk-react';
import { Shield, ShieldAlert, LogOut } from 'lucide-react';
import { UserRole } from '@fitpro/constants';
import { useAdminApi } from '@/hooks/useAdminApi';
import { Button, Card, CardContent } from '@/components/ui/primitives';

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const api = useAdminApi();
  const [role, setRole] = useState<string | null | undefined>(undefined);
  const [userEmail, setUserEmail] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    setRole(undefined);
    setError(null);
    api
      .getMe()
      .then((res) => {
        if (!active) return;
        setRole(res.data?.role ?? null);
        setUserEmail((res.data as any)?.email || (res.data as any)?.phone || '');
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || 'Could not reach API server');
        setRole(null);
      });
    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn, api]);

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1915] text-sm text-[#90A59E]">
        Initializing FitPro Admin OS...
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#0B1915] p-6">
        <div className="flex items-center gap-3 text-white">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D8075]">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-semibold leading-tight">FitPro Admin OS</div>
            <div className="text-xs text-[#7E968F]">Authorized administrators only</div>
          </div>
        </div>
        <SignIn />
      </div>
    );
  }

  if (role === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1915] text-sm text-[#90A59E]">
        Verifying administrator permissions...
      </div>
    );
  }

  if (role !== UserRole.ADMIN) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1915] p-6">
        <Card className="w-full max-w-md border-white/10">
          <CardContent className="space-y-4 p-6 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-warning/15 text-warning">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-semibold text-foreground">Admin access required</h1>
              <p className="text-xs text-muted-foreground">
                {error
                  ? error
                  : `Signed in as ${userEmail || 'your account'} with role "${role || 'unassigned'}". Only accounts with the "admin" role can open FitPro Admin OS.`}
              </p>
            </div>
            <div className="rounded-md border bg-muted/50 p-3 text-left font-mono text-[11px] text-muted-foreground">
              pnpm --filter @fitpro/api exec tsx src/scripts/make-admin.ts{' '}
              {userEmail || 'your-email@example.com'}
            </div>
            <div className="flex justify-center gap-2 pt-1">
              <Button variant="outline" onClick={() => window.location.reload()}>
                Retry
              </Button>
              <Button variant="destructive" onClick={() => signOut()}>
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
