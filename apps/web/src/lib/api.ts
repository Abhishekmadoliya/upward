import { FitProApiClient } from '@fitpro/api-client';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export function createWebApiClient(getToken: () => Promise<string | null>) {
  return new FitProApiClient({
    baseUrl: API_BASE_URL,
    getToken,
  });
}
