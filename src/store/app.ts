import { reactive } from 'vue';
import { defaultItemFilter } from '@/constants/options';
import type { AdminProfile, ItemFilter, UserProfile } from '@/types/models';

type ToastState = {
  text: string;
  type: 'success' | 'warning';
};

type AppState = {
  user: UserProfile | null;
  token: string;
  admin: AdminProfile | null;
  adminToken: string;
  itemFilter: ItemFilter;
  toast: ToastState | null;
};

const appState = reactive<AppState>({
  user: null,
  token: '',
  admin: null,
  adminToken: '',
  itemFilter: { ...defaultItemFilter },
  toast: null,
});

export const useAppStore = (): AppState => appState;

export const setUserSession = (payload: { user: UserProfile; token: string }): void => {
  appState.user = payload.user;
  appState.token = payload.token;
};

export const clearUserSession = (): void => {
  appState.user = null;
  appState.token = '';
};

export const setAdminSession = (payload: { admin: AdminProfile; token: string }): void => {
  appState.admin = payload.admin;
  appState.adminToken = payload.token;
};

export const clearAdminSession = (): void => {
  appState.admin = null;
  appState.adminToken = '';
};

export const showToast = (text: string, type: 'success' | 'warning' = 'success'): void => {
  appState.toast = { text, type };
  uni.showToast({
    title: text,
    icon: type === 'success' ? 'success' : 'none',
    duration: 1800,
  });
  setTimeout(() => {
    if (appState.toast?.text === text) {
      appState.toast = null;
    }
  }, 1800);
};
