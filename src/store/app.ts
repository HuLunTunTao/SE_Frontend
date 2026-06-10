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
  tokenExpiresAt: number | null;
  admin: AdminProfile | null;
  adminToken: string;
  adminTokenExpiresAt: number | null;
  itemFilter: ItemFilter;
  toast: ToastState | null;
  orderRoleIntent: 'buyer' | 'seller';
};

const appState = reactive<AppState>({
  user: null,
  token: '',
  tokenExpiresAt: null,
  admin: null,
  adminToken: '',
  adminTokenExpiresAt: null,
  itemFilter: { ...defaultItemFilter },
  toast: null,
  orderRoleIntent: 'buyer',
});

const USER_SESSION_STORAGE_KEY = 'swe_user_session';
const ADMIN_SESSION_STORAGE_KEY = 'swe_admin_session';

export const useAppStore = (): AppState => appState;

const TOKEN_EXPIRY_SKEW_MS = 5000;

const buildExpiresAt = (expiresIn?: number): number | null =>
  expiresIn === undefined ? null : Date.now() + expiresIn * 1000;

const isExpired = (expiresAt: number | null | undefined): boolean =>
  typeof expiresAt !== 'number' || expiresAt <= Date.now() + TOKEN_EXPIRY_SKEW_MS;

export const setUserSession = (payload: {
  user: UserProfile;
  token: string;
  expiresIn?: number;
  expiresAt?: number | null;
}): void => {
  const tokenExpiresAt =
    payload.expiresAt ?? buildExpiresAt(payload.expiresIn) ?? appState.tokenExpiresAt;
  appState.user = payload.user;
  appState.token = payload.token;
  appState.tokenExpiresAt = tokenExpiresAt;
  uni.setStorageSync(USER_SESSION_STORAGE_KEY, { ...payload, tokenExpiresAt });
};

export const restoreUserSession = (): void => {
  const session = uni.getStorageSync(USER_SESSION_STORAGE_KEY) as
    | { user?: UserProfile; token?: string; tokenExpiresAt?: number | null }
    | ''
    | null;
  if (
    session &&
    typeof session === 'object' &&
    session.user !== undefined &&
    typeof session.token === 'string' &&
    !isExpired(session.tokenExpiresAt)
  ) {
    appState.user = session.user;
    appState.token = session.token;
    appState.tokenExpiresAt = session.tokenExpiresAt ?? null;
    return;
  }
  clearUserSession();
};

export const isUserSessionExpired = (): boolean => {
  if (!appState.user || !appState.token) {
    return true;
  }
  return isExpired(appState.tokenExpiresAt);
};

export const clearUserSession = (): void => {
  appState.user = null;
  appState.token = '';
  appState.tokenExpiresAt = null;
  uni.removeStorageSync(USER_SESSION_STORAGE_KEY);
};

export const setAdminSession = (payload: {
  admin: AdminProfile;
  token: string;
  expiresIn?: number;
  expiresAt?: number | null;
}): void => {
  const adminTokenExpiresAt =
    payload.expiresAt ?? buildExpiresAt(payload.expiresIn) ?? appState.adminTokenExpiresAt;
  appState.admin = payload.admin;
  appState.adminToken = payload.token;
  appState.adminTokenExpiresAt = adminTokenExpiresAt;
  uni.setStorageSync(ADMIN_SESSION_STORAGE_KEY, { ...payload, adminTokenExpiresAt });
};

export const restoreAdminSession = (): void => {
  const session = uni.getStorageSync(ADMIN_SESSION_STORAGE_KEY) as
    | { admin?: AdminProfile; token?: string; adminTokenExpiresAt?: number | null }
    | ''
    | null;
  if (
    session &&
    typeof session === 'object' &&
    session.admin !== undefined &&
    typeof session.token === 'string' &&
    !isExpired(session.adminTokenExpiresAt)
  ) {
    appState.admin = session.admin;
    appState.adminToken = session.token;
    appState.adminTokenExpiresAt = session.adminTokenExpiresAt ?? null;
    return;
  }
  clearAdminSession();
};

export const isAdminSessionExpired = (): boolean => {
  if (!appState.admin || !appState.adminToken) {
    return true;
  }
  return isExpired(appState.adminTokenExpiresAt);
};

export const clearAdminSession = (): void => {
  appState.admin = null;
  appState.adminToken = '';
  appState.adminTokenExpiresAt = null;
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
