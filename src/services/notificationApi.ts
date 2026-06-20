import { request } from '@/services/request';
import type { ApiResponse, PagedList } from '@/types/api';
import type { NotificationItem } from '@/types/models';

// 后端 SystemNotificationDto 形状(snake_case),与前端 NotificationItem 一致,无需转换。
type NotificationResponse = NotificationItem;

export const notificationApi = {
  async list(page = 1, pageSize = 50): Promise<ApiResponse<PagedList<NotificationItem>>> {
    return await request<PagedList<NotificationResponse>>({
      url: `/user/notifications?page=${page}&page_size=${pageSize}`,
      method: 'GET',
    });
  },

  async getUnreadCount(): Promise<ApiResponse<{ unread_count: number }>> {
    return await request<{ unread_count: number }>({
      url: '/user/notifications/unread-count',
      method: 'GET',
    });
  },

  async markAllRead(): Promise<ApiResponse<{ updated: number }>> {
    return await request<{ updated: number }>({
      url: '/user/notifications/read-all',
      method: 'POST',
    });
  },
};
