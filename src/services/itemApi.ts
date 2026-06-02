import { http } from './http';
import type { PagedList } from '@/types/api';
import type { ItemDetail, ItemForm, ItemId, ItemSummary } from '@/types/models';

export const itemApi = {
  getItems: (params: {
    category?: string;
    keyword?: string;
    min_price?: number;
    max_price?: number;
    sort?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<ItemSummary>> =>
    http.get<PagedList<ItemSummary>>('/user/items', { auth: 'user', params }),

  getDetail: (itemId: ItemId): Promise<ItemDetail> =>
    http.get<ItemDetail>(`/user/items/${itemId}`, { auth: 'user' }),

  publish: (form: ItemForm): Promise<{ item_id: number; status: string; created_at: number }> =>
    http.post('/user/items/publish', form, { auth: 'user' }),

  getMyItems: (params: {
    status?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<ItemSummary>> =>
    http.get<PagedList<ItemSummary>>('/user/my/items', { auth: 'user', params }),

  getMyItemDetail: (itemId: ItemId): Promise<ItemDetail> =>
    http.get<ItemDetail>(`/user/my/items/${itemId}`, { auth: 'user' }),

  edit: (itemId: ItemId, form: ItemForm): Promise<ItemDetail> =>
    http.post<ItemDetail>(`/user/items/${itemId}/edit`, form, { auth: 'user' }),

  offShelf: (itemId: ItemId): Promise<{ item_id: ItemId; status: string }> =>
    http.post(`/user/items/${itemId}/off_shelf`, {}, { auth: 'user' }),

  restore: (itemId: ItemId): Promise<{ item_id: ItemId; status: string }> =>
    http.post(`/user/items/${itemId}/restore`, {}, { auth: 'user' }),

  report: (itemId: ItemId, reason: string): Promise<{ report_id: number; item_id: number; status: string; created_at: number }> =>
    http.post(`/user/items/${itemId}/report`, { reason }, { auth: 'user' }),
};
