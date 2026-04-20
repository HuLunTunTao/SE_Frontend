<template>
  <view class="container">
    <!-- 搜索栏 -->
    <view class="search-bar" @click="goSearch">
      <text class="icon">🔍</text>
      <text class="placeholder">搜索宝贝...</text>
    </view>

    <!-- 分类入口 -->
    <view class="category-grid">
      <view
        v-for="cat in categories.slice(1, 5)"
        :key="cat.id"
        class="category-item"
        @click="goCategory(cat.id)"
      >
        <view class="cat-icon">{{ cat.icon }}</view>
        <text class="cat-name">{{ cat.name }}</text>
      </view>
    </view>

    <!-- 商品列表 -->
    <view class="section-title">最新发布</view>
    <view v-if="goodsStore.list.length === 0 && !goodsStore.loading" class="empty">
      <text>暂无商品，去发布一个吧～</text>
    </view>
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
          <view class="goods-meta">
            <text class="goods-price">¥{{ item.price }}</text>
            <text class="goods-condition">{{ formatCondition(item.condition) }}</text>
          </view>
          <view class="goods-seller">
            <image class="seller-avatar" :src="item.sellerAvatar || defaultAvatar" />
            <text class="seller-name">{{ item.sellerName }}</text>
          </view>
        </view>
      </view>
    </view>

    <uni-load-more :status="loadStatus" />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { useGoodsStore } from '@/stores/goods'
import { CATEGORIES, CONDITIONS } from '@/utils/constants'

const goodsStore = useGoodsStore()
const page = ref(1)

const loadStatus = computed(() => {
  if (goodsStore.loading) return 'loading'
  if (!goodsStore.hasMore) return 'noMore'
  return 'more'
})

const categories = [
  { id: 'all', name: '全部', icon: '📦' },
  { id: 'digital', name: '数码', icon: '📱' },
  { id: 'books', name: '图书', icon: '📚' },
  { id: 'clothing', name: '服饰', icon: '👕' },
  { id: 'sports', name: '运动', icon: '⚽' },
]

const defaultAvatar = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0'

function formatCondition(val: string) {
  return CONDITIONS.find((c) => c.value === val)?.label || val
}

function goSearch() {
  uni.navigateTo({ url: '/pages/search/search' })
}

function goCategory(id: string) {
  uni.switchTab({ url: '/pages/category/category' })
}

function goDetail(id: string) {
  uni.navigateTo({ url: `/pages/goods-detail/goods-detail?id=${id}` })
}

async function loadData(reset = false) {
  if (reset) {
    page.value = 1
    goodsStore.clearList()
  }
  await goodsStore.fetchList({ page: page.value, pageSize: 10 })
}

onPullDownRefresh(async () => {
  await loadData(true)
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (!goodsStore.hasMore || goodsStore.loading) return
  page.value++
  loadData()
})

onMounted(() => {
  loadData(true)
})
</script>

<style lang="scss" scoped>
.search-bar {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 40rpx;
  padding: 16rpx 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04);

  .icon { margin-right: 12rpx; }
  .placeholder { color: #999; font-size: 28rpx; }
}

.category-grid {
  display: flex;
  justify-content: space-around;
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx 0;
  margin-bottom: 20rpx;

  .category-item {
    display: flex;
    flex-direction: column;
    align-items: center;

    .cat-icon { font-size: 48rpx; margin-bottom: 8rpx; }
    .cat-name { font-size: 24rpx; color: #666; }
  }
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  margin: 20rpx 0;
  padding-left: 8rpx;
}

.empty {
  text-align: center;
  color: #999;
  padding: 80rpx 0;
  font-size: 28rpx;
}

.goods-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;

  .goods-card {
    width: 48%;
    background: #fff;
    border-radius: 16rpx;
    overflow: hidden;
    margin-bottom: 20rpx;
    box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04);

    .goods-image { width: 100%; height: 340rpx; }
    .goods-info { padding: 16rpx; }
    .goods-title { font-size: 28rpx; color: #333; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .goods-meta { display: flex; align-items: center; justify-content: space-between; margin-top: 12rpx; }
    .goods-price { color: #ff6b6b; font-size: 32rpx; font-weight: bold; }
    .goods-condition { font-size: 22rpx; color: #999; background: #f5f5f5; padding: 4rpx 12rpx; border-radius: 8rpx; }
    .goods-seller { display: flex; align-items: center; margin-top: 12rpx; }
    .seller-avatar { width: 32rpx; height: 32rpx; border-radius: 50%; margin-right: 8rpx; }
    .seller-name { font-size: 22rpx; color: #999; }
  }
}
</style>
