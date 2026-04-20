<template>
  <view class="container">
    <view v-if="orderStore.sellerOrders.length === 0 && orderStore.buyerOrders.length === 0" class="empty">
      <text>暂无消息</text>
    </view>
    <view v-else>
      <view class="section-title">收到的求购</view>
      <view
        v-for="order in orderStore.sellerOrders"
        :key="order.id"
        class="order-card"
      >
        <image class="goods-image" :src="order.goodsImage" mode="aspectFill" />
        <view class="order-info">
          <text class="goods-title">{{ order.goodsTitle }}</text>
          <text class="order-status">{{ formatStatus(order.status) }}</text>
          <text class="order-price">¥{{ order.goodsPrice }}</text>
        </view>
        <view class="order-actions">
          <button v-if="order.status === 'pending'" size="mini" class="btn-confirm" @click="confirm(order.id)">确认</button>
          <button v-if="order.status === 'pending'" size="mini" class="btn-cancel" @click="cancel(order.id)">取消</button>
        </view>
      </view>

      <view class="section-title">我的求购</view>
      <view
        v-for="order in orderStore.buyerOrders"
        :key="order.id"
        class="order-card"
      >
        <image class="goods-image" :src="order.goodsImage" mode="aspectFill" />
        <view class="order-info">
          <text class="goods-title">{{ order.goodsTitle }}</text>
          <text class="order-status">{{ formatStatus(order.status) }}</text>
          <text class="order-price">¥{{ order.goodsPrice }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useOrderStore } from '@/stores/order'
import type { Order } from '@/types/order'

const orderStore = useOrderStore()

const statusMap: Record<Order['status'], string> = {
  pending: '待确认',
  confirmed: '已确认',
  cancelled: '已取消',
  completed: '已完成',
}

function formatStatus(s: Order['status']) {
  return statusMap[s]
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
.empty { text-align: center; color: #999; padding: 100rpx 0; }

.section-title {
  font-size: 30rpx;
  font-weight: bold;
  margin: 20rpx 0;
}

.order-card {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 16rpx;
  padding: 20rpx;
  margin-bottom: 16rpx;

  .goods-image { width: 140rpx; height: 140rpx; border-radius: 12rpx; margin-right: 20rpx; }
  .order-info { flex: 1; }
  .goods-title { font-size: 28rpx; display: block; }
  .order-status { font-size: 24rpx; color: #ff6b6b; margin-top: 8rpx; display: block; }
  .order-price { font-size: 28rpx; color: #ff6b6b; font-weight: bold; margin-top: 8rpx; display: block; }

  .order-actions {
    display: flex;
    flex-direction: column;
    gap: 12rpx;

    button { margin: 0; }
    .btn-confirm { background: #ff6b6b; color: #fff; }
    .btn-cancel { background: #f5f5f5; color: #666; }
  }
}
</style>
