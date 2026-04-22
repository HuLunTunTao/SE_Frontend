<template>
  <app-shell title="商品详情" subtitle="浏览、购买与状态查看">
    <view v-if="item" class="card detail">
      <image class="detail__image" :src="item.cover" mode="aspectFill" />
      <view class="detail__title-row">
        <text class="detail__title">{{ item.name }}</text>
        <status-tag
          :label="itemStatusLabelMap[item.status]"
          :tone="item.status === 'on_sale' ? 'success' : 'warning'"
        />
      </view>
      <text class="detail__price">{{ formatPrice(item.price) }}</text>
      <text class="detail__meta"
        >{{ item.category }} · {{ item.condition }}</text
      >
      <text class="detail__meta"
        >卖家：{{ item.seller_name }} · {{ item.contact }}</text
      >
      <text class="detail__description">{{ item.description }}</text>
      <button
        class="button button--primary"
        :disabled="item.status !== 'on_sale'"
        @click="handleBuy"
      >
        {{ item.status === "on_sale" ? "立即购买" : "当前不可购买" }}
      </button>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import AppShell from "@/components/app-shell.vue";
import StatusTag from "@/components/status-tag.vue";
import { itemStatusLabelMap } from "@/constants/options";
import { itemApi, orderApi } from "@/services/mockApi";
import { showToast } from "@/store/app";
import type { ItemDetail, ItemId } from "@/types/models";
import { formatPrice } from "@/utils/format";

const item = ref<ItemDetail | null>(null);

const getItemId = (): ItemId => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    options?: Record<string, string>;
  };
  return (current.options?.id ?? "") as ItemId;
};

const fetchDetail = async (): Promise<void> => {
  const response = await itemApi.getItemDetail(getItemId());
  item.value = response.data;
};

const handleBuy = async (): Promise<void> => {
  if (!item.value) {
    return;
  }
  await orderApi.createOrder(item.value.item_id);
  showToast("已创建订单，等待卖家确认");
  void uni.navigateTo({ url: "/pages/orders/list?role=buyer" });
};

onMounted(() => {
  void fetchDetail();
});
</script>
