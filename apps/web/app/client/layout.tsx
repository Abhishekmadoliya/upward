import React from 'react';
import { redirect } from 'next/navigation';
import { UserRole } from '@fitpro/constants';
import { ClientShell } from '@/components/ClientShell';
import { requireUserRole } from '@/lib/auth-routing';

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const role = await requireUserRole();

  if (!role) {
    redirect('/onboarding');
  }

  if (role === UserRole.ADMIN) {
    redirect(process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:5173');
  }

  if (role === UserRole.TRAINER) {
    redirect('/');
  }

  return <ClientShell>{children}</ClientShell>;
}
