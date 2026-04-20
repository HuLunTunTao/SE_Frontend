<template>
  <view class="container">
    <view class="tabs">
      <view class="tab-item" :class="{ active: status === 'all' }" @click="switchTab('all')">全部</view>
      <view class="tab-item" :class="{ active: status === 'on_sale' }" @click="switchTab('on_sale')">出售中</view>
      <view class="tab-item" :class="{ active: status === 'sold' }" @click="switchTab('sold')">已售出</view>
      <view class="tab-item" :class="{ active: status === 'off_shelf' }" @click="switchTab('off_shelf')">已下架</view>
    </view>

    <view v-if="list.length === 0" class="empty">暂无商品</view>
    <view v-else class="goods-list">
      <view v-for="item in list" :key="item.id" class="goods-card">
        <image class="goods-image" :src="item.images[0]" mode="aspectFill" @click="goDetail(item.id)" />
        <view class="goods-info" @click="goDetail(item.id)">
          <text class="goods-title">{{ item.title }}</text>
          <text class="goods-price">¥{{ item.price }}</text>
          <text class="goods-status">{{ statusText(item.status) }}</text>
        </view>
        <view class="actions">
          <button size="mini" class="btn-edit" @click="goEdit(item.id)">编辑</button>
          <button size="mini" class="btn-off" v-if="item.status === 'on_sale'" @click="offShelf(item.id)">下架</button>
          <button size="mini" class="btn-on" v-if="item.status === 'off_shelf'" @click="onShelf(item.id)">上架</button>
          <button size="mini" class="btn-del" @click="del(item.id)">删除</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import { useGoodsStore } from '@/stores/goods'
import type { Goods, GoodsStatus } from '@/types/goods'
import * as goodsApi from '@/api/goods'

const goodsStore = useGoodsStore()
const status = ref<GoodsStatus | 'all'>('all')
const myGoods = ref<Goods[]>([])

const list = computed(() => {
  if (status.value === 'all') return myGoods.value
  return myGoods.value.filter((g) => g.status === status.value)
})

function statusText(s: GoodsStatus) {
  const map: Record<string, string> = { on_sale: '出售中', sold: '已售出', off_shelf: '已下架' }
  return map[s] || s
}

function switchTab(s: GoodsStatus | 'all') {
  status.value = s
}

async function fetchMyGoods() {
  myGoods.value = await goodsApi.getMyGoods()
}

function goDetail(id: string) {
  uni.navigateTo({ url: `/pages/goods-detail/goods-detail?id=${id}` })
}

function goEdit(id: string) {
  uni.navigateTo({ url: `/pages/goods-edit/goods-edit?id=${id}` })
}

function offShelf(id: string) {
  uni.showModal({
    title: '提示',
    content: '确定下架该商品吗？',
    success: async (res) => {
      if (res.confirm) {
        await goodsApi.updateGoodsStatus(id, 'off_shelf')
        uni.showToast({ title: '已下架', icon: 'success' })
        fetchMyGoods()
      }
    },
  })
}

function onShelf(id: string) {
  uni.showModal({
    title: '提示',
    content: '确定重新上架该商品吗？',
    success: async (res) => {
      if (res.confirm) {
        await goodsApi.updateGoodsStatus(id, 'on_sale')
        uni.showToast({ title: '已上架', icon: 'success' })
        fetchMyGoods()
      }
    },
  })
}

function del(id: string) {
  uni.showModal({
    title: '提示',
    content: '确定删除该商品吗？删除后不可恢复',
    success: async (res) => {
      if (res.confirm) {
        await goodsApi.deleteGoods(id)
        uni.showToast({ title: '已删除', icon: 'success' })
        fetchMyGoods()
      }
    },
  })
}

onPullDownRefresh(async () => {
  await fetchMyGoods()
  uni.stopPullDownRefresh()
})

onShow(() => {
  fetchMyGoods()
})

onMounted(() => {
  fetchMyGoods()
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

.empty { text-align: center; color: #999; padding: 80rpx 0; }

.goods-list {
  .goods-card {
    display: flex;
    align-items: center;
    background: #fff;
    border-radius: 16rpx;
    padding: 20rpx;
    margin-bottom: 16rpx;

    .goods-image { width: 160rpx; height: 160rpx; border-radius: 12rpx; margin-right: 20rpx; }
    .goods-info { flex: 1; }
    .goods-title { font-size: 28rpx; display: block; }
    .goods-price { color: #ff6b6b; font-size: 28rpx; font-weight: bold; margin-top: 8rpx; display: block; }
    .goods-status { font-size: 22rpx; color: #999; margin-top: 8rpx; display: block; }

    .actions {
      display: flex;
      flex-direction: column;
      gap: 10rpx;

      button { margin: 0; font-size: 22rpx; }
      .btn-edit { background: #fff; color: #ff6b6b; border: 1rpx solid #ff6b6b; }
      .btn-off { background: #f5f5f5; color: #666; }
      .btn-on { background: #e6f7e6; color: #52c41a; }
      .btn-del { background: #fff1f0; color: #ff4d4f; }
    }
  }
}
</style>
