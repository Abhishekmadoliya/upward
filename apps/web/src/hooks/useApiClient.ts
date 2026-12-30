'use client';

import { useMemo } from 'react';
import { useAuth } from '@clerk/nextjs';
import { createWebApiClient } from '@/lib/api';

export function useApiClient() {
  const { getToken } = useAuth();

  return useMemo(() => createWebApiClient(getToken), [getToken]);
}
