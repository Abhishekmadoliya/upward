import React from 'react';
import { redirect } from 'next/navigation';
import { UserRole } from '@fitpro/constants';
import { DashboardShell } from '@/components/DashboardShell';
import { requireUserRole } from '@/lib/auth-routing';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const role = await requireUserRole();

  if (!role) {
    redirect('/onboarding');
  }

  if (role === UserRole.ADMIN) {
    redirect(process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:5173');
  }

  if (role === UserRole.CLIENT) {
    redirect('/client');
  }

  return <DashboardShell mode="trainer">{children}</DashboardShell>;
}
