import { http } from './http';
import type { PagedList } from '@/types/api';
import type { ItemId, OrderDetail, OrderId, OrderSummary } from '@/types/models';

export const orderApi = {
  create: (itemId: ItemId): Promise<OrderDetail> =>
    http.post<OrderDetail>('/user/orders/create', { item_id: itemId }, { auth: 'user' }),

  pay: (orderId: OrderId): Promise<OrderDetail> =>
    http.post<OrderDetail>(`/user/orders/${orderId}/pay`, {}, { auth: 'user' }),

  getMyOrders: (params: {
    role?: 'buyer' | 'seller' | 'all';
    status?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<OrderSummary>> =>
    http.get<PagedList<OrderSummary>>('/user/my/orders', { auth: 'user', params }),

  getDetail: (orderId: OrderId): Promise<OrderDetail> =>
    http.get<OrderDetail>(`/user/orders/${orderId}`, { auth: 'user' }),

  confirm: (orderId: OrderId): Promise<OrderDetail> =>
    http.post<OrderDetail>(`/user/orders/${orderId}/confirm`, {}, { auth: 'user' }),

  cancel: (orderId: OrderId): Promise<OrderDetail> =>
    http.post<OrderDetail>(`/user/orders/${orderId}/cancel`, {}, { auth: 'user' }),

  complete: (orderId: OrderId): Promise<OrderDetail> =>
    http.post<OrderDetail>(`/user/orders/${orderId}/complete`, {}, { auth: 'user' }),
};
