import { APP_CONFIG } from '@/config/app';
import { useAppStore } from '@/store/app';
import type { ApiResponse } from '@/types/api';

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';
type RequestData = string | Record<string, unknown> | ArrayBuffer;

export function request<T>(options: {
  url: string;
  method?: RequestMethod;
  data?: RequestData;
  token?: string | null;
}): Promise<ApiResponse<T>> {
  const store = useAppStore();
  const token = options.token === undefined ? store.token : options.token;

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${APP_CONFIG.apiBaseUrl}${options.url}`,
      method: options.method ?? 'GET',
      data: options.data,
      header: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      success: (response) => {
        const body = response.data as Partial<ApiResponse<T>> | undefined;
        const message = typeof body?.message === 'string' ? body.message : 'network_error';
        if (response.statusCode < 200 || response.statusCode >= 300) {
          reject(new Error(message));
          return;
        }
        if (body && typeof body.code === 'number') {
          if (body.code !== 200) {
            reject(new Error(message));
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
        reject(new Error('network_error'));
      },
    });
  });
}
