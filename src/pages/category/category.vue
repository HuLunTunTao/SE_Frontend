<template>
  <view class="container category-page">
    <scroll-view scroll-y class="sidebar">
      <view
        v-for="cat in categories"
        :key="cat.id"
        class="sidebar-item"
        :class="{ active: current === cat.id }"
        @click="switchCategory(cat.id)"
      >
        {{ cat.name }}
      </view>
    </scroll-view>
    <scroll-view scroll-y class="content" @scrolltolower="loadMore">
      <view class="goods-list">
        <view
          v-for="item in goodsStore.list"
          :key="item.id"
          class="goods-card"
          @click="goDetail(item.id)"
        >
          <image class="goods-image" :src="item.images[0]" mode="aspectFill" />
          <view class="goods-info">
            <text class="goods-title">{{ item.title }}</text>
            <text class="goods-price">¥{{ item.price }}</text>
          </view>
        </view>
      </view>
      <uni-load-more :status="loadStatus" />
      <view v-if="goodsStore.list.length === 0 && !goodsStore.loading" class="empty">暂无商品</view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onPullDownRefresh } from '@dcloudio/uni-app'
import { useGoodsStore } from '@/stores/goods'
import { CATEGORIES } from '@/utils/constants'

const goodsStore = useGoodsStore()
const categories = CATEGORIES
const current = ref('all')
const page = ref(1)

const loadStatus = computed(() => {
  if (goodsStore.loading) return 'loading'
  if (!goodsStore.hasMore) return 'noMore'
  return 'more'
})

function switchCategory(id: string) {
  current.value = id
  page.value = 1
  goodsStore.clearList()
  goodsStore.fetchList({ category: id, page: 1, pageSize: 10 })
}

function loadMore() {
  if (!goodsStore.hasMore || goodsStore.loading) return
  page.value++
  goodsStore.fetchList({ category: current.value, page: page.value, pageSize: 10 })
}

function goDetail(id: string) {
  uni.navigateTo({ url: `/pages/goods-detail/goods-detail?id=${id}` })
}

onPullDownRefresh(async () => {
  page.value = 1
  goodsStore.clearList()
  await goodsStore.fetchList({ category: current.value, page: 1, pageSize: 10 })
  uni.stopPullDownRefresh()
})

onMounted(() => {
  goodsStore.fetchList({ category: current.value, page: 1, pageSize: 10 })
})
</script>

<style lang="scss" scoped>
.category-page {
  display: flex;
  padding: 0;
  height: calc(100vh - 100rpx);
}

.sidebar {
  width: 180rpx;
  background: #fafafa;

  .sidebar-item {
    padding: 30rpx 20rpx;
    text-align: center;
    font-size: 26rpx;
    color: #666;
    position: relative;

    &.active {
      background: #fff;
      color: #ff6b6b;
      font-weight: bold;

      &::before {
        content: '';
        position: absolute;
        left: 0;
        top: 50%;
        transform: translateY(-50%);
        width: 6rpx;
        height: 32rpx;
        background: #ff6b6b;
        border-radius: 0 4rpx 4rpx 0;
      }
    }
  }
}

.content {
  flex: 1;
  padding: 20rpx;

  .goods-list {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;

    .goods-card {
      width: 48%;
      background: #fff;
      border-radius: 12rpx;
      overflow: hidden;
      margin-bottom: 16rpx;

      .goods-image { width: 100%; height: 280rpx; }
      .goods-info { padding: 12rpx; }
      .goods-title { font-size: 26rpx; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .goods-price { color: #ff6b6b; font-size: 28rpx; font-weight: bold; margin-top: 8rpx; display: block; }
    }
  }

  .empty { text-align: center; color: #999; padding: 60rpx 0; }
}
</style>
