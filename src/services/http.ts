import { apiConfig } from './config';
import { useAppStore } from '@/store/app';
import type { ApiResponse, Result } from '@/types/api';

type AuthKind = 'user' | 'admin' | 'none';

type RequestOptions = {
  auth?: AuthKind;
  params?: Record<string, string | number | undefined>;
};

const store = (): ReturnType<typeof useAppStore> => useAppStore();

const resolveToken = (auth: AuthKind): string => {
  if (auth === 'admin') return store().adminToken;
  if (auth === 'user') return store().token;
  return '';
};

const buildUrl = (path: string, params?: Record<string, string | number | undefined>): string => {
  const url = path.startsWith('http') ? path : `${apiConfig.baseUrl}${path}`;
  if (!params) return url;
  const filtered = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== '',
  ) as [string, string][];
  if (filtered.length === 0) return url;
  const qs = filtered.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  return `${url}?${qs}`;
};

const parseResponse = <T>(
  response: { statusCode: number; data: ApiResponse<T> },
): T | never => {
  const { statusCode, data } = response;
  if (statusCode === 200 && data.code === 200) {
    return data.data;
  }
  if (statusCode === 401) {
    throw new Error('登录已过期，请重新登录');
  }
  if (data && data.message) {
    throw new Error(data.message);
  }
  throw new Error(`请求失败 (${statusCode})`);
};

const request = async <T>(
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> => {
  const { auth = 'none', params } = options;
  const url = buildUrl(path, params);
  const header: Record<string, string> = {};
  const token = resolveToken(auth);
  if (token) {
    header['Authorization'] = `Bearer ${token}`;
  }
  if (body !== undefined) {
    header['Content-Type'] = 'application/json';
  }

  const task = new Promise<{ statusCode: number; data: ApiResponse<T> }>(
    (resolve, reject) => {
      uni.request({
        url,
        method,
        header,
        data: body as Record<string, unknown>,
        timeout: apiConfig.timeout,
        success: (res) => resolve(res as unknown as { statusCode: number; data: ApiResponse<T> }),
        fail: (err) => reject(new Error(err.errMsg ?? '网络错误')),
      });
    },
  );

  return parseResponse(await task);
};

export const http = {
  get: <T>(path: string, options?: RequestOptions): Promise<T> =>
    request<T>('GET', path, undefined, options),

  post: <T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> =>
    request<T>('POST', path, body, options),

  upload: async (
    filePath: string,
    options: { auth?: AuthKind } = {},
  ): Promise<{ image_id: number; url: string; mime: string; size: number }> => {
    const url = `${apiConfig.imagePrefix}/upload`;
    const token = resolveToken(options.auth ?? 'user');
    const header: Record<string, string> = {};
    if (token) {
      header['Authorization'] = `Bearer ${token}`;
    }

    const task = new Promise<{ data: string }>(
      (resolve, reject) => {
        uni.uploadFile({
          url,
          filePath,
          name: 'file',
          header,
          timeout: apiConfig.timeout * 2,
          success: (res) => resolve(res),
          fail: (err) => reject(new Error(err.errMsg ?? '上传失败')),
        });
      },
    );

    const result = await task;
    const parsed: ApiResponse<{ image_id: number; url: string; mime: string; size: number }> =
      JSON.parse(result.data as string);
    if (parsed.code !== 200) {
      throw new Error(parsed.message ?? '上传失败');
    }
    return parsed.data;
  },
};

export const safeApi = {
  get: async <T>(path: string, options?: RequestOptions): Promise<Result<T>> => {
    try {
      const data = await http.get<T>(path, options);
      return [null, data];
    } catch (error) {
      return [error as Error, null];
    }
  },
  post: async <T>(path: string, body?: unknown, options?: RequestOptions): Promise<Result<T>> => {
    try {
      const data = await http.post<T>(path, body, options);
      return [null, data];
    } catch (error) {
      return [error as Error, null];
    }
  },
};
