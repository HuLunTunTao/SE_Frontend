import { request } from '@/services/request';
import type { ApiResponse, Result } from '@/types/api';
import type { SellerStats } from '@/types/models';

import type { SellerStatsResponse } from './types';

export const sellerApi = {
  async getStats(): Promise<Result<ApiResponse<SellerStats>>> {
    try {
      const response = await request<SellerStatsResponse>({
        url: '/user/my/statistics',
        method: 'GET',
      });
      return [null, { ...response, data: response.data }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
};
