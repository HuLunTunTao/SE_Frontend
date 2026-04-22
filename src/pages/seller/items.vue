<template>
  <app-shell title="我的商品" subtitle="发布、编辑、下架">
    <view class="quick-links">
      <button
        class="button button--primary"
        @click="goTo('/pages/seller/edit')"
      >
        发布商品
      </button>
      <button class="button" @click="goTo('/pages/orders/list?role=seller')">
        交易请求
      </button>
    </view>
    <empty-state
      v-if="items.length === 0"
      title="还没有发布商品"
      description="先发布一件闲置物品。"
    />
    <view v-else class="list">
      <view v-for="item in items" :key="item.item_id" class="card item-card">
        <image class="item-card__image" :src="item.cover" mode="aspectFill" />
        <view class="item-card__body">
          <view class="item-card__row">
            <text class="item-card__title">{{ item.name }}</text>
            <status-tag
              :label="itemStatusLabelMap[item.status]"
              :tone="item.status === 'on_sale' ? 'success' : 'warning'"
            />
          </view>
          <text class="item-card__meta">
            审核：{{ reviewStatusMap[item.review_status] }}
          </text>
          <text class="item-card__price">{{ formatPrice(item.price) }}</text>
          <view class="quick-links quick-links--compact">
            <button
              class="button"
              size="mini"
              @click="goTo(`/pages/seller/edit?id=${item.item_id}`)"
            >
              编辑
            </button>
            <button
              class="button"
              size="mini"
              @click="handleOffShelf(item.item_id)"
            >
              下架
            </button>
          </view>
        </view>
      </view>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import AppShell from "@/components/app-shell.vue";
import EmptyState from "@/components/empty-state.vue";
import StatusTag from "@/components/status-tag.vue";
import { itemStatusLabelMap } from "@/constants/options";
import { itemApi } from "@/services/mockApi";
import { showToast } from "@/store/app";
import type { ItemId, ItemSummary } from "@/types/models";
import { formatPrice } from "@/utils/format";

const reviewStatusMap = {
  pending_review: "待审核",
  approved: "已通过",
  rejected: "已拒绝",
};

const items = ref<ItemSummary[]>([]);

const fetchItems = async (): Promise<void> => {
  const response = await itemApi.getSellerItems();
  items.value = response.data.list;
};

const goTo = (url: string): void => {
  void uni.navigateTo({ url });
};

const handleOffShelf = async (itemId: ItemId): Promise<void> => {
  await itemApi.offShelf(itemId);
  showToast("商品已下架");
  await fetchItems();
};

onMounted(() => {
  void fetchItems();
});
</script>
