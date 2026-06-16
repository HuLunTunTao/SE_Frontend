import { APP_CONFIG } from '@/config/app';
import { clearUserSession, showToast, useAppStore } from '@/store/app';
import type { ApiResponse } from '@/types/api';

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';
type RequestData = string | Record<string, unknown> | ArrayBuffer;
type AuthScope = 'user' | 'none' | 'optional';

const USER_LOGIN_ROUTE = '/pages/auth/login';

let isHandlingUserUnauthorized = false;

export class ApiRequestError extends Error {
  readonly statusCode?: number;
  readonly apiCode?: number;
  readonly requestId?: string;

  constructor(message: string, statusCode?: number, apiCode?: number, requestId?: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.statusCode = statusCode;
    this.apiCode = apiCode;
    this.requestId = requestId;
  }
}

export function request<T>(options: {
  url: string;
  method?: RequestMethod;
  data?: RequestData;
  token?: string | null;
  authScope?: AuthScope;
}): Promise<ApiResponse<T>> {
  const store = useAppStore();
  let token = options.token === undefined ? store.token : options.token;
  const authScope = resolveAuthScope(options.url, options.token, options.authScope);
  // 'optional' scope: use store token when no explicit token provided
  if (authScope === 'optional' && token === null) {
    token = store.token ?? null;
  }

  // Strip undefined values from data object for GET requests —
  // uni.request serializes undefined as the literal string "undefined".
  let data = options.data;
  if (
    data !== undefined &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    !(data instanceof ArrayBuffer)
  ) {
    const filtered: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) filtered[key] = value;
    }
    data = filtered;
  }

  // Build URL with explicit query string for GET requests.
  // uni.request's automatic data→query serialization is unreliable across platforms.
  // URLSearchParams is NOT available in WeChat mini-program runtime.
  const isGet = (options.method ?? 'GET') === 'GET';
  let url = `${APP_CONFIG.apiBaseUrl}${options.url}`;
  if (isGet && data !== undefined && typeof data === 'object' && !(data instanceof ArrayBuffer)) {
    const parts: string[] = [];
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      if (value !== undefined && value !== null) {
        parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
      }
    }
    if (parts.length > 0) url += (url.includes('?') ? '&' : '?') + parts.join('&');
    data = undefined;
  }

  return new Promise((resolve, reject) => {
    uni.request({
      url,
      method: options.method ?? 'GET',
      data,
      header: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      success: (response) => {
        const body = response.data as Partial<ApiResponse<T>> | undefined;
        const message = typeof body?.message === 'string' ? body.message : 'network_error';
        const requestId = typeof body?.request_id === 'string' ? body.request_id : undefined;
        if (response.statusCode < 200 || response.statusCode >= 300) {
          if (response.statusCode === 401 || body?.code === 401) {
            handleUnauthorized(authScope);
          }
          reject(new ApiRequestError(message, response.statusCode, body?.code, requestId));
          return;
        }
        if (body && typeof body.code === 'number') {
          if (body.code !== 200) {
            if (body.code === 401) {
              handleUnauthorized(authScope);
            }
            reject(new ApiRequestError(message, response.statusCode, body.code, requestId));
            return;
          }
          resolve(body as ApiResponse<T>);
          return;
        }
        resolve({
          code: 200,
          message: 'success',
          request_id: '',
          data: response.data as T,
        });
      },
      fail: () => {
        reject(new ApiRequestError('network_error'));
      },
    });
  });
}

function resolveAuthScope(
  _url: string,
  token: string | null | undefined,
  configuredScope: AuthScope | undefined,
): AuthScope {
  if (configuredScope !== undefined) {
    return configuredScope;
  }
  if (token === null || token === undefined) {
    return 'none';
  }
  return 'user';
}

function handleUnauthorized(authScope: AuthScope): void {
  if (authScope === 'user') {
    handleUserUnauthorized();
  }
  // 'none' and 'optional' scopes silently ignore 401
}

function handleUserUnauthorized(): void {
  if (isHandlingUserUnauthorized) {
    return;
  }
  isHandlingUserUnauthorized = true;
  clearUserSession();
  showToast('登录已失效，请重新登录', 'warning');
  redirectToLogin(USER_LOGIN_ROUTE);
  setTimeout(() => {
    isHandlingUserUnauthorized = false;
  }, 1000);
}

function redirectToLogin(loginRoute: string): void {
  const currentUrl = getCurrentUrl();
  if (stripQuery(currentUrl) === loginRoute) {
    return;
  }
  const target = `${loginRoute}?redirect=${encodeURIComponent(currentUrl)}`;
  void uni.redirectTo({ url: target });
}

function getCurrentUrl(): string {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    route?: string;
    options?: Record<string, string>;
  };
  const route = current.route ? `/${current.route}` : '/pages/index/index';
  const query = Object.entries(current.options ?? {})
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
  return query ? `${route}?${query}` : route;
}

function stripQuery(url: string): string {
  return url.split('?')[0] ?? url;
}
