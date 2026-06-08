import { APP_CONFIG } from '@/config/app';
import * as mock from '@/services/mockApi';
import * as real from '@/services/realApi';

export const authApi = APP_CONFIG.useMockApi ? mock.authApi : real.authApi;
export const itemApi = mock.itemApi;
export const orderApi = mock.orderApi;
export const adminApi = mock.adminApi;
