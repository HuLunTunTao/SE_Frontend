import { reactive } from 'vue';
import { defaultItemFilter } from '@/constants/options';
import type { ItemFilter, UserProfile } from '@/types/models';
import { ensureWsConnected, closeWs } from '@/services/socket';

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

// ─── 过期判定 ──────────────────────────────────────────────────────────

const buildExpiresAt = (expiresIn?: number): number | null =>
  expiresIn === undefined || expiresIn <= 0 ? null : Date.now() + expiresIn * 1000;

const isExpired = (expiresAt: number | null | undefined): boolean =>
  typeof expiresAt !== 'number' || expiresAt <= Date.now();

// ─── 全局鉴权状态同步（供 tab bar 等原生组件实时读取） ──────────────────

/**
 * 向 app.globalData 暴露一个实时函数，tab bar 直接调用以获取最新鉴权状态，
 * 避免缓存的布尔值与 Vue store 不一致。
 */
let syncRetries = 0;
const MAX_SYNC_RETRIES = 20;

const syncGlobalAuthState = (): void => {
  const app = getApp();
  if (!app) {
    if (syncRetries < MAX_SYNC_RETRIES) {
      syncRetries++;
      setTimeout(() => syncGlobalAuthState(), 50);
    } else {
      console.warn('[auth] getApp() still unavailable after max retries, giving up');
      syncRetries = 0;
    }
    return;
  }
  syncRetries = 0;
  app.globalData = app.globalData ?? {};
  // 暴露实时函数而非静态布尔值——tab bar 每次鉴权都会重新执行
  app.globalData.checkIsLoggedIn = () => !isUserSessionExpired();
};

// ─── session 持久化 ────────────────────────────────────────────────────

export const setUserSession = (payload: {
  user: UserProfile;
  token: string;
  expiresIn?: number;
  expiresAt?: number | null;
}): void => {
  const tokenExpiresAt =
    payload.expiresAt ?? buildExpiresAt(payload.expiresIn) ?? appState.tokenExpiresAt;
  if (payload.expiresAt === undefined && payload.expiresIn === undefined) {
    console.warn('[auth] setUserSession called without expiresAt or expiresIn — preserving existing session expiry');
  }
  appState.user = payload.user;
  appState.token = payload.token;
  appState.tokenExpiresAt = tokenExpiresAt;
  uni.setStorageSync(USER_SESSION_STORAGE_KEY, { ...payload, tokenExpiresAt });
  syncGlobalAuthState();
  // 登录/会话建立后,确保消息实时连接在线(幂等)。
  ensureWsConnected();
};

export const restoreUserSession = (): void => {
  const startTime = Date.now();
  const raw = uni.getStorageSync(USER_SESSION_STORAGE_KEY);
  if (!raw || typeof raw !== 'object') {
    console.warn('[auth] restoreUserSession: no valid stored session', { rawType: typeof raw, elapsed: Date.now() - startTime });
    clearUserSession();
    return;
  }

  const session = raw as {
    user?: UserProfile | null;
    token?: string;
    tokenExpiresAt?: number | null;
  };

  // 所有字段必须有效，拒绝空 token、过期 token、缺失 user
  if (
    session.user &&
    typeof session.token === 'string' &&
    session.token.length > 0 &&
    !isExpired(session.tokenExpiresAt)
  ) {
    appState.user = session.user;
    appState.token = session.token;
    appState.tokenExpiresAt = session.tokenExpiresAt ?? null;
    syncGlobalAuthState();
    console.info('[auth] restoreUserSession: restored', { userId: session.user.user_id, elapsed: Date.now() - startTime });
    return;
  }

  console.warn('[auth] restoreUserSession: validation failed', {
    hasUser: !!session.user,
    tokenType: typeof session.token,
    tokenLen: typeof session.token === 'string' ? session.token.length : -1,
    expiresAt: session.tokenExpiresAt,
    isExpired: isExpired(session.tokenExpiresAt),
    elapsed: Date.now() - startTime,
  });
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
  syncGlobalAuthState();
  // 登出/会话失效:断开实时连接并停止重连。
  closeWs();
};

// ─── toast ──────────────────────────────────────────────────────────────

export const showToast = (text: string, type: 'success' | 'warning' = 'success'): void => {
  // 空文案视为"不提示"(如 401 已由 request.ts 统一处理),避免弹出空 toast
  if (!text) return;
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
