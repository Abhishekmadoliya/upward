'use client';

import React, { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { Activity, Dumbbell, Users } from 'lucide-react';
import { UserRole } from '@fitpro/constants';
import { useApiClient } from '@/hooks/useApiClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { BrandLogoMark } from '@/components/BrandLogo';

export default function OnboardingPage() {
  const api = useApiClient();
  const { user, isLoaded } = useUser();
  const router = useRouter();

  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.TRAINER);
  const [slug, setSlug] = useState('');
  const [specialization, setSpecialization] = useState('Fat Loss, Strength Training');
  const [experienceYears, setExperienceYears] = useState('2');
  const [loading, setLoading] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;

    const metaRole = user?.publicMetadata?.role as UserRole | undefined;
    if (metaRole === UserRole.ADMIN) {
      window.location.href = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:5173';
      return;
    }
    if (metaRole === UserRole.CLIENT) {
      router.replace('/client');
      return;
    }
    if (metaRole === UserRole.TRAINER) {
      router.replace('/');
      return;
    }

    let cancelled = false;
    api
      .getMe()
      .then((res) => {
        if (cancelled) return;
        const dbRole = res.data?.role;
        if (dbRole === UserRole.ADMIN) {
          window.location.href = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:5173';
        } else if (dbRole === UserRole.CLIENT) {
          router.replace('/client');
        } else if (dbRole === UserRole.TRAINER) {
          router.replace('/');
        } else {
          setCheckingRole(false);
        }
      })
      .catch(() => {
        if (!cancelled) setCheckingRole(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isLoaded, user, api, router]);

  if (!isLoaded || checkingRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-sm text-muted-foreground">Loading your account...</div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await api.setRole(selectedRole);

      if (selectedRole === UserRole.TRAINER && slug.trim()) {
        await api.updateTrainerProfile({
          name: user?.fullName || user?.firstName || 'Coach',
          slug: slug.trim().toLowerCase(),
          specialization: specialization
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          experienceYears: Number(experienceYears) || 0,
        });
      }

      await user?.reload();
      router.replace(selectedRole === UserRole.CLIENT ? '/client' : '/');
    } catch (err: any) {
      setError(err.message || 'Could not complete onboarding. Ensure the API server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-lg">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2.5">
            <BrandLogoMark size={34} />
            <span className="text-xl font-extrabold tracking-tight">Upward</span>
          </div>
          <CardTitle className="text-2xl">Complete your setup</CardTitle>
          <CardDescription>
            Choose your account role to personalize your Upward workspace.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {error && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedRole(UserRole.TRAINER)}
                className={cn(
                  'rounded-lg border p-4 text-left transition-all',
                  selectedRole === UserRole.TRAINER
                    ? 'border-primary bg-accent ring-1 ring-primary'
                    : 'border-border hover:bg-muted/60'
                )}
              >
                <Users className="h-5 w-5 text-primary" />
                <div className="mt-2 font-semibold text-foreground">I&apos;m a Trainer</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Manage clients, plans &amp; leads
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedRole(UserRole.CLIENT)}
                className={cn(
                  'rounded-lg border p-4 text-left transition-all',
                  selectedRole === UserRole.CLIENT
                    ? 'border-primary bg-accent ring-1 ring-primary'
                    : 'border-border hover:bg-muted/60'
                )}
              >
                <Dumbbell className="h-5 w-5 text-primary" />
                <div className="mt-2 font-semibold text-foreground">I&apos;m a Client</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Follow workouts &amp; diet plans
                </div>
              </button>
            </div>

            {selectedRole === UserRole.TRAINER && (
              <div className="space-y-4 border-t pt-4">
                <div className="space-y-1.5">
                  <Label htmlFor="slug">Your Website Handle (brand.fitpro.com)</Label>
                  <div className="flex items-center overflow-hidden rounded-md border border-input focus-within:ring-2 focus-within:ring-ring">
                    <input
                      id="slug"
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                      placeholder="coach-rahul"
                      className="flex-1 bg-background px-3 py-2 font-mono text-sm focus:outline-none"
                      required
                    />
                    <span className="border-l bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
                      .fitpro.com
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="specialization">Specializations</Label>
                    <Input
                      id="specialization"
                      type="text"
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="experience">Experience (Years)</Label>
                    <Input
                      id="experience"
                      type="number"
                      min="0"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading
                ? 'Saving...'
                : selectedRole === UserRole.CLIENT
                ? 'Continue to Client Portal'
                : 'Continue to Coach Dashboard'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
