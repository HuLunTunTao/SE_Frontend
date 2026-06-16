import { request } from '@/services/request';
import type { ApiResponse, PagedList, Result } from '@/types/api';
import type {
  SellerPublicProfile,
  SellerPublicReview,
  SellerOnSaleItem,
  SellerStats,
} from '@/types/models';

import type {
  SellerPublicProfileResponse,
  SellerPublicReviewResponse,
  SellerOnSaleItemResponse,
  SellerStatsResponse,
} from './types';
import { toSellerPublicProfile } from './converters';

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

  /** 获取卖家公开主页（游客可访问） */
  async getPublicProfile(sellerId: number): Promise<ApiResponse<SellerPublicProfile>> {
    const response = await request<SellerPublicProfileResponse>({
      url: `/user/sellers/${sellerId}`,
      method: 'GET',
      token: null,
      authScope: 'none',
    });
    return { ...response, data: toSellerPublicProfile(response.data) };
  },

  /** 获取卖家在售商品列表 */
  async getItems(
    sellerId: number,
    params?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<SellerOnSaleItem>>> {
    const response = await request<PagedList<SellerOnSaleItemResponse>>({
      url: `/user/sellers/${sellerId}/items`,
      method: 'GET',
      data: params,
      token: null,
      authScope: 'none',
    });
    return response as ApiResponse<PagedList<SellerOnSaleItem>>;
  },

  /** 获取卖家评价列表 */
  async getReviews(
    sellerId: number,
    params?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<SellerPublicReview>>> {
    const response = await request<PagedList<SellerPublicReviewResponse>>({
      url: `/user/sellers/${sellerId}/reviews`,
      method: 'GET',
      data: params,
      token: null,
      authScope: 'none',
    });
    return response as ApiResponse<PagedList<SellerPublicReview>>;
  },
};
