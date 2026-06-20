import { clearUserSession, isUserSessionExpired, showToast, useAppStore } from '@/store/app';
import { setCustomTabBarSelectedByPath } from '@/utils/tabBar';

export type AccessLevel = 'public' | 'logged_in' | 'verified';
export type NavigationMode = 'push' | 'replace' | 'relaunch' | 'tab';

type RouteDefinition = {
  access: AccessLevel;
};

type NavigationOptions = {
  mode?: NavigationMode;
};

const DEFAULT_ROUTE = '/pages/index/index';
const LOGIN_ROUTE = '/pages/auth/login';
const EMAIL_VERIFY_ROUTE = '/pages/auth/email-verify';

export const ROUTES = {
  home: DEFAULT_ROUTE,
  messages: '/pages/messages/index',
  itemDetail: '/pages/items/detail',
  login: LOGIN_ROUTE,
  emailVerify: EMAIL_VERIFY_ROUTE,
  appealCreate: '/pages/appeals/create',
  appealDetail: '/pages/appeals/detail',
  profile: '/pages/profile/index',
  sellerItems: '/pages/seller/items',
  sellerEdit: '/pages/seller/edit',
  sellerEditDetail: '/pages/seller/edit-detail',
  orderList: '/pages/orders/list',
  orderDetail: '/pages/orders/detail',
  chat: '/pages/messages/chat',
  notifications: '/pages/notifications/list',
  wallet: '/pages/wallet/index',
  favorites: '/pages/favorites/index',
  imageUploadTest: '/pages/dev/image-upload-test',
  altchaTest: '/pages/dev/altcha-test',
  altchaWebview: '/pages/dev/altcha-webview',
  altchaNativeSolve: '/pages/dev/altcha-native-solve',
  reportCenter: '/pages/reports/index',
  reportCreate: '/pages/reports/create',
  disputeCreate: '/pages/orders/dispute/create',
  reviewCreate: '/pages/reviews/create',
  sellerHome: '/pages/seller/home',
  aiChat: '/pages/ai/chat',
  aiHistory: '/pages/ai/history',
} as const;

const routeDefinitions: Record<string, RouteDefinition> = {
  [ROUTES.home]: { access: 'public' },
  [ROUTES.messages]: { access: 'logged_in' },
  [ROUTES.itemDetail]: { access: 'public' },
  [ROUTES.login]: { access: 'public' },
  [ROUTES.emailVerify]: { access: 'logged_in' },
  [ROUTES.appealCreate]: { access: 'logged_in' },
  [ROUTES.appealDetail]: { access: 'logged_in' },
  [ROUTES.profile]: { access: 'logged_in' },
  [ROUTES.sellerItems]: { access: 'verified' },
  [ROUTES.sellerEdit]: { access: 'verified' },
  [ROUTES.sellerEditDetail]: { access: 'verified' },
  [ROUTES.orderList]: { access: 'verified' },
  [ROUTES.orderDetail]: { access: 'verified' },
  [ROUTES.chat]: { access: 'logged_in' },
  [ROUTES.notifications]: { access: 'logged_in' },
  [ROUTES.wallet]: { access: 'verified' },
  [ROUTES.favorites]: { access: 'logged_in' },
  [ROUTES.imageUploadTest]: { access: 'verified' },
  [ROUTES.altchaTest]: { access: 'logged_in' },
  [ROUTES.altchaWebview]: { access: 'logged_in' },
  [ROUTES.altchaNativeSolve]: { access: 'logged_in' },
  [ROUTES.reportCenter]: { access: 'logged_in' },
  [ROUTES.reportCreate]: { access: 'logged_in' },
  [ROUTES.disputeCreate]: { access: 'logged_in' },
  [ROUTES.reviewCreate]: { access: 'verified' },
  [ROUTES.sellerHome]: { access: 'public' },
  [ROUTES.aiChat]: { access: 'logged_in' },
  [ROUTES.aiHistory]: { access: 'logged_in' },
};

const stripQuery = (url: string): string => url.split('?')[0] ?? url;

const tabRoutes = new Set<string>([
  ROUTES.home,
  ROUTES.messages,
  ROUTES.sellerEdit,
  ROUTES.orderList,
  ROUTES.profile,
]);

const encodeQueryValue = (value: string): string => encodeURIComponent(value);

const buildCurrentUrl = (): string => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    route?: string;
    options?: Record<string, string>;
  };
  const route = current.route ? `/${current.route}` : DEFAULT_ROUTE;
  const query = Object.entries(current.options ?? {})
    .map(([key, value]) => `${encodeQueryValue(key)}=${encodeQueryValue(value)}`)
    .join('&');
  return query ? `${route}?${query}` : route;
};

const buildAuthUrl = (path: string, redirectUrl: string): string =>
  `${path}?redirect=${encodeURIComponent(redirectUrl)}`;

const hasAccess = (access: AccessLevel): boolean => {
  const store = useAppStore();
  if (access === 'public') return true;
  if (!store.user || !store.token || isUserSessionExpired()) {
    console.warn('[auth] hasAccess: denied', {
      access,
      hasUser: !!store.user,
      hasToken: !!store.token,
      expired: isUserSessionExpired(),
      stack: new Error().stack?.split('\n').slice(2, 5).map(s => s.trim()),
    });
    return false;
  }
  if (access === 'logged_in') return true;
  return store.user.auth_role === 'user';
};

const resolveDeniedRoute = (access: AccessLevel, redirectUrl: string): string => {
  const store = useAppStore();
  if (!store.user || !store.token || isUserSessionExpired()) {
    const hadSession = Boolean(store.user || store.token);
    if (hadSession) {
      clearUserSession();
    }
    showToast(hadSession ? '登录已失效，请重新登录' : '请先登录', 'warning');
    return buildAuthUrl(LOGIN_ROUTE, redirectUrl);
  }
  showToast('请先完成邮箱认证', 'warning');
  return buildAuthUrl(EMAIL_VERIFY_ROUTE, redirectUrl);
};

const checkNavigation = (url: string): { allowed: boolean; redirect?: string } => {
  const path = stripQuery(url);
  const definition = routeDefinitions[path];
  if (!definition) {
    showToast('页面暂未实现', 'warning');
    return { allowed: false };
  }
  if (hasAccess(definition.access)) {
    return { allowed: true };
  }
  return {
    allowed: false,
    redirect: resolveDeniedRoute(definition.access, url),
  };
};

const invokeNavigation = (url: string, mode: NavigationMode): void => {
  const path = stripQuery(url);
  if (tabRoutes.has(path)) {
    void uni.switchTab({ url: path });
    return;
  }
  if (mode === 'replace') {
    void uni.redirectTo({ url });
    return;
  }
  if (mode === 'relaunch') {
    void uni.reLaunch({ url });
    return;
  }
  if (mode === 'tab') {
    void uni.switchTab({ url });
    return;
  }
  void uni.navigateTo({ url });
};

export const navigate = (url: string, options: NavigationOptions = {}): boolean => {
  const result = checkNavigation(url);
  if (result.allowed) {
    invokeNavigation(url, options.mode ?? 'push');
    return true;
  }
  if (result.redirect) {
    invokeNavigation(result.redirect, options.mode === 'relaunch' ? 'relaunch' : 'replace');
  }
  return false;
};

export const replace = (url: string): boolean => navigate(url, { mode: 'replace' });

export const relaunch = (url: string): boolean => navigate(url, { mode: 'relaunch' });

export const back = (delta = 1): void => {
  void uni.navigateBack({ delta });
};

export const getRedirectParam = (): string => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    options?: Record<string, string>;
  };
  const redirect = current.options?.redirect;
  return redirect ? decodeURIComponent(redirect) : DEFAULT_ROUTE;
};

export const goToRedirect = (): boolean => replace(getRedirectParam());

export const ensureLoggedIn = (
  redirectUrl = buildCurrentUrl(),
  options: { replace?: boolean } = {},
): boolean => {
  if (hasAccess('logged_in')) {
    return true;
  }
  console.warn('[auth] ensureLoggedIn: access denied, redirecting to login', {
    redirectUrl,
    stack: new Error().stack?.split('\n').slice(1, 4).map(s => s.trim()),
  });
  const target = resolveDeniedRoute('logged_in', redirectUrl);
  invokeNavigation(target, options.replace ? 'replace' : 'push');
  return false;
};

export const ensureVerifiedUser = (
  redirectUrl = buildCurrentUrl(),
  options: { replace?: boolean } = {},
): boolean => {
  if (hasAccess('verified')) {
    return true;
  }
  const target = resolveDeniedRoute('verified', redirectUrl);
  invokeNavigation(target, options.replace ? 'replace' : 'push');
  return false;
};

const navigationInterceptor = {
  invoke(args: { url?: string }) {
    if (!args.url) return true;
    const result = checkNavigation(args.url);
    if (result.allowed) return true;
    if (result.redirect) {
      invokeNavigation(result.redirect, 'replace');
    }
    return false;
  },
};

const switchTabInterceptor = {
  invoke(args: { url?: string }) {
    const allowed = navigationInterceptor.invoke(args);
    if (allowed && args.url) {
      setCustomTabBarSelectedByPath(args.url);
    }
    return allowed;
  },
};

export const installNavigationGuards = (): void => {
  uni.addInterceptor('navigateTo', navigationInterceptor);
  uni.addInterceptor('redirectTo', navigationInterceptor);
  uni.addInterceptor('reLaunch', navigationInterceptor);
  uni.addInterceptor('switchTab', switchTabInterceptor);
};
