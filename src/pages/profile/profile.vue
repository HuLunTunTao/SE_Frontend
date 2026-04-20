<template>
  <view class="container">
    <!-- 用户信息 -->
    <view class="user-card">
      <image class="avatar" :src="userStore.userInfo?.avatar || defaultAvatar" />
      <view class="user-info">
        <text class="nickname">{{ userStore.userInfo?.nickname || '未登录' }}</text>
        <text class="role">{{ roleText }}</text>
      </view>
      <button v-if="!userStore.isLoggedIn" size="mini" class="login-btn" @click="goLogin">去登录</button>
    </view>

    <!-- 数据统计 -->
    <view class="stats-grid">
      <view class="stats-item" @click="goOrders">
        <text class="num">{{ orderStore.buyerOrders.length }}</text>
        <text class="label">我买的</text>
      </view>
      <view class="stats-item" @click="goMyGoods">
        <text class="num">{{ myGoodsCount }}</text>
        <text class="label">我卖的</text>
      </view>
      <view class="stats-item">
        <text class="num">0</text>
        <text class="label">收藏</text>
      </view>
    </view>

    <!-- 功能列表 -->
    <view class="card menu-list">
      <view class="menu-item" @click="goOrders">
        <text>📋 我的订单</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" @click="goMyGoods">
        <text>📦 我的发布</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" @click="goChangePassword">
        <text>🔒 修改密码</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" @click="goAiAssist">
        <text>🤖 AI 助手</text>
        <text class="arrow">›</text>
      </view>
    </view>

    <!-- 管理员入口 -->
    <view v-if="userStore.isAdmin" class="card menu-list">
      <view class="menu-item" @click="goAdmin">
        <text>⚙️ 管理后台</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" @click="goStatistics">
        <text>📊 数据统计</text>
        <text class="arrow">›</text>
      </view>
    </view>

    <button v-if="userStore.isLoggedIn" class="btn-primary logout" @click="logout">退出登录</button>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { useOrderStore } from '@/stores/order'
import * as goodsApi from '@/api/goods'

const userStore = useUserStore()
const orderStore = useOrderStore()
const defaultAvatar = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0'
const myGoodsCount = ref(0)

const roleText = computed(() => {
  if (!userStore.userInfo) return ''
  const map = { buyer: '买家', seller: '卖家', admin: '管理员' }
  return map[userStore.userInfo.role] || ''
})

function goLogin() {
  uni.navigateTo({ url: '/pages/login/login' })
}

function goOrders() {
  uni.navigateTo({ url: '/pages/order/order' })
}

function goMyGoods() {
  uni.navigateTo({ url: '/pages/my-goods/my-goods' })
}

function goChangePassword() {
  uni.navigateTo({ url: '/pages/change-password/change-password' })
}

function goAiAssist() {
  uni.navigateTo({ url: '/pages/ai-assist/ai-assist' })
}

function goAdmin() {
  uni.navigateTo({ url: '/pages/admin/admin' })
}

function goStatistics() {
  uni.navigateTo({ url: '/pages/statistics/statistics' })
}

function logout() {
  uni.showModal({
    title: '提示',
    content: '确定退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        userStore.logout()
        uni.showToast({ title: '已退出', icon: 'success' })
      }
    },
  })
}

onMounted(async () => {
  try {
    const list = await goodsApi.getMyGoods()
    myGoodsCount.value = list.length
  } catch {
    myGoodsCount.value = 0
  }
})
</script>

<style lang="scss" scoped>
.user-card {
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, #ff6b6b, #ee5a6f);
  border-radius: 20rpx;
  padding: 40rpx;
  color: #fff;
  margin-bottom: 20rpx;

  .avatar { width: 120rpx; height: 120rpx; border-radius: 50%; border: 4rpx solid rgba(255,255,255,0.3); margin-right: 24rpx; }
  .user-info { flex: 1; }
  .nickname { font-size: 36rpx; font-weight: bold; display: block; }
  .role { font-size: 24rpx; opacity: 0.9; margin-top: 8rpx; display: block; }
  .login-btn { background: #fff; color: #ff6b6b; border-radius: 30rpx; font-size: 26rpx; }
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

    .num { font-size: 36rpx; font-weight: bold; color: #333; }
    .label { font-size: 24rpx; color: #999; margin-top: 8rpx; }
  }
}

.menu-list {
  margin-bottom: 20rpx;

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

.logout { margin-top: 40rpx; background: #fff; color: #ff6b6b; border: 2rpx solid #ff6b6b; }
</style>
