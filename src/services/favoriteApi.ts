import { request } from '@/services/request';
import type { ApiResponse, PagedList } from '@/types/api';
import type {
  FavoriteItem,
  FavoriteStatusFilter,
  ItemId,
  ItemStatus,
  UserId,
} from '@/types/models';

type FavoriteStatusResponse = {
  is_favorited: boolean;
};

type FavoriteActionResponse = FavoriteStatusResponse & {
  item_id: number;
};

type FavoriteItemResponse = {
  item_id: number;
  name: string;
  price: string;
  cover_image: string | null;
  status: ItemStatus;
  seller_id: number;
  seller_nickname: string;
  favorited_at: number;
};

const toFavoriteItem = (item: FavoriteItemResponse): FavoriteItem => ({
  item_id: String(item.item_id) as ItemId,
  name: item.name,
  price: item.price,
  cover_image: item.cover_image ?? '',
  status: item.status,
  seller_id: String(item.seller_id) as UserId,
  seller_nickname: item.seller_nickname,
  favorited_at: item.favorited_at,
});

export const favoriteApi = {
  async getStatus(itemId: ItemId): Promise<ApiResponse<FavoriteStatusResponse>> {
    return await request<FavoriteStatusResponse>({
      url: `/user/items/${String(itemId)}/favorite`,
      method: 'GET',
    });
  },

  async favorite(itemId: ItemId): Promise<ApiResponse<FavoriteStatusResponse>> {
    const response = await request<FavoriteActionResponse>({
      url: `/user/items/${String(itemId)}/favorite`,
      method: 'POST',
    });
    return { ...response, data: { is_favorited: response.data.is_favorited } };
  },

  async unfavorite(itemId: ItemId): Promise<ApiResponse<FavoriteStatusResponse>> {
    const response = await request<FavoriteActionResponse>({
      url: `/user/items/${String(itemId)}/unfavorite`,
      method: 'POST',
    });
    return { ...response, data: { is_favorited: response.data.is_favorited } };
  },

  async list(filter: FavoriteStatusFilter): Promise<ApiResponse<PagedList<FavoriteItem>>> {
    const response = await request<PagedList<FavoriteItemResponse>>({
      url: `/user/favorites?status=${filter}&page=1&page_size=100`,
      method: 'GET',
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toFavoriteItem) },
    };
  },

  async batchRemove(itemIds: ItemId[]): Promise<ApiResponse<{ removed_count: number }>> {
    return await request<{ removed_count: number }>({
      url: '/user/favorites/batch-remove',
      method: 'POST',
      data: { item_ids: itemIds.map((itemId) => Number(itemId)) },
    });
  },
};
