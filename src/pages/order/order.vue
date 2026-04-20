<template>
  <view class="container">
    <view class="tabs">
      <view
        v-for="tab in tabs"
        :key="tab.value"
        class="tab-item"
        :class="{ active: currentTab === tab.value }"
        @click="currentTab = tab.value"
      >
        {{ tab.label }}
      </view>
    </view>

    <view class="order-list">
      <view
        v-for="order in filteredOrders"
        :key="order.id"
        class="order-card"
      >
        <view class="order-header">
          <text>订单号：{{ order.id }}</text>
          <text class="status">{{ formatStatus(order.status) }}</text>
        </view>
        <view class="goods-row">
          <image class="goods-image" :src="order.goodsImage || defaultImg" mode="aspectFill" />
          <view class="goods-info">
            <text class="title">{{ order.goodsTitle }}</text>
            <text class="price">¥{{ order.goodsPrice }}</text>
          </view>
        </view>
        <view class="order-footer">
          <text class="time">{{ formatTime(order.createdAt) }}</text>
          <view v-if="order.status === 'pending' && currentTab === 'sell'" class="actions">
            <button size="mini" class="btn-confirm" @click="confirm(order.id)">确认</button>
            <button size="mini" class="btn-cancel" @click="cancel(order.id)">取消</button>
          </view>
        </view>
      </view>
    </view>

    <view v-if="filteredOrders.length === 0" class="empty">暂无订单</view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useOrderStore } from '@/stores/order'
import type { Order } from '@/types/order'

const orderStore = useOrderStore()
const currentTab = ref<'buy' | 'sell'>('buy')
const defaultImg = 'https://picsum.photos/400/400?random=0'

const tabs = [
  { label: '我买到的', value: 'buy' as const },
  { label: '我卖出的', value: 'sell' as const },
]

const filteredOrders = computed(() => {
  return currentTab.value === 'buy' ? orderStore.buyerOrders : orderStore.sellerOrders
})

const statusMap: Record<Order['status'], string> = {
  pending: '待确认',
  confirmed: '已确认',
  cancelled: '已取消',
  completed: '已完成',
}

function formatStatus(s: Order['status']) {
  return statusMap[s]
}

function formatTime(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

async function confirm(id: string) {
  await orderStore.confirmOrder(id)
  uni.showToast({ title: '已确认', icon: 'success' })
}

async function cancel(id: string) {
  await orderStore.cancelOrder(id)
  uni.showToast({ title: '已取消', icon: 'none' })
}

onMounted(() => {
  orderStore.fetchBuyerOrders()
  orderStore.fetchSellerOrders()
})
</script>

<style lang="scss" scoped>
.tabs {
  display: flex;
  background: #fff;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  overflow: hidden;

  .tab-item {
    flex: 1;
    text-align: center;
    padding: 24rpx 0;
    font-size: 28rpx;
    color: #666;

    &.active { color: #ff6b6b; font-weight: bold; background: #fff5f5; }
  }
}

.order-list {
  .order-card {
    background: #fff;
    border-radius: 16rpx;
    padding: 24rpx;
    margin-bottom: 16rpx;

    .order-header {
      display: flex;
      justify-content: space-between;
      font-size: 24rpx;
      color: #999;
      margin-bottom: 16rpx;
      .status { color: #ff6b6b; }
    }

    .goods-row {
      display: flex;
      align-items: center;

      .goods-image { width: 140rpx; height: 140rpx; border-radius: 12rpx; margin-right: 20rpx; }
      .goods-info { flex: 1; }
      .title { font-size: 28rpx; display: block; }
      .price { color: #ff6b6b; font-size: 28rpx; font-weight: bold; margin-top: 8rpx; display: block; }
    }

    .order-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 16rpx;
      .time { font-size: 24rpx; color: #999; }
      .actions { display: flex; gap: 12rpx; }
      .btn-confirm { background: #ff6b6b; color: #fff; margin: 0; }
      .btn-cancel { background: #f5f5f5; color: #666; margin: 0; }
    }
  }
}

.empty { text-align: center; color: #999; padding: 60rpx 0; }
</style>
