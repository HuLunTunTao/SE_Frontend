<template>
  <view class="container">
    <view class="search-bar">
      <input
        v-model="keyword"
        placeholder="搜索商品名称"
        confirm-type="search"
        @confirm="search"
      />
      <text class="search-btn" @click="search(true)">搜索</text>
    </view>

    <view class="filter-bar">
      <view class="filter-item" :class="{ active: sort === 'newest' }" @click="setSort('newest')">最新</view>
      <view class="filter-item" :class="{ active: sort === 'price_asc' }" @click="setSort('price_asc')">价格升序</view>
      <view class="filter-item" :class="{ active: sort === 'price_desc' }" @click="setSort('price_desc')">价格降序</view>
      <view class="filter-item" :class="{ active: sort === 'hot' }" @click="setSort('hot')">最热</view>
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
          <text class="goods-price">¥{{ item.price }}</text>
        </view>
      </view>
    </view>

    <view v-if="goodsStore.list.length === 0 && !goodsStore.loading" class="empty">暂无结果</view>
    <uni-load-more :status="loadStatus" />
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { useGoodsStore } from '@/stores/goods'

const goodsStore = useGoodsStore()
const keyword = ref('')
const sort = ref('newest')
const page = ref(1)

const loadStatus = computed(() => {
  if (goodsStore.loading) return 'loading'
  if (!goodsStore.hasMore) return 'noMore'
  return 'more'
})

function setSort(s: string) {
  sort.value = s
  search(true)
}

function search(reset = false) {
  if (reset) {
    page.value = 1
    goodsStore.clearList()
  }
  goodsStore.fetchList({ keyword: keyword.value, sort: sort.value as any, page: page.value, pageSize: 10 })
}

function goDetail(id: string) {
  uni.navigateTo({ url: `/pages/goods-detail/goods-detail?id=${id}` })
}

onPullDownRefresh(async () => {
  await search(true)
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (!goodsStore.hasMore || goodsStore.loading) return
  page.value++
  search()
})
</script>

<style lang="scss" scoped>
.search-bar {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;

  input {
    flex: 1;
    background: #fff;
    border-radius: 40rpx;
    padding: 16rpx 30rpx;
    font-size: 28rpx;
  }
  .search-btn { margin-left: 20rpx; color: #ff6b6b; font-size: 30rpx; }
}

.filter-bar {
  display: flex;
  background: #fff;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  overflow: hidden;

  .filter-item {
    flex: 1;
    text-align: center;
    padding: 20rpx 0;
    font-size: 26rpx;
    color: #666;

    &.active { color: #ff6b6b; font-weight: bold; background: #fff5f5; }
  }
}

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

    .goods-image { width: 100%; height: 300rpx; }
    .goods-info { padding: 16rpx; }
    .goods-title { font-size: 28rpx; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .goods-price { color: #ff6b6b; font-size: 28rpx; font-weight: bold; margin-top: 8rpx; display: block; }
  }
}

.empty { text-align: center; color: #999; padding: 60rpx 0; }
</style>
