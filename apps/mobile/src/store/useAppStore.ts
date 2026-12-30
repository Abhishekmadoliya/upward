import { create } from 'zustand';
import type { ClientProfile, User } from '@fitpro/shared-types';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  type: ToastType;
  text: string;
}

interface AppState {
  currentUser: User | null;
  healthProfile: ClientProfile | null;
  pendingInviteToken: string | null;
  unreadChatCount: number;
  expoPushToken: string | null;
  activePlanSource: 'trainer' | 'self';
  toast: ToastMessage | null;

  setCurrentUser: (user: User | null) => void;
  setHealthProfile: (profile: ClientProfile | null) => void;
  setPendingInviteToken: (token: string | null) => void;
  setUnreadChatCount: (count: number) => void;
  setExpoPushToken: (token: string | null) => void;
  setActivePlanSource: (source: 'trainer' | 'self') => void;
  showToast: (text: string, type?: ToastType) => void;
  clearToast: () => void;
  resetSession: () => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useAppStore = create<AppState>((set) => ({
  currentUser: null,
  healthProfile: null,
  pendingInviteToken: null,
  unreadChatCount: 0,
  expoPushToken: null,
  activePlanSource: 'trainer',
  toast: null,

  setCurrentUser: (currentUser) => set({ currentUser }),
  setHealthProfile: (healthProfile) => set({ healthProfile }),
  setPendingInviteToken: (pendingInviteToken) => set({ pendingInviteToken }),
  setUnreadChatCount: (unreadChatCount) => set({ unreadChatCount }),
  setExpoPushToken: (expoPushToken) => set({ expoPushToken }),
  setActivePlanSource: (activePlanSource) => set({ activePlanSource }),
  showToast: (text, type = 'success') => {
    if (toastTimer) clearTimeout(toastTimer);
    const id = Date.now();
    set({ toast: { id, type, text } });
    toastTimer = setTimeout(() => {
      set((state) => (state.toast?.id === id ? { toast: null } : state));
    }, 3200);
  },
  clearToast: () => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: null });
  },
  resetSession: () =>
    set({
      currentUser: null,
      healthProfile: null,
      unreadChatCount: 0,
      expoPushToken: null,
      activePlanSource: 'trainer',
    }),
}));
