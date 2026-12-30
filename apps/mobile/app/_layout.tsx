import React, { useCallback, useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { ClerkProvider, ClerkLoaded } from '@clerk/clerk-expo';
import * as SecureStore from 'expo-secure-store';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastBanner } from '../src/components/ui';
import { AnimatedLogoIntro } from '../src/components/brand/AnimatedLogoIntro';
import { useAppStore } from '../src/store/useAppStore';

export const INVITE_TOKEN_STORAGE_KEY = 'fitpro_pending_invite_token';

const tokenCache = {
  async getToken(key: string) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      return;
    }
  },
};

function extractInviteToken(url: string | null): string | null {
  if (!url) return null;
  try {
    // Matches fitpro://invite/<token> and https://.../invite/<token>
    const match = url.match(/(?:fitpro:\/\/|\/)invite\/([a-zA-Z0-9_-]+)/i);
    if (match?.[1]) return match[1];
    const parsed = Linking.parse(url);
    if (parsed.path && parsed.path.startsWith('invite/')) {
      const seg = parsed.path.split('/')[1];
      if (seg) return seg;
    }
    if (typeof parsed.queryParams?.invite === 'string') {
      return parsed.queryParams.invite;
    }
    return null;
  } catch {
    return null;
  }
}

function DeepLinkListener() {
  const setPendingInviteToken = useAppStore((s) => s.setPendingInviteToken);

  useEffect(() => {
    let active = true;

    const handleUrl = async (url: string | null) => {
      const token = extractInviteToken(url);
      if (token && active) {
        setPendingInviteToken(token);
        await SecureStore.setItemAsync(INVITE_TOKEN_STORAGE_KEY, token).catch(() => {});
      }
    };

    (async () => {
      const stored = await SecureStore.getItemAsync(INVITE_TOKEN_STORAGE_KEY).catch(() => null);
      if (stored && active) {
        setPendingInviteToken(stored);
      }
      const initialUrl = await Linking.getInitialURL().catch(() => null);
      await handleUrl(initialUrl);
    })();

    const sub = Linking.addEventListener('url', (event) => {
      void handleUrl(event.url);
    });

    return () => {
      active = false;
      sub.remove();
    };
  }, [setPendingInviteToken]);

  return null;
}

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || '';

export default function RootLayout() {
  const [introDone, setIntroDone] = useState(false);
  const handleIntroFinish = useCallback(() => setIntroDone(true), []);

  return (
    <SafeAreaProvider>
      <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
        <ClerkLoaded>
          <StatusBar style="dark" />
          <DeepLinkListener />
          <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="oauth-native-callback" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(client)" />
            <Stack.Screen name="(client-stack)" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="(trainer)" />
            <Stack.Screen name="(trainer-stack)" options={{ animation: 'slide_from_right' }} />
          </Stack>
          <ToastBanner />
          {!introDone ? <AnimatedLogoIntro onFinish={handleIntroFinish} /> : null}
        </ClerkLoaded>
      </ClerkProvider>
    </SafeAreaProvider>
  );
}
