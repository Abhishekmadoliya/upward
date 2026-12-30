import { useMemo } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { FitProApiClient } from '@fitpro/api-client';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export function useAdminApi() {
  const { getToken } = useAuth();
  return useMemo(
    () =>
      new FitProApiClient({
        baseUrl: API_BASE_URL,
        getToken,
      }),
    [getToken]
  );
}
