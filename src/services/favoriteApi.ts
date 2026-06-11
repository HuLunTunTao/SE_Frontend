import { APP_CONFIG } from '@/config/app';
import { mockItems } from '@/mock/database';
import { request } from '@/services/request';
import { useAppStore } from '@/store/app';
import type { ApiResponse, PagedList } from '@/types/api';
import type {
  FavoriteItem,
  FavoriteStatusFilter,
  ItemId,
  ItemStatus,
  UserId,
} from '@/types/models';
import { buildRequestId, toUnixTimestamp } from '@/utils/format';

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

const mockFavorites = new Map<string, number>([
  ['item_1', toUnixTimestamp() - 3600],
  ['item_3', toUnixTimestamp() - 86400 * 2],
  ['item_4', toUnixTimestamp() - 86400 * 5],
]);

const buildMockResponse = <T>(data: T, message = 'ok'): ApiResponse<T> => ({
  code: 200,
  message,
  data,
  request_id: buildRequestId(),
});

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

const matchesFilter = (status: ItemStatus, filter: FavoriteStatusFilter): boolean => {
  if (filter === 'all') return true;
  if (filter === 'trading') return status === 'reserved' || status === 'trading';
  if (filter === 'off_shelf')
    return status === 'off_shelf' || status === 'rejected' || status === 'pending_review';
  return status === filter;
};

export const favoriteApi = {
  async getStatus(itemId: ItemId): Promise<ApiResponse<FavoriteStatusResponse>> {
    if (APP_CONFIG.useMockApi) {
      return buildMockResponse({ is_favorited: mockFavorites.has(String(itemId)) });
    }
    return await request<FavoriteStatusResponse>({
      url: `/user/items/${String(itemId)}/favorite`,
      method: 'GET',
    });
  },

  async favorite(itemId: ItemId): Promise<ApiResponse<FavoriteStatusResponse>> {
    if (APP_CONFIG.useMockApi) {
      const currentUserId = useAppStore().user?.user_id;
      const item = mockItems.find((entry) => entry.item_id === itemId);
      if (item?.seller_id === currentUserId) throw new Error('invalid_params');
      mockFavorites.set(String(itemId), toUnixTimestamp());
      return buildMockResponse({ is_favorited: true }, '已收藏');
    }
    const response = await request<FavoriteActionResponse>({
      url: `/user/items/${String(itemId)}/favorite`,
      method: 'POST',
    });
    return { ...response, data: { is_favorited: response.data.is_favorited } };
  },

  async unfavorite(itemId: ItemId): Promise<ApiResponse<FavoriteStatusResponse>> {
    if (APP_CONFIG.useMockApi) {
      mockFavorites.delete(String(itemId));
      return buildMockResponse({ is_favorited: false }, '已取消收藏');
    }
    const response = await request<FavoriteActionResponse>({
      url: `/user/items/${String(itemId)}/unfavorite`,
      method: 'POST',
    });
    return { ...response, data: { is_favorited: response.data.is_favorited } };
  },

  async list(filter: FavoriteStatusFilter): Promise<ApiResponse<PagedList<FavoriteItem>>> {
    if (APP_CONFIG.useMockApi) {
      const list = [...mockFavorites.entries()]
        .map(([itemId, favoritedAt]) => {
          const item = mockItems.find((entry) => entry.item_id === itemId);
          if (!item) return null;
          return {
            item_id: item.item_id,
            name: item.name,
            price: item.price,
            cover_image: item.cover,
            status: item.status,
            seller_id: item.seller_id,
            seller_nickname: item.seller_name,
            favorited_at: favoritedAt,
          } satisfies FavoriteItem;
        })
        .filter((item): item is FavoriteItem => item !== null && matchesFilter(item.status, filter))
        .sort((left, right) => right.favorited_at - left.favorited_at);
      return buildMockResponse({
        list,
        pagination: {
          page: 1,
          page_size: 20,
          total: list.length,
          total_pages: list.length ? 1 : 0,
        },
      });
    }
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
    if (APP_CONFIG.useMockApi) {
      let removedCount = 0;
      for (const itemId of itemIds) {
        if (mockFavorites.delete(String(itemId))) removedCount += 1;
      }
      return buildMockResponse({ removed_count: removedCount }, '已移除收藏');
    }
    return await request<{ removed_count: number }>({
      url: '/user/favorites/batch-remove',
      method: 'POST',
      data: { item_ids: itemIds.map((itemId) => Number(itemId)) },
    });
  },
};
