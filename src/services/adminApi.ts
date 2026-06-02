import { http } from './http';
import type { PagedList } from '@/types/api';
import type {
  AdminItemSummary,
  AdminOrderSummary,
  AdminOverview,
  AdminProfile,
  AdminPunishment,
  AdminSession,
  AdminUserDetail,
  AdminUserSummary,
  CategoryStat,
  ItemId,
  OperationLog,
  OperationLogFilter,
  OrderId,
  ReportDetail,
  ReportFilter,
  ReportItem,
  TrendGranularity,
  TrendMetric,
  TrendPoint,
} from '@/types/models';

export const adminApi = {
  login: (username: string, password: string): Promise<AdminSession> =>
    http.post<AdminSession>('/admin/login', { username, password }),

  logout: (): Promise<void> => http.post<void>('/admin/logout', {}, { auth: 'admin' }),

  getProfile: (): Promise<AdminProfile> =>
    http.get<AdminProfile>('/admin/profile', { auth: 'admin' }),

  changePassword: (oldPassword: string, newPassword: string): Promise<void> =>
    http.post<void>('/admin/change_password', { old_password: oldPassword, new_password: newPassword }, { auth: 'admin' }),

  getOverview: (startDate?: number, endDate?: number): Promise<AdminOverview> =>
    http.get<AdminOverview>('/admin/statistics/overview', {
      auth: 'admin',
      params: { start_date: startDate, end_date: endDate },
    }),

  getTrends: (params: {
    metric: TrendMetric;
    granularity: TrendGranularity;
    start_date?: number;
    end_date?: number;
  }): Promise<TrendPoint[]> =>
    http.get<TrendPoint[]>('/admin/statistics/trends', { auth: 'admin', params }),

  getCategoryStats: (params: {
    start_date?: number;
    end_date?: number;
    limit?: number;
  }): Promise<CategoryStat[]> =>
    http.get<CategoryStat[]>('/admin/statistics/categories', { auth: 'admin', params }),

  getUsers: (params?: {
    status?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<AdminUserSummary>> =>
    http.get<PagedList<AdminUserSummary>>('/admin/users', { auth: 'admin', params }),

  getUserDetail: (userId: string): Promise<AdminUserDetail> =>
    http.get<AdminUserDetail>(`/admin/users/${userId}`, { auth: 'admin' }),

  banUser: (userId: string, reason: string, duration: number): Promise<AdminUserDetail> =>
    http.post<AdminUserDetail>(`/admin/users/${userId}/ban`, { reason, duration }, { auth: 'admin' }),

  unbanUser: (userId: string): Promise<AdminUserDetail> =>
    http.post<AdminUserDetail>(`/admin/users/${userId}/unban`, {}, { auth: 'admin' }),

  getPunishments: (userId: string, params?: { page?: number; page_size?: number }): Promise<PagedList<AdminPunishment>> =>
    http.get<PagedList<AdminPunishment>>(`/admin/users/${userId}/punishments`, { auth: 'admin', params }),

  getUserItems: (userId: string, params?: { status?: string; page?: number; page_size?: number; keyword?: string }): Promise<PagedList<AdminItemSummary>> =>
    http.get<PagedList<AdminItemSummary>>(`/admin/users/${userId}/items`, { auth: 'admin', params }),

  getUserOrders: (userId: string, params?: { role?: string; page?: number; page_size?: number }): Promise<PagedList<AdminOrderSummary>> =>
    http.get<PagedList<AdminOrderSummary>>(`/admin/users/${userId}/orders`, { auth: 'admin', params }),

  getItems: (params?: {
    status?: string;
    category?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<AdminItemSummary>> =>
    http.get<PagedList<AdminItemSummary>>('/admin/items', { auth: 'admin', params }),

  getItemDetail: (itemId: ItemId): Promise<AdminItemSummary> =>
    http.get<AdminItemSummary>(`/admin/items/${itemId}`, { auth: 'admin' }),

  reviewItem: (itemId: ItemId, action: 'approve' | 'reject', reason?: string): Promise<void> =>
    http.post<void>(`/admin/items/${itemId}/review`, { action, reason }, { auth: 'admin' }),

  offShelfItem: (itemId: ItemId): Promise<void> =>
    http.post<void>(`/admin/items/${itemId}/off_shelf`, {}, { auth: 'admin' }),

  restoreItem: (itemId: ItemId): Promise<void> =>
    http.post<void>(`/admin/items/${itemId}/restore`, {}, { auth: 'admin' }),

  getOrders: (params?: {
    status?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<AdminOrderSummary>> =>
    http.get<PagedList<AdminOrderSummary>>('/admin/orders', { auth: 'admin', params }),

  getOrderDetail: (orderId: OrderId): Promise<AdminOrderSummary> =>
    http.get<AdminOrderSummary>(`/admin/orders/${orderId}`, { auth: 'admin' }),

  closeOrder: (orderId: OrderId): Promise<void> =>
    http.post<void>(`/admin/orders/${orderId}/close`, {}, { auth: 'admin' }),

  getReports: (params?: ReportFilter): Promise<PagedList<ReportItem>> =>
    http.get<PagedList<ReportItem>>('/admin/reports', { auth: 'admin', params }),

  getReportDetail: (reportId: number): Promise<ReportDetail> =>
    http.get<ReportDetail>(`/admin/reports/${reportId}`, { auth: 'admin' }),

  handleReport: (reportId: number, action: 'accept' | 'reject', note?: string): Promise<void> =>
    http.post<void>(`/admin/reports/${reportId}/handle`, { action, note }, { auth: 'admin' }),

  getOperationLogs: (params?: OperationLogFilter): Promise<PagedList<OperationLog>> =>
    http.get<PagedList<OperationLog>>('/admin/operation_logs', { auth: 'admin', params }),
};
