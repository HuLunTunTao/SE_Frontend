<template>
  <view class="container">
    <view class="admin-header">
      <image class="avatar" :src="userStore.userInfo?.avatar || defaultAvatar" />
      <view class="info">
        <text class="name">{{ userStore.userInfo?.nickname || '管理员' }}</text>
        <text class="role">管理员后台</text>
      </view>
    </view>

    <view class="stats-grid">
      <view class="stats-item">
        <text class="num">{{ stats.userCount }}</text>
        <text class="label">注册用户</text>
      </view>
      <view class="stats-item">
        <text class="num">{{ stats.goodsCount }}</text>
        <text class="label">商品总数</text>
      </view>
      <view class="stats-item">
        <text class="num">{{ stats.orderCount }}</text>
        <text class="label">订单总数</text>
      </view>
      <view class="stats-item">
        <text class="num">{{ stats.todayNewGoods }}</text>
        <text class="label">今日新增</text>
      </view>
    </view>

    <view class="card menu-list">
      <view class="menu-item" @click="goUsers">
        <text>👤 用户管理</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" @click="goGoods">
        <text>📦 商品管理</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" @click="goStatistics">
        <text>📊 数据统计</text>
        <text class="arrow">›</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import * as adminApi from '@/api/admin'

const userStore = useUserStore()
const defaultAvatar = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0'

const stats = ref({
  userCount: 0,
  goodsCount: 0,
  orderCount: 0,
  todayNewGoods: 0,
})

function goUsers() {
  uni.showToast({ title: '用户管理功能开发中', icon: 'none' })
}

function goGoods() {
  uni.showToast({ title: '商品管理功能开发中', icon: 'none' })
}

function goStatistics() {
  uni.navigateTo({ url: '/pages/statistics/statistics' })
}

onMounted(async () => {
  stats.value = await adminApi.getDashboardStats()
})
</script>

<style lang="scss" scoped>
.admin-header {
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, #ff6b6b, #ee5a6f);
  border-radius: 20rpx;
  padding: 40rpx;
  color: #fff;
  margin-bottom: 20rpx;

  .avatar { width: 120rpx; height: 120rpx; border-radius: 50%; border: 4rpx solid rgba(255,255,255,0.3); margin-right: 24rpx; }
  .name { font-size: 36rpx; font-weight: bold; display: block; }
  .role { font-size: 24rpx; opacity: 0.9; margin-top: 8rpx; display: block; }
}

.stats-grid {
  display: flex;
  justify-content: space-around;
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx 0;
  margin-bottom: 20rpx;

  .stats-item {
    display: flex;
    flex-direction: column;
    align-items: center;

    .num { font-size: 36rpx; font-weight: bold; color: #ff6b6b; }
    .label { font-size: 24rpx; color: #999; margin-top: 8rpx; }
  }
}

.menu-list {
  .menu-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 28rpx 0;
    border-bottom: 1rpx solid #f5f5f5;
    font-size: 30rpx;

    &:last-child { border-bottom: none; }
    .arrow { color: #ccc; font-size: 36rpx; }
  }
}
</style>
