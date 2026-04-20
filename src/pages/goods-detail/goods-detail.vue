<template>
  <view class="container" v-if="goods">
    <swiper class="gallery" indicator-dots circular>
      <swiper-item v-for="(img, idx) in goods.images" :key="idx">
        <image :src="img" mode="aspectFill" class="gallery-image" />
      </swiper-item>
    </swiper>

    <view class="card">
      <view class="price-row">
        <text class="price">¥{{ goods.price }}</text>
        <text v-if="goods.originalPrice" class="original">¥{{ goods.originalPrice }}</text>
      </view>
      <text class="title">{{ goods.title }}</text>
      <view class="tags">
        <text class="tag">{{ formatCondition(goods.condition) }}</text>
        <text class="tag">{{ formatCategory(goods.category) }}</text>
      </view>
    </view>

    <view class="card">
      <view class="section-title">商品描述</view>
      <text class="desc">{{ goods.description }}</text>
    </view>

    <view class="card seller-card">
      <image class="seller-avatar" :src="goods.sellerAvatar || defaultAvatar" />
      <view class="seller-info">
        <text class="seller-name">{{ goods.sellerName }}</text>
        <text class="seller-time">发布于 {{ formatTime(goods.createdAt) }}</text>
      </view>
    </view>

    <view class="bottom-bar">
      <view class="action-fav">
        <text>❤️ 想要</text>
      </view>
      <button class="btn-buy" @click="buy">立即购买</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useGoodsStore } from '@/stores/goods'
import { useOrderStore } from '@/stores/order'
import { CONDITIONS, CATEGORIES } from '@/utils/constants'
import type { Goods } from '@/types/goods'

const goodsStore = useGoodsStore()
const orderStore = useOrderStore()
const goods = ref<Goods | null>(null)
const defaultAvatar = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0'

function formatCondition(val: string) {
  return CONDITIONS.find((c) => c.value === val)?.label || val
}

function formatCategory(val: string) {
  return CATEGORIES.find((c) => c.id === val)?.name || val
}

function formatTime(iso: string) {
  const d = new Date(iso)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

async function buy() {
  if (!goods.value) return
  uni.showModal({
    title: '确认购买',
    content: `确定要购买「${goods.value.title}」吗？`,
    success: async (res) => {
      if (res.confirm) {
        try {
          await orderStore.createOrder(goods.value!.id)
          uni.showToast({ title: '求购已发送', icon: 'success' })
          setTimeout(() => {
            uni.switchTab({ url: '/pages/message/message' })
          }, 1200)
        } catch {
          uni.showToast({ title: '操作失败', icon: 'none' })
        }
      }
    },
  })
}

onMounted(() => {
  const pages = getCurrentPages()
  const page = pages[pages.length - 1] as any
  const id = page.options?.id
  if (id) {
    goodsStore.fetchDetail(id).then((res) => {
      goods.value = res
    })
  }
})
</script>

<style lang="scss" scoped>
.gallery {
  height: 500rpx;
  border-radius: 16rpx;
  overflow: hidden;
  margin-bottom: 20rpx;

  .gallery-image { width: 100%; height: 100%; }
}

.price-row {
  display: flex;
  align-items: baseline;
  margin-bottom: 16rpx;

  .price { font-size: 48rpx; color: #ff6b6b; font-weight: bold; }
  .original { font-size: 28rpx; color: #999; text-decoration: line-through; margin-left: 16rpx; }
}

.title { font-size: 32rpx; font-weight: bold; color: #333; line-height: 1.5; }

.tags {
  margin-top: 16rpx;

  .tag {
    display: inline-block;
    background: #fff5f5;
    color: #ff6b6b;
    font-size: 22rpx;
    padding: 6rpx 16rpx;
    border-radius: 8rpx;
    margin-right: 12rpx;
  }
}

.section-title { font-size: 30rpx; font-weight: bold; margin-bottom: 16rpx; }
.desc { font-size: 28rpx; color: #666; line-height: 1.6; }

.seller-card {
  display: flex;
  align-items: center;

  .seller-avatar { width: 80rpx; height: 80rpx; border-radius: 50%; margin-right: 20rpx; }
  .seller-name { font-size: 30rpx; display: block; }
  .seller-time { font-size: 24rpx; color: #999; margin-top: 8rpx; display: block; }
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 100rpx;
  background: #fff;
  display: flex;
  align-items: center;
  padding: 0 30rpx;
  box-shadow: 0 -2rpx 10rpx rgba(0,0,0,0.04);
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);

  .action-fav { width: 140rpx; text-align: center; font-size: 26rpx; }
  .btn-buy {
    flex: 1;
    margin-left: 20rpx;
    background: linear-gradient(135deg, #ff6b6b, #ee5a6f);
    color: #fff;
    border-radius: 40rpx;
    height: 72rpx;
    line-height: 72rpx;
    font-size: 30rpx;
    border: none;
  }
}
</style>
