import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatThreadView } from '../../src/components/chat/ChatThreadView';
import { forestTheme } from '../../src/theme/tokens';
import { useMobileApiClient } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';

export default function TrainerChatThreadScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ conversationId?: string; name?: string }>();
  const api = useMobileApiClient();
  const currentUser = useAppStore((s) => s.currentUser);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);

  const [userId, setUserId] = useState<string>(
    currentUser ? String((currentUser as any)._id || currentUser.id || '') : ''
  );

  useEffect(() => {
    if (userId) return;
    api
      .getMe()
      .then((res) => {
        setCurrentUser(res.data);
        setUserId(String((res.data as any)._id || res.data.id || ''));
      })
      .catch(() => {});
  }, [api, userId, setCurrentUser]);

  if (!userId || !params.conversationId) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: forestTheme.bg }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={forestTheme.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: forestTheme.bg }}>
      <ChatThreadView
        variant="trainer"
        currentUserId={userId}
        conversationId={params.conversationId}
        participantName={params.name || 'Client'}
        onBack={() => router.back()}
      />
    </SafeAreaView>
  );
}
