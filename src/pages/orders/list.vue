<template>
  <app-shell :title="pageTitle" subtitle="订单主链路与状态流转">
    <view class="quick-links">
      <button class="button" size="mini" @click="switchRole('buyer')">买家订单</button>
      <button class="button" size="mini" @click="switchRole('seller')">卖家订单</button>
    </view>
    <empty-state
      v-if="orders.length === 0"
      title="暂无订单"
      description="先去浏览商品并发起购买吧。"
    />
    <view v-else class="list">
      <view
        v-for="order in orders"
        :key="order.order_id"
        class="card"
        @click="goTo(`/pages/orders/detail?id=${order.order_id}&role=${role}`)"
      >
        <view class="item-card__row">
          <text class="item-card__title">{{ order.item_name }}</text>
          <status-tag
            :label="orderStatusLabelMap[order.status]"
            :tone="
              order.status === 'completed'
                ? 'success'
                : order.status === 'cancelled' || order.status === 'closed'
                  ? 'danger'
                  : 'warning'
            "
          />
        </view>
        <text class="item-card__meta">
          {{ role === 'buyer' ? '卖家' : '买家' }}：{{
            role === 'buyer' ? order.seller_name : order.buyer_name
          }}
        </text>
        <text class="item-card__price">{{ formatPrice(order.price) }}</text>
        <text class="item-card__meta">{{ formatTimestamp(order.updated_at) }}</text>
      </view>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { computed, onMounted, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
import EmptyState from '@/components/empty-state.vue';
import StatusTag from '@/components/status-tag.vue';
import { orderStatusLabelMap } from '@/constants/options';
import { ensureVerifiedUser } from '@/services/authGuard';
import { orderApi } from '@/services/mockApi';
import { navigate } from '@/services/router';
import type { OrderSummary } from '@/types/models';
import { formatPrice, formatTimestamp } from '@/utils/format';
import { setCustomTabBarSelected } from '@/utils/tabBar';

const orders = ref<OrderSummary[]>([]);
const role = ref<'buyer' | 'seller'>('buyer');

onShow(() => {
  setCustomTabBarSelected(3);
});

const pageTitle = computed(() => (role.value === 'buyer' ? '我的订单' : '交易请求'));

const resolveRole = (): 'buyer' | 'seller' => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    options?: Record<string, string>;
  };
  return current.options?.role === 'seller' ? 'seller' : 'buyer';
};

const fetchOrders = async (): Promise<void> => {
  const response = await orderApi.getOrders(role.value);
  orders.value = response.data.list;
};

const switchRole = (nextRole: 'buyer' | 'seller'): void => {
  role.value = nextRole;
  void fetchOrders();
};

const goTo = (url: string): void => {
  navigate(url);
};

onMounted(() => {
  if (!ensureVerifiedUser(undefined, { replace: true })) return;
  role.value = resolveRole();
  void fetchOrders();
});
</script>
