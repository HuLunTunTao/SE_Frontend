type AppEnv = 'mock' | 'dev' | 'prod';

const appEnv = (import.meta.env.VITE_APP_ENV ?? 'prod') as AppEnv;

const configMap: Record<
  AppEnv,
  { apiBaseUrl: string; useMockApi: boolean; showDevLogin: boolean }
> = {
  mock: {
    apiBaseUrl: '',
    useMockApi: true,
    showDevLogin: false,
  },
  dev: {
    apiBaseUrl: 'https://swe.hltt.online/api/v1',
    useMockApi: false,
    showDevLogin: true,
  },
  prod: {
    apiBaseUrl: 'https://swe.hltt.online/api/v1',
    useMockApi: false,
    showDevLogin: false,
  },
};

export const APP_CONFIG = configMap[appEnv] ?? configMap.prod;
