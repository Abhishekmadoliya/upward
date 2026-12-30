import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Home, Dumbbell, Utensils, MessageSquare, TrendingUp } from 'lucide-react-native';
import { emeraldTheme, shadowFloat } from '../../theme/tokens';
import { useAppStore } from '../../store/useAppStore';

const TAB_META: Record<string, { label: string; Icon: React.ComponentType<any> }> = {
  index: { label: 'Today', Icon: Home },
  workout: { label: 'Workout', Icon: Dumbbell },
  diet: { label: 'Diet', Icon: Utensils },
  chat: { label: 'Chat', Icon: MessageSquare },
  progress: { label: 'Progress', Icon: TrendingUp },
};

interface TabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  emitter?: {
    emit: (event: any) => any;
  };
  navigateToTab?: (routeKey: string) => void;
  navigation?: {
    emit?: (event: any) => any;
    navigate?: (name: string) => void;
  };
}

/**
 * Floating white rounded-full pill dock matching ClientShell.tsx & the approved Nano Banana UI.
 * Compatible with Expo Router 58 (`emitter` + `navigateToTab`) and legacy React Navigation (`navigation`).
 */
export function FloatingClientTabBar({
  state,
  emitter,
  navigateToTab,
  navigation,
}: TabBarProps) {
  const insets = useSafeAreaInsets();
  const unreadChatCount = useAppStore((s) => s.unreadChatCount);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEv, () => setKeyboardOpen(true));
    const s2 = Keyboard.addListener(hideEv, () => setKeyboardOpen(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  const activeRouteName = state.routes[state.index]?.name;
  // Hide floating pill dock while typing inside Chat on mobile (WhatsApp-style reading room)
  if (keyboardOpen && activeRouteName === 'chat') {
    return null;
  }

  const bottomOffset = Math.max(insets.bottom, Platform.OS === 'android' ? 14 : 10);

  return (
    <View pointerEvents="box-none" style={[styles.outerWrap, { bottom: bottomOffset }]}>
      <View style={[styles.pillBar, shadowFloat as ViewStyle]}>
        {state.routes.map((route, index) => {
          const meta = TAB_META[route.name];
          if (!meta) return null;
          const isFocused = state.index === index;
          const { Icon, label } = meta;

          const onPress = () => {
            const eventEmitter = emitter || navigation;
            const event = eventEmitter?.emit
              ? eventEmitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                })
              : { defaultPrevented: false };

            if (!isFocused && !event?.defaultPrevented) {
              void Haptics.selectionAsync();
              if (navigateToTab) {
                navigateToTab(route.key);
              } else if (navigation?.navigate) {
                navigation.navigate(route.name);
              }
            }
          };

          const showBadge = route.name === 'chat' && unreadChatCount > 0;

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              activeOpacity={0.82}
              onPress={onPress}
              style={[styles.tabItem, isFocused && styles.tabItemActive]}
            >
              <View style={{ position: 'relative' }}>
                <Icon
                  size={18}
                  color={isFocused ? '#FFFFFF' : '#64748B'}
                  strokeWidth={isFocused ? 2.4 : 2}
                />
                {showBadge ? (
                  <View style={styles.badgeDot}>
                    <Text style={styles.badgeText}>
                      {unreadChatCount > 9 ? '9+' : unreadChatCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    alignItems: 'center',
  },
  pillBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.92)',
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 999,
  },
  tabItemActive: {
    backgroundColor: emeraldTheme.frame,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 1,
  },
  tabLabelActive: {
    color: '#FFFFFF',
  },
  badgeDot: {
    position: 'absolute',
    top: -5,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: emeraldTheme.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
