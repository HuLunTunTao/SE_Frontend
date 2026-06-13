import { reactive } from 'vue';
import { defaultItemFilter } from '@/constants/options';
import type { ItemFilter, UserProfile } from '@/types/models';

type ToastState = {
  text: string;
  type: 'success' | 'warning';
};

type AppState = {
  user: UserProfile | null;
  token: string;
  tokenExpiresAt: number | null;
  itemFilter: ItemFilter;
  toast: ToastState | null;
  orderRoleIntent: 'buyer' | 'seller';
};

const appState = reactive<AppState>({
  user: null,
  token: '',
  tokenExpiresAt: null,
  itemFilter: { ...defaultItemFilter },
  toast: null,
  orderRoleIntent: 'buyer',
});

const USER_SESSION_STORAGE_KEY = 'swe_user_session';

export const useAppStore = (): AppState => appState;

const TOKEN_EXPIRY_SKEW_MS = 5000;

const buildExpiresAt = (expiresIn?: number): number | null =>
  expiresIn === undefined ? null : Date.now() + expiresIn * 1000;

const isExpired = (expiresAt: number | null | undefined): boolean =>
  typeof expiresAt !== 'number' || expiresAt <= Date.now() + TOKEN_EXPIRY_SKEW_MS;

const syncGlobalAuthState = (loggedIn: boolean): void => {
  const app = getApp();
  if (app) {
    app.globalData = app.globalData ?? {};
    app.globalData.isLoggedIn = loggedIn;
  }
};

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
  syncGlobalAuthState(true);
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
    syncGlobalAuthState(true);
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
  syncGlobalAuthState(false);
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
