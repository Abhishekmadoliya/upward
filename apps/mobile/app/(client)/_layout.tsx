import React from 'react';
import { Tabs } from 'expo-router';
import { FloatingClientTabBar } from '../../src/components/ui/FloatingClientTabBar';
import { useUnreadInboxSync } from '../../src/hooks/useUnreadInboxSync';

export default function ClientTabsLayout() {
  useUnreadInboxSync();

  return (
    <Tabs
      tabBar={(props) => <FloatingClientTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="workout" options={{ title: 'Workout' }} />
      <Tabs.Screen name="diet" options={{ title: 'Diet' }} />
      <Tabs.Screen name="chat" options={{ title: 'Chat' }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress' }} />
    </Tabs>
  );
}
