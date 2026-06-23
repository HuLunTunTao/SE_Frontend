<template>
  <page-shell :title="pageTitle" subtitle="订单主链路与状态流转" is-tab-page>
    <!-- 角色切换 -->
    <segmented-control
      :model-value="role"
      :options="roleOptions"
      @update:model-value="switchRole"
    />

    <!-- 状态筛选 -->
    <status-filter
      v-model="activeFilter"
      :options="filterOptions"
      @update:model-value="activeFilter = $event"
    />

    <!-- 加载状态 -->
    <empty-state
      v-if="loading && orders.length === 0"
      title="正在加载订单"
      description="请稍候。"
    />

    <!-- 空状态 -->
    <empty-state
      v-else-if="filteredOrders.length === 0"
      :title="emptyTitle"
      :description="emptyDescription"
    />

    <!-- 订单列表 -->
    <view v-else class="order-list">
      <view
        v-for="order in filteredOrders"
        :key="order.order_id"
        class="paper-panel order-card"
        @click="goToDetail(order.order_id)"
      >
        <view class="order-card__main">
          <view class="order-card__body" style="flex: 1">
            <text class="order-card__name">{{ order.item_name }}</text>
            <view class="order-card__meta">
              <text class="order-card__role">
                {{ role === 'buyer' ? '卖家' : '买家' }}：{{
                  role === 'buyer' ? order.seller_name : order.buyer_name
                }}
              </text>
            </view>
            <text class="order-card__price">{{ formatPrice(order.price) }}</text>
          </view>
          <status-tag
            :label="orderStatusLabelMap[order.status]"
            :tone="orderStatusTone(order.status)"
          />
        </view>
        <text class="order-card__time">{{ formatTimestamp(order.updated_at) }}</text>
      </view>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { usePullDownRefresh } from '@/utils/usePullDownRefresh';
import PageShell from '@/components/user/page-shell.vue';
import EmptyState from '@/components/empty-state.vue';
import StatusTag from '@/components/status-tag.vue';
import SegmentedControl from '@/components/user/segmented-control.vue';
import StatusFilter, { type StatusFilterOption } from '@/components/user/status-filter.vue';
import { orderStatusLabelMap } from '@/constants/options';
import { ensureVerifiedUser } from '@/services/authGuard';
import { orderApi } from '@/services/api';
import { navigate } from '@/services/router';
import { showToast } from '@/store/app';
import { resolveErrorMessage } from '@/utils/errorMessage';
import type { OrderStatus, OrderSummary } from '@/types/models';
import { formatPrice, formatTimestamp } from '@/utils/format';
import { setCustomTabBarSelected } from '@/utils/tabBar';

const roleOptions = [
  { label: '买家订单', value: 'buyer' },
  { label: '卖家订单', value: 'seller' },
];

const filterOptions: StatusFilterOption[] = [
  { label: '全部', value: 'all' },
  { label: '待付款', value: 'pending_payment' },
  { label: '进行中', value: 'active' },
  { label: '已完成', value: 'completed' },
  { label: '已结束', value: 'ended' },
];

const activeStatuses: Record<string, OrderStatus[]> = {
  active: ['escrowed', 'shipped', 'disputed'],
  ended: ['cancelled', 'closed', 'refunded'],
};

const orders = ref<OrderSummary[]>([]);
const role = ref<'buyer' | 'seller'>('buyer');
const activeFilter = ref('all');
const loading = ref(false);
let fetchId = 0;

usePullDownRefresh(() => fetchOrders());

onShow(() => {
  setCustomTabBarSelected(3);
  if (!ensureVerifiedUser(undefined, { replace: true })) return;
  void fetchOrders();
});

const pageTitle = computed(() => (role.value === 'buyer' ? '我的订单' : '交易请求'));

const emptyTitle = computed(() => {
  if (activeFilter.value !== 'all') return '没有符合条件的订单';
  return '暂无订单';
});

const emptyDescription = computed(() => {
  if (activeFilter.value !== 'all') return '尝试切换其他筛选条件。';
  return '先去浏览商品并发起购买吧。';
});

const filteredOrders = computed(() => {
  if (activeFilter.value === 'all') return orders.value;
  const filter = activeFilter.value;
  if (filter in activeStatuses) {
    return orders.value.filter((o) => activeStatuses[filter].includes(o.status));
  }
  return orders.value.filter((o) => o.status === filter);
});

const orderStatusTone = (status: OrderStatus) => {
  if (status === 'completed') return 'success';
  if (status === 'cancelled' || status === 'closed' || status === 'refunded') return 'danger';
  if (status === 'disputed') return 'warning';
  if (status === 'pending_payment') return 'warning';
  return 'info';
};

const fetchOrders = async (): Promise<void> => {
  const myId = ++fetchId;
  const currentRole = role.value;
  loading.value = true;
  try {
    const response = await orderApi.getOrders(currentRole);
    // 丢弃过期响应：用户可能已切换 tab 或发起新请求。
    if (myId !== fetchId) return;
    if (!Array.isArray(response.data?.list)) {
      throw new Error('invalid_order_list_response');
    }
    orders.value = response.data.list;
    console.warn('[orders/list] orders loaded', {
      role: currentRole,
      count: response.data.list.length,
      requestId: response.request_id,
    });
  } catch (error) {
    if (myId !== fetchId) return;
    orders.value = [];
    console.error('[orders/list] failed to load orders', {
      role: currentRole,
      error,
    });
    showToast(resolveErrorMessage(error, { default: '订单加载失败，请稍后重试' }), 'warning');
  } finally {
    if (myId === fetchId) loading.value = false;
  }
};

const switchRole = (nextRole: string): void => {
  if (nextRole !== 'buyer' && nextRole !== 'seller') return;
  role.value = nextRole;
  orders.value = [];
  void fetchOrders();
};

const goToDetail = (orderId: string): void => {
  navigate(`/pages/orders/detail?id=${encodeURIComponent(orderId)}`);
};
</script>

<style scoped>
.order-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.order-card {
  cursor: pointer;
}

.order-card__main {
  display: flex;
  gap: 16rpx;
  align-items: flex-start;
}

.order-card__cover {
  width: 130rpx;
  height: 130rpx;
  border-radius: 6rpx;
  background: #f3f1e8;
  flex-shrink: 0;
}

.order-card__cover-placeholder {
  width: 130rpx;
  height: 130rpx;
  border-radius: 6rpx;
  background: #f3f1e8;
  flex-shrink: 0;
}

.order-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}

.order-card__name {
  font-size: 28rpx;
  font-weight: 600;
  color: #1c1c1c;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-card__meta {
  display: flex;
  gap: 12rpx;
}

.order-card__role {
  font-size: 24rpx;
  color: #736b61;
}

.order-card__price {
  font-size: 28rpx;
  font-weight: 700;
  color: #b3261e;
}

.order-card__time {
  display: block;
  font-size: 22rpx;
  color: #736b61;
  margin-top: 12rpx;
  padding-top: 12rpx;
  border-top: 1rpx solid #e5e0d6;
}
</style>
