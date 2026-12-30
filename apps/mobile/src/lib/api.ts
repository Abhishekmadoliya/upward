import { useMemo, useRef } from 'react';
import { useAuth } from '@clerk/clerk-expo';
import { FitProApiClient } from '@fitpro/api-client';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.4:4000/api/v1'
).replace(/\/$/, '');

export const WEB_BASE_URL = (
  process.env.EXPO_PUBLIC_WEB_URL || 'http://192.168.1.4:3000'
).replace(/\/$/, '');

export function useMobileApiClient(): FitProApiClient {
  const { getToken } = useAuth();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  return useMemo(
    () =>
      new FitProApiClient({
        baseUrl: API_BASE_URL,
        getToken: async () => {
          try {
            return await getTokenRef.current();
          } catch {
            return null;
          }
        },
      }),
    []
  );
}

export function extractErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (err instanceof Error && err.message) {
    if (err.message.toLowerCase().includes('network request failed')) {
      return `Cannot reach Upward API (${API_BASE_URL}). Check that your phone and PC share Wi-Fi and EXPO_PUBLIC_API_URL is set.`;
    }
    return err.message;
  }
  const anyErr = err as any;
  if (anyErr?.errors?.[0]?.longMessage) return anyErr.errors[0].longMessage;
  if (anyErr?.errors?.[0]?.message) return anyErr.errors[0].message;
  return fallback;
}
