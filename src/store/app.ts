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

const USER_SESSION_STORAGE_KEY = 'swe_user_session';
const ADMIN_SESSION_STORAGE_KEY = 'swe_admin_session';

export const useAppStore = (): AppState => appState;

export const setUserSession = (payload: { user: UserProfile; token: string }): void => {
  appState.user = payload.user;
  appState.token = payload.token;
  uni.setStorageSync(USER_SESSION_STORAGE_KEY, payload);
};

export const restoreUserSession = (): void => {
  const session = uni.getStorageSync(USER_SESSION_STORAGE_KEY) as
    | { user?: UserProfile; token?: string }
    | ''
    | null;
  if (
    session &&
    typeof session === 'object' &&
    session.user !== undefined &&
    typeof session.token === 'string'
  ) {
    appState.user = session.user;
    appState.token = session.token;
  }
};

export const clearUserSession = (): void => {
  appState.user = null;
  appState.token = '';
  uni.removeStorageSync(USER_SESSION_STORAGE_KEY);
};

export const setAdminSession = (payload: { admin: AdminProfile; token: string }): void => {
  appState.admin = payload.admin;
  appState.adminToken = payload.token;
  uni.setStorageSync(ADMIN_SESSION_STORAGE_KEY, payload);
};

export const restoreAdminSession = (): void => {
  const session = uni.getStorageSync(ADMIN_SESSION_STORAGE_KEY) as
    | { admin?: AdminProfile; token?: string }
    | ''
    | null;
  if (
    session &&
    typeof session === 'object' &&
    session.admin !== undefined &&
    typeof session.token === 'string'
  ) {
    appState.admin = session.admin;
    appState.adminToken = session.token;
  }
};

export const clearAdminSession = (): void => {
  appState.admin = null;
  appState.adminToken = '';
  uni.removeStorageSync(ADMIN_SESSION_STORAGE_KEY);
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
