/**
 * Unified API provider.
 * Set USE_MOCK to true for development, false to hit the real backend.
 */
const USE_MOCK = true;

import { userApi as realUserApi } from './userApi';
import { itemApi as realItemApi } from './itemApi';
import { orderApi as realOrderApi } from './orderApi';
import { adminApi as realAdminApi } from './adminApi';
import { imageApi as realImageApi } from './imageApi';
import {
  userApi as mockUserApi,
  itemApi as mockItemApi,
  orderApi as mockOrderApi,
  adminApi as mockAdminApi,
  notificationApi as mockNotification,
  mockExtensions as mockExt,
} from './mockAdapter';

export const api = {
  user: USE_MOCK ? mockUserApi : realUserApi,
  item: USE_MOCK ? mockItemApi : realItemApi,
  order: USE_MOCK ? mockOrderApi : realOrderApi,
  admin: USE_MOCK ? mockAdminApi : realAdminApi,
  image: realImageApi,
  notification: mockNotification,
  mockExtensions: USE_MOCK ? mockExt : undefined,
};
