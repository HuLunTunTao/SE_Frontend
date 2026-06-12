import { request } from '@/services/request';
import { buildRequestId } from '@/utils/format';
import type { ApiResponse, PagedList } from '@/types/api';
import type {
  AdminAppealDetail,
  AdminAppealSummary,
  AdminCategoryStat,
  AdminId,
  AdminItemDetail,
  AdminItemSummary,
  AdminOperationLog,
  AdminOrderDetail,
  AdminOrderSummary,
  AdminOverview,
  AdminProfile,
  AdminPunishment,
  AdminReportDetail,
  AdminReportSummary,
  AdminSession,
  AdminTrendPoint,
  AdminUserDetail,
  AdminUserOrderSummary,
  AdminUserSummary,
  AdminWalletAdjustInput,
  AdminWalletAdjustResult,
  AdminWalletBalance,
  AdminWalletTransaction,
  AppealId,
  AppealStatus,
  ItemId,
  OrderId,
  OrderStatus,
  ReportId,
  ReportStatus,
  UserId,
  UserStatus,
} from '@/types/models';

import type {
  AdminItemDetailResponse,
  AdminItemSummaryResponse,
  AdminLoginResponse,
  AdminOrderDetailResponse,
  AdminOrderSummaryResponse,
  AdminOverviewResponse,
  AdminProfileResponse,
  AdminPunishmentResponse,
  AdminUserDetailResponse,
  AdminUserOrderListItemResponse,
  AdminUserSummaryResponse,
  AppealDetailResponse,
  AppealListItemResponse,
  CategoryStatResponse,
  OperationLogResponse,
  ReportDetailResponse,
  ReportListItemResponse,
  TrendPointResponse,
} from './types';
import {
  buildQuery,
  getAdminToken,
  toAdminAppealDetail,
  toAdminAppealSummary,
  toAdminCategoryStat,
  toAdminItemDetail,
  toAdminItemSummary,
  toAdminOperationLog,
  toAdminOrderDetail,
  toAdminOrderSummary,
  toAdminProfile,
  toAdminPunishment,
  toAdminReportDetail,
  toAdminReportSummary,
  toAdminTrendPoint,
  toAdminUserDetail,
  toAdminUserOrderSummary,
  toAdminUserSummary,
} from './converters';

export const adminApi = {
  // ─── Auth & session ────────────────────────────────────────────────
  async login(username: string, password: string): Promise<ApiResponse<AdminSession>> {
    const loginResponse = await request<AdminLoginResponse>({
      url: '/admin/login',
      method: 'POST',
      data: { username, password },
      token: null,
    });
    const profileResponse = await request<AdminProfileResponse>({
      url: '/admin/profile',
      method: 'GET',
      token: loginResponse.data.jwt,
    });
    return {
      code: 200,
      message: '登录成功',
      request_id: loginResponse.request_id || buildRequestId(),
      data: {
        jwt: loginResponse.data.jwt,
        expires_in: loginResponse.data.expires_in,
        profile: toAdminProfile(profileResponse.data),
      },
    };
  },
  async logout(): Promise<ApiResponse<null>> {
    try {
      return await request<null>({
        url: '/admin/logout',
        method: 'POST',
        token: getAdminToken(),
      });
    } catch {
      return { code: 200, message: 'ok', request_id: buildRequestId(), data: null };
    }
  },
  async getProfile(): Promise<ApiResponse<AdminProfile>> {
    const response = await request<AdminProfileResponse>({
      url: '/admin/profile',
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminProfile(response.data) };
  },
  async changePassword(payload: {
    old_password: string;
    new_password: string;
  }): Promise<ApiResponse<null>> {
    return await request<null>({
      url: '/admin/change_password',
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },
  async registerAdmin(payload: {
    username: string;
    password: string;
  }): Promise<ApiResponse<{ admin_id: number; username: string; created_at: number }>> {
    return await request<{ admin_id: number; username: string; created_at: number }>({
      url: '/admin/register',
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },
  async deleteAdmin(adminId: AdminId): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/${String(adminId)}/delete`,
      method: 'POST',
      token: getAdminToken(),
    });
  },

  // ─── Users ─────────────────────────────────────────────────────────
  async getUsers(query?: {
    status?: UserStatus;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminUserSummary>>> {
    const response = await request<PagedList<AdminUserSummaryResponse>>({
      url: `/admin/users${buildQuery({
        status: query?.status ?? null,
        keyword: query?.keyword ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminUserSummary) },
    };
  },
  async getUserDetail(userId: UserId): Promise<ApiResponse<AdminUserDetail>> {
    const response = await request<AdminUserDetailResponse>({
      url: `/admin/users/${String(userId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminUserDetail(response.data) };
  },
  async banUser(
    userId: UserId,
    payload: { reason: string; duration: number },
  ): Promise<ApiResponse<{ user_id: number; status: 'banned'; banned_until: number | null }>> {
    return await request<{ user_id: number; status: 'banned'; banned_until: number | null }>({
      url: `/admin/users/${String(userId)}/ban`,
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },
  async unbanUser(userId: UserId): Promise<ApiResponse<{ user_id: number; status: 'active' }>> {
    return await request<{ user_id: number; status: 'active' }>({
      url: `/admin/users/${String(userId)}/unban`,
      method: 'POST',
      token: getAdminToken(),
    });
  },
  async getUserPunishments(
    userId: UserId,
    query?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<AdminPunishment>>> {
    const response = await request<PagedList<AdminPunishmentResponse>>({
      url: `/admin/users/${String(userId)}/punishments${buildQuery({
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminPunishment) },
    };
  },
  async getUserItems(
    userId: UserId,
    query?: { status?: string; keyword?: string; page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<AdminItemSummary>>> {
    const response = await request<PagedList<AdminItemSummaryResponse>>({
      url: `/admin/users/${String(userId)}/items${buildQuery({
        status: query?.status ?? null,
        keyword: query?.keyword ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminItemSummary) },
    };
  },
  async getUserOrders(
    userId: UserId,
    query?: { role?: string; page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<AdminUserOrderSummary>>> {
    const response = await request<PagedList<AdminUserOrderListItemResponse>>({
      url: `/admin/users/${String(userId)}/orders${buildQuery({
        role: query?.role ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminUserOrderSummary) },
    };
  },

  // ─── Items ─────────────────────────────────────────────────────────
  async getItems(query?: {
    status?: string;
    category?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminItemSummary>>> {
    const response = await request<PagedList<AdminItemSummaryResponse>>({
      url: `/admin/items${buildQuery({
        status: query?.status ?? null,
        category: query?.category ?? null,
        keyword: query?.keyword ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminItemSummary) },
    };
  },
  async getItemDetail(itemId: ItemId): Promise<ApiResponse<AdminItemDetail>> {
    const response = await request<AdminItemDetailResponse>({
      url: `/admin/items/${String(itemId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminItemDetail(response.data) };
  },
  async reviewItem(
    itemId: ItemId,
    payload: { action: 'approve' | 'reject'; reason?: string },
  ): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/items/${String(itemId)}/review`,
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },
  async offShelfItem(itemId: ItemId, reason?: string): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/items/${String(itemId)}/off_shelf`,
      method: 'POST',
      data: { reason },
      token: getAdminToken(),
    });
  },
  async restoreItem(itemId: ItemId): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/items/${String(itemId)}/restore`,
      method: 'POST',
      token: getAdminToken(),
    });
  },

  // ─── Orders ────────────────────────────────────────────────────────
  async getOrders(query?: {
    status?: OrderStatus | 'all';
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminOrderSummary>>> {
    const response = await request<PagedList<AdminOrderSummaryResponse>>({
      url: `/admin/orders${buildQuery({
        status: query?.status ?? null,
        keyword: query?.keyword ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminOrderSummary) },
    };
  },
  async getOrderDetail(orderId: OrderId): Promise<ApiResponse<AdminOrderDetail>> {
    const response = await request<AdminOrderDetailResponse>({
      url: `/admin/orders/${String(orderId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminOrderDetail(response.data) };
  },
  async closeOrder(orderId: OrderId, reason: string): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/orders/${String(orderId)}/close`,
      method: 'POST',
      data: { reason },
      token: getAdminToken(),
    });
  },

  // ─── Reports ───────────────────────────────────────────────────────
  async getReports(query?: {
    status?: ReportStatus | 'all';
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminReportSummary>>> {
    const response = await request<PagedList<ReportListItemResponse>>({
      url: `/admin/reports${buildQuery({
        status: query?.status ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminReportSummary) },
    };
  },
  async getReportDetail(reportId: ReportId): Promise<ApiResponse<AdminReportDetail>> {
    const response = await request<ReportDetailResponse>({
      url: `/admin/reports/${String(reportId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminReportDetail(response.data) };
  },
  async handleReport(
    reportId: ReportId,
    payload: { action: 'accept' | 'reject'; note?: string },
  ): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/reports/${String(reportId)}/handle`,
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },

  // ─── Appeals ───────────────────────────────────────────────────────
  async getAppeals(query?: {
    status?: AppealStatus | 'all';
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminAppealSummary>>> {
    const response = await request<PagedList<AppealListItemResponse>>({
      url: `/admin/appeals${buildQuery({
        status: query?.status ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminAppealSummary) },
    };
  },
  async getAppealDetail(appealId: AppealId): Promise<ApiResponse<AdminAppealDetail>> {
    const response = await request<AppealDetailResponse>({
      url: `/admin/appeals/${String(appealId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminAppealDetail(response.data) };
  },
  async handleAppeal(
    appealId: AppealId,
    payload: { action: 'approve' | 'reject'; admin_note?: string },
  ): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/appeals/${String(appealId)}/handle`,
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },

  // ─── Operation logs ────────────────────────────────────────────────
  async getOperationLogs(query?: {
    action?: string;
    target_type?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminOperationLog>>> {
    const response = await request<PagedList<OperationLogResponse>>({
      url: `/admin/operation_logs${buildQuery({
        action: query?.action ?? null,
        target_type: query?.target_type ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminOperationLog) },
    };
  },

  // ─── Statistics ────────────────────────────────────────────────────
  async getOverview(range: {
    start_date: number;
    end_date: number;
  }): Promise<ApiResponse<AdminOverview>> {
    const response = await request<AdminOverviewResponse>({
      url: `/admin/statistics/overview${buildQuery({
        start_date: range.start_date,
        end_date: range.end_date,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: response.data };
  },
  async getTrends(query: {
    metric: 'new_users' | 'new_items' | 'completed_orders' | 'gmv';
    granularity: 'day' | 'week' | 'month';
    start_date: number;
    end_date: number;
  }): Promise<ApiResponse<AdminTrendPoint[]>> {
    const response = await request<TrendPointResponse[]>({
      url: `/admin/statistics/trends${buildQuery({
        metric: query.metric,
        granularity: query.granularity,
        start_date: query.start_date,
        end_date: query.end_date,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: response.data.map(toAdminTrendPoint) };
  },
  async getCategories(query: {
    start_date: number;
    end_date: number;
    limit?: number;
  }): Promise<ApiResponse<AdminCategoryStat[]>> {
    const response = await request<CategoryStatResponse[]>({
      url: `/admin/statistics/categories${buildQuery({
        start_date: query.start_date,
        end_date: query.end_date,
        limit: query.limit ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: response.data.map(toAdminCategoryStat) };
  },

  // ─── Wallet management ──────────────────────────────────────────
  async getUserWallet(userId: number): Promise<ApiResponse<AdminWalletBalance>> {
    const response = await request<AdminWalletBalance>({
      url: `/admin/users/${userId}/wallet`,
      method: 'GET',
      token: getAdminToken(),
    });
    return response;
  },
  async getUserWalletTransactions(
    userId: number,
    params?: { type?: string; order_id?: number; page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<AdminWalletTransaction>>> {
    const response = await request<PagedList<AdminWalletTransaction>>({
      url: `/admin/users/${userId}/wallet/transactions`,
      method: 'GET',
      data: params as Record<string, unknown>,
      token: getAdminToken(),
    });
    return response;
  },
  async adjustWallet(
    userId: number,
    payload: AdminWalletAdjustInput,
  ): Promise<ApiResponse<AdminWalletAdjustResult>> {
    const response = await request<AdminWalletAdjustResult>({
      url: `/admin/users/${userId}/wallet/adjust`,
      method: 'POST',
      data: payload as unknown as Record<string, unknown>,
      token: getAdminToken(),
    });
    return response;
  },

  // ─── Dispute management ────────────────────────────────────────────
  async markDisputed(orderId: OrderId, reason: string): Promise<ApiResponse<AdminOrderDetail>> {
    const response = await request<AdminOrderDetailResponse>({
      url: `/admin/orders/${String(orderId)}/mark_disputed`,
      method: 'POST',
      data: { reason },
      token: getAdminToken(),
    });
    return { ...response, data: toAdminOrderDetail(response.data) };
  },
  async resolveDispute(
    orderId: OrderId,
    payload: {
      dispute_result: 'rejected_continue' | 'complete_order' | 'refund_buyer' | 'platform_closed';
      admin_note?: string;
      fund_action?: 'refund_buyer' | 'complete_order';
    },
  ): Promise<ApiResponse<AdminOrderDetail>> {
    const response = await request<AdminOrderDetailResponse>({
      url: `/admin/orders/${String(orderId)}/resolve_dispute`,
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
    return { ...response, data: toAdminOrderDetail(response.data) };
  },

  // ─── Review management ─────────────────────────────────────────────
  async getReviews(params?: {
    status?: 'normal' | 'hidden';
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<unknown>>> {
    return await request<PagedList<unknown>>({
      url: `/admin/reviews${buildQuery({
        status: params?.status ?? null,
        keyword: params?.keyword ?? null,
        page: params?.page ?? null,
        page_size: params?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
  },
  async hideReview(reviewId: number, reason?: string): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/reviews/${reviewId}/hide`,
      method: 'POST',
      data: reason ? { reason } : undefined,
      token: getAdminToken(),
    });
  },
  async restoreReview(reviewId: number): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/reviews/${reviewId}/restore`,
      method: 'POST',
      token: getAdminToken(),
    });
  },

  // ─── Conversation management ───────────────────────────────────────
  async listOrderConversations(
    orderId: number,
    params?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<unknown>>> {
    return await request<PagedList<unknown>>({
      url: `/admin/orders/${orderId}/conversations${buildQuery({
        page: params?.page ?? null,
        page_size: params?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
  },
  async listConversationMessages(
    orderId: number,
    conversationId: number,
    params?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<unknown>>> {
    return await request<PagedList<unknown>>({
      url: `/admin/orders/${orderId}/conversations/${conversationId}/messages${buildQuery({
        page: params?.page ?? null,
        page_size: params?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
  },
  async hideMessage(
    orderId: number,
    conversationId: number,
    messageId: number,
    reason?: string,
  ): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/orders/${orderId}/conversations/${conversationId}/messages/${messageId}/hide`,
      method: 'POST',
      data: reason ? { reason } : undefined,
      token: getAdminToken(),
    });
  },
};
