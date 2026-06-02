import { reactive } from 'vue';
import { defaultItemFilter } from '@/constants/options';
import type { AdminProfile, AuthRole, ItemFilter, UserId, UserProfile } from '@/types/models';

type ToastState = {
  text: string;
  type: 'success' | 'warning';
};

type UserSessionPayload = {
  token: string;
  user?: UserProfile;
  user_id?: number;
  role?: AuthRole;
};

type AppState = {
  user: UserProfile | null;
  token: string;
  userId: UserId | null;
  role: AuthRole | null;
  admin: AdminProfile | null;
  adminToken: string;
  itemFilter: ItemFilter;
  toast: ToastState | null;
};

const appState = reactive<AppState>({
  user: null,
  token: '',
  userId: null,
  role: null,
  admin: null,
  adminToken: '',
  itemFilter: { ...defaultItemFilter },
  toast: null,
});

export const useAppStore = (): AppState => appState;

export const setUserSession = (payload: UserSessionPayload): void => {
  appState.token = payload.token;
  if (payload.user) {
    appState.user = payload.user;
    appState.userId = payload.user.user_id;
    appState.role = payload.user.role ?? null;
  }
  if (payload.user_id !== undefined) {
    appState.userId = String(payload.user_id) as UserId;
  }
  if (payload.role !== undefined) {
    appState.role = payload.role;
  }
};

export const clearUserSession = (): void => {
  appState.user = null;
  appState.token = '';
  appState.userId = null;
  appState.role = null;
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
