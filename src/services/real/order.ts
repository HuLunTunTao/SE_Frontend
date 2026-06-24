import { request } from '@/services/request';
import type { ApiResponse, Result } from '@/types/api';
import type { PagedList } from '@/types/api';
import type {
  ItemId,
  OrderDetail,
  OrderId,
  OrderSummary,
  WalletBalance,
  WalletTransaction,
} from '@/types/models';

import type {
  OrderApiOrderDetailResponse,
  OrderApiOrderListItemResponse,
  OrderCreatedResponse,
  WalletBalanceResponse,
  WalletTransactionResponse,
} from './types';
import { toOrderDetail, toOrderSummary } from './converters';

export const orderApi = {
  async createOrder(itemId: ItemId): Promise<Result<ApiResponse<{ order_id: OrderId }>>> {
    try {
      const response = await request<OrderCreatedResponse>({
        url: '/user/orders/create',
        method: 'POST',
        data: { item_id: Number(itemId) },
      });
      return [
        null,
        {
          ...response,
          data: { order_id: String(response.data.order_id) as OrderId },
        },
      ];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async getWallet(): Promise<Result<ApiResponse<WalletBalance>>> {
    try {
      const response = await request<WalletBalanceResponse>({
        url: '/user/wallet',
        method: 'GET',
      });
      return [
        null,
        {
          ...response,
          data: response.data,
        },
      ];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async getWalletTransactions(params?: {
    type?: string;
    page?: number;
    page_size?: number;
  }): Promise<Result<ApiResponse<PagedList<WalletTransaction>>>> {
    try {
      const response = await request<PagedList<WalletTransactionResponse>>({
        url: '/user/wallet/transactions',
        method: 'GET',
        data: params,
      });
      return [
        null,
        {
          ...response,
          data: {
            list: response.data.list.map((t) => ({
              id: t.id,
              wallet_user_id: t.wallet_user_id,
              order_id: t.order_id,
              type: t.type as WalletTransaction['type'],
              amount: t.amount,
              balance_after: t.balance_after,
              reason: t.reason,
              created_at: t.created_at,
            })),
            pagination: response.data.pagination,
          },
        },
      ];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async payOrder(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    try {
      const response = await request<OrderApiOrderDetailResponse>({
        url: `/user/orders/${String(orderId)}/pay`,
        method: 'POST',
      });
      return [null, { ...response, data: toOrderDetail(response.data) }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async getOrders(
    role: 'buyer' | 'seller',
    params?: { status?: string; page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<OrderSummary>>> {
    const response = await request<PagedList<OrderApiOrderListItemResponse>>({
      url: '/user/my/orders',
      method: 'GET',
      data: {
        role,
        ...(params?.status ? { status: params.status } : {}),
        page: params?.page ?? 1,
        page_size: params?.page_size ?? 20,
      },
    });
    return {
      ...response,
      data: {
        list: response.data.list.map(toOrderSummary),
        pagination: response.data.pagination,
      },
    };
  },
  async getOrderDetail(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    try {
      const response = await request<OrderApiOrderDetailResponse>({
        url: `/user/orders/${String(orderId)}`,
        method: 'GET',
      });
      return [null, { ...response, data: toOrderDetail(response.data) }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async cancelOrder(orderId: OrderId, reason?: string): Promise<Result<ApiResponse<unknown>>> {
    try {
      // 后端 cancel 返回精简的 OrderTransitionDto(无 counterparty 等字段),不能用
      // toOrderDetail 解析(会抛错被误判为失败)。调用方只需 error,成功后自行 fetchOrder。
      const response = await request<unknown>({
        url: `/user/orders/${String(orderId)}/cancel`,
        method: 'POST',
        // 后端 cancel 路由声明了 body schema,uni.request 传 undefined 会被校验拒绝;
        // 无备注时传空对象 {} 以通过校验。
        data: reason ? { reason } : {},
      });
      return [null, response];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async shipOrder(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    try {
      const response = await request<OrderApiOrderDetailResponse>({
        url: `/user/orders/${String(orderId)}/ship`,
        method: 'POST',
      });
      return [null, { ...response, data: toOrderDetail(response.data) }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async confirmReceipt(orderId: OrderId): Promise<Result<ApiResponse<unknown>>> {
    try {
      // 后端 confirm_receipt 返回精简 OrderTransitionDto(无 counterparty),不能 toOrderDetail。
      const response = await request<unknown>({
        url: `/user/orders/${String(orderId)}/confirm_receipt`,
        method: 'POST',
      });
      return [null, response];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async dispute(
    orderId: OrderId,
    data: { dispute_reason: string; description?: string; evidence_image_ids?: number[] },
  ): Promise<Result<ApiResponse<unknown>>> {
    try {
      // 后端 dispute 返回精简 DisputeCreatedDto(无 counterparty),不能 toOrderDetail。
      const response = await request<unknown>({
        url: `/user/orders/${String(orderId)}/dispute`,
        method: 'POST',
        data,
      });
      return [null, response];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async submitReview(
    orderId: OrderId,
    data: {
      description_score: number;
      communication_score: number;
      fulfillment_score: number;
      content: string;
    },
  ): Promise<Result<ApiResponse<unknown>>> {
    try {
      const response = await request<unknown>({
        url: `/user/orders/${String(orderId)}/review`,
        method: 'POST',
        data,
      });
      return [null, response];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async listMyReviews(params?: {
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<unknown>>> {
    const response = await request<PagedList<unknown>>({
      url: '/user/my/reviews',
      method: 'GET',
      data: params,
    });
    return response;
  },
};
