import { APP_CONFIG } from '@/config/app';
import { showToast, useAppStore } from '@/store/app';

type AuthRedirectOptions = {
  replace?: boolean;
};

const isVerifiedUserPath = (url: string): boolean => {
  const path = url.split('?')[0] ?? url;
  return (
    path.startsWith('/pages/seller/') ||
    path.startsWith('/pages/orders/') ||
    path.startsWith('/pages/wallet/')
  );
};

const isLoggedInPath = (url: string): boolean => {
  const path = url.split('?')[0] ?? url;
  return path.startsWith('/pages/profile/');
};

const encodeQueryValue = (value: string): string => encodeURIComponent(value);

const buildCurrentUrl = (): string => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    route?: string;
    options?: Record<string, string>;
  };
  const route = current.route ? `/${current.route}` : '/pages/index/index';
  const query = Object.entries(current.options ?? {})
    .map(([key, value]) => `${encodeQueryValue(key)}=${encodeQueryValue(value)}`)
    .join('&');
  return query ? `${route}?${query}` : route;
};

const navigateToAuthPage = (
  path: string,
  redirectUrl = buildCurrentUrl(),
  options: AuthRedirectOptions = {},
): void => {
  const redirect = encodeURIComponent(redirectUrl);
  const url = `${path}?redirect=${redirect}`;
  if (options.replace) {
    void uni.redirectTo({ url });
    return;
  }
  void uni.navigateTo({ url });
};

export const getRedirectParam = (): string => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    options?: Record<string, string>;
  };
  const redirect = current.options?.redirect;
  return redirect ? decodeURIComponent(redirect) : '/pages/index/index';
};

export const goToRedirect = (): void => {
  const redirect = getRedirectParam();
  void uni.redirectTo({ url: redirect });
};

export const ensureLoggedIn = (
  redirectUrl?: string,
  options: AuthRedirectOptions = {},
): boolean => {
  const store = useAppStore();
  if (store.user && store.token) {
    return true;
  }
  showToast('请先登录', 'warning');
  navigateToAuthPage('/pages/auth/login', redirectUrl, options);
  return false;
};

export const ensureVerifiedUser = (
  redirectUrl?: string,
  options: AuthRedirectOptions = {},
): boolean => {
  const store = useAppStore();
  if (!ensureLoggedIn(redirectUrl, options)) {
    return false;
  }
  if (
    store.user?.auth_role === 'user' ||
    (APP_CONFIG.useMockApi && store.user?.auth_role === undefined)
  ) {
    return true;
  }
  showToast('请先完成邮箱认证', 'warning');
  navigateToAuthPage('/pages/auth/email-verify', redirectUrl, options);
  return false;
};

const interceptProtectedNavigation = (url?: string): boolean => {
  if (!url) {
    return true;
  }
  if (isVerifiedUserPath(url)) {
    return ensureVerifiedUser(url);
  }
  if (isLoggedInPath(url)) {
    return ensureLoggedIn(url);
  }
  return true;
};

export const installAuthNavigationGuard = (): void => {
  const interceptor = {
    invoke(args: { url?: string }) {
      return interceptProtectedNavigation(args.url);
    },
  };
  uni.addInterceptor('navigateTo', interceptor);
};
