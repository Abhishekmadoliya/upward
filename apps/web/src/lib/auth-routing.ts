import { auth, clerkClient } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { UserRole } from '@fitpro/constants';
import { createServerApiClient } from '@/lib/api.server';

export async function requireUserRole(): Promise<UserRole | null> {
  const { userId, sessionClaims } = await auth();
  if (!userId) {
    redirect('/sign-in');
  }

  const claimRole =
    ((sessionClaims?.metadata as Record<string, unknown> | undefined)?.role as UserRole | undefined) ??
    ((sessionClaims?.publicMetadata as Record<string, unknown> | undefined)?.role as
      | UserRole
      | undefined);

  if (claimRole && Object.values(UserRole).includes(claimRole)) {
    return claimRole;
  }

  // Fallback to API (/me) so MongoDB is always authoritative
  try {
    const api = await createServerApiClient();
    const res = await api.getMe();
    const apiRole = res.data?.role;
    if (apiRole && Object.values(UserRole).includes(apiRole)) {
      return apiRole;
    }
  } catch {
    // If API is temporarily unavailable, check Clerk Backend directly
    try {
      const client = await clerkClient();
      const clerkUser = await client.users.getUser(userId);
      const metaRole = clerkUser.publicMetadata?.role as UserRole | undefined;
      if (metaRole && Object.values(UserRole).includes(metaRole)) {
        return metaRole;
      }
    } catch {
      // Fall through to null (triggers /onboarding)
    }
  }

  return null;
}
