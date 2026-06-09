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
      <text class="detail__meta">{{ item.category }} · {{ item.condition }}</text>
      <text class="detail__meta">卖家：{{ item.seller_name }} · {{ item.contact }}</text>
      <text class="detail__description">{{ item.description }}</text>
      <button class="button button--primary" :disabled="!canBuy" @click="handleBuy">
        {{ buyButtonText }}
      </button>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
import StatusTag from '@/components/status-tag.vue';
import { itemStatusLabelMap } from '@/constants/options';
import { ensureVerifiedUser } from '@/services/authGuard';
import { itemApi, orderApi } from '@/services/api';
import { navigate } from '@/services/router';
import { showToast } from '@/store/app';
import type { ItemDetail, ItemId } from '@/types/models';
import { formatPrice } from '@/utils/format';

const item = ref<ItemDetail | null>(null);

const getItemId = (): ItemId => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    options?: Record<string, string>;
  };
  return (current.options?.id ?? '') as ItemId;
};

const fetchDetail = async (): Promise<void> => {
  const response = await itemApi.getItemDetail(getItemId());
  item.value = response.data;
};

const canBuy = computed(() => item.value?.status === 'on_sale');

const buyButtonText = computed(() => {
  if (!item.value) return '加载中';
  if (item.value.status === 'on_sale') return '立即下单';
  if (item.value.status === 'reserved') return '商品已被锁定';
  if (item.value.status === 'trading') return '交易中';
  if (item.value.status === 'sold') return '已售出';
  return '当前不可购买';
});

const handleBuy = async (): Promise<void> => {
  if (!item.value) return;
  if (!ensureVerifiedUser()) return;
  const [error, response] = await orderApi.createOrder(item.value.item_id);
  if (error) {
    const code = error.message;
    if (code === 'item_not_found') {
      showToast('商品不存在', 'warning');
    } else if (code === 'item_not_available') {
      showToast('商品不可购买', 'warning');
    } else if (code === 'item_already_locked') {
      showToast('商品已被其他订单锁定', 'warning');
    } else if (code === 'self_purchase_not_allowed') {
      showToast('不能购买自己的商品', 'warning');
    } else if (code === 'unauthorized') {
      showToast('未登录，请先登录', 'warning');
      navigate('/pages/auth/login');
    } else {
      showToast('下单失败', 'warning');
    }
    return;
  }
  showToast('下单成功');
  navigate(`/pages/orders/detail?id=${response.data.order_id}&role=buyer`);
};

onMounted(() => {
  void fetchDetail();
});
</script>
