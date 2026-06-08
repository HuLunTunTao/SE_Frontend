type AppEnv = 'mock' | 'prod';

const appEnv = (import.meta.env.VITE_APP_ENV ?? 'prod') as AppEnv;

const configMap: Record<AppEnv, { apiBaseUrl: string; useMockApi: boolean }> = {
  mock: {
    apiBaseUrl: '',
    useMockApi: true,
  },
  prod: {
    apiBaseUrl: 'https://swe.hltt.online/api/v1',
    useMockApi: false,
  },
};

export const APP_CONFIG = configMap[appEnv] ?? configMap.prod;
