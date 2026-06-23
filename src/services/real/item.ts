import { request } from '@/services/request';
import type { ApiResponse, PagedList, Result } from '@/types/api';
import type { ItemDetail, ItemFilter, ItemForm, ItemId, ItemSummary } from '@/types/models';

import type {
  BuyerItemDetailResponse,
  BuyerItemListItemResponse,
  ChangePriceResponse,
  MyItemDetailResponse,
  MyItemListItemResponse,
} from './types';
import {
  buildQuery,
  toItemDetailFromBuyer,
  toItemDetailFromSeller,
  toItemSummaryFromBuyer,
  toItemSummaryFromSeller,
} from './converters';

export const itemApi = {
  async getItems(
    filter: ItemFilter,
    options?: { pageSize?: number; feed?: 'recommend' | 'plain' },
  ): Promise<ApiResponse<PagedList<ItemSummary>>> {
    const response = await request<PagedList<BuyerItemListItemResponse>>({
      url: `/user/items${buildQuery({
        keyword: filter.keyword,
        category: filter.category,
        condition: filter.condition || null,
        min_price: filter.minPrice !== null ? filter.minPrice.toFixed(2) : null,
        max_price: filter.maxPrice !== null ? filter.maxPrice.toFixed(2) : null,
        sort: filter.sortBy === 'latest' ? 'newest' : filter.sortBy,
        trade_location: filter.tradeLocations.length === 0 ? null : filter.tradeLocations.join(','),
        page: filter.page ?? null,
        page_size: options?.pageSize ?? null,
        feed: options?.feed ?? null,
      })}`,
      method: 'GET',
      token: null,
      authScope: 'optional' as 'none',
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toItemSummaryFromBuyer) },
    };
  },
  async imageSearch(
    imageId: number,
    proofToken: string,
    topK = 20,
  ): Promise<ApiResponse<PagedList<ItemSummary>>> {
    const response = await request<PagedList<BuyerItemListItemResponse>>({
      url: '/user/items/image-search',
      method: 'POST',
      data: { image_id: imageId, proof_token: proofToken, top_k: topK },
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toItemSummaryFromBuyer) },
    };
  },
  async getItemDetail(itemId: ItemId): Promise<ApiResponse<ItemDetail>> {
    const response = await request<BuyerItemDetailResponse>({
      url: `/user/items/${String(itemId)}`,
      method: 'GET',
      token: null,
      authScope: 'none',
    });
    return { ...response, data: toItemDetailFromBuyer(response.data) };
  },
  async getSellerItemDetail(itemId: ItemId): Promise<ApiResponse<ItemDetail>> {
    const response = await request<MyItemDetailResponse>({
      url: `/user/my/items/${String(itemId)}`,
      method: 'GET',
    });
    return { ...response, data: toItemDetailFromSeller(response.data) };
  },
  async getSellerItems(): Promise<ApiResponse<PagedList<ItemSummary>>> {
    const response = await request<PagedList<MyItemListItemResponse>>({
      url: '/user/my/items',
      method: 'GET',
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toItemSummaryFromSeller) },
    };
  },
  async saveItem(form: ItemForm): Promise<ApiResponse<ItemDetail>> {
    const body = {
      name: form.name,
      category: form.category,
      condition: form.condition,
      price: form.price,
      description: form.description,
      image_ids: form.images.map((image) => image.image_id),
      trade_locations: form.trade_locations,
    };
    if (form.item_id) {
      await request<{ item_id: number; status: string }>({
        url: `/user/items/${String(form.item_id)}/edit`,
        method: 'POST',
        data: body,
      });
      return await this.getSellerItemDetail(form.item_id);
    }
    const response = await request<{ item_id: number }>({
      url: '/user/items/publish',
      method: 'POST',
      data: body,
    });
    return await this.getSellerItemDetail(String(response.data.item_id) as ItemId);
  },
  async offShelf(itemId: ItemId): Promise<ApiResponse<{ item_id: ItemId }>> {
    const response = await request<{ item_id: number }>({
      url: `/user/items/${String(itemId)}/off_shelf`,
      method: 'POST',
    });
    return { ...response, data: { item_id: String(response.data.item_id) as ItemId } };
  },
  // 卖家改价(闲鱼式):on_sale 仅改商品价;reserved + 待付款订单时同步改订单价。
  async changePrice(
    itemId: ItemId,
    price: string,
  ): Promise<Result<ApiResponse<ChangePriceResponse>>> {
    try {
      const response = await request<ChangePriceResponse>({
        url: `/user/items/${String(itemId)}/price`,
        method: 'POST',
        data: { price },
      });
      return [null, response];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
};
