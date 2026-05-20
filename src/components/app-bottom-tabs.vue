<template>
  <view class="bottom-tabs">
    <button
      class="bottom-tabs__item"
      :class="{ 'bottom-tabs__item--active': activeTab === 'home' }"
      @click="goToTab('home')"
    >
      <text class="bottom-tabs__icon">⌂</text>
      <text>首页</text>
    </button>
    <button class="bottom-tabs__item" @click="showComingSoon('位置')">
      <text class="bottom-tabs__icon">⌖</text>
      <text>位置</text>
    </button>
    <button class="bottom-tabs__publish" @click="goTo('/pages/seller/edit')">
      <text class="bottom-tabs__publish-plus">+</text>
      <text>发布商品</text>
    </button>
    <button
      class="bottom-tabs__item"
      :class="{ 'bottom-tabs__item--active': activeTab === 'messages' }"
      @click="goToTab('messages')"
    >
      <text class="bottom-tabs__icon">✉</text>
      <text>消息</text>
    </button>
    <button
      class="bottom-tabs__item"
      :class="{ 'bottom-tabs__item--active': activeTab === 'profile' }"
      @click="goToTab('profile')"
    >
      <text class="bottom-tabs__icon">◉</text>
      <text>我的</text>
    </button>
  </view>
</template>

<script setup lang="ts">
import { showToast } from '@/store/app';

type BottomTab = 'home' | 'messages' | 'profile';

defineProps<{
  activeTab: BottomTab;
}>();

const goTo = (url: string): void => {
  void uni.navigateTo({ url });
};

const goToTab = (tab: BottomTab): void => {
  const url =
    tab === 'home'
      ? '/pages/index/index'
      : tab === 'messages'
        ? '/pages/messages/index'
        : '/pages/profile/index';
  void uni.reLaunch({ url });
};

const showComingSoon = (label: string): void => {
  showToast(`${label}功能待接入`, 'warning');
};
</script>

<style scoped lang="scss">
.bottom-tabs {
  position: fixed;
  right: 24rpx;
  bottom: 24rpx;
  left: 24rpx;
  z-index: 20;
  display: grid;
  grid-template-columns: 1fr 1fr 1.28fr 1fr 1fr;
  gap: 10rpx;
  align-items: end;
  padding: 14rpx;
  background: rgba(15, 23, 42, 0.9);
  border: 2rpx solid rgba(255, 255, 255, 0.12);
  border-radius: 36rpx;
  box-shadow: 0 18rpx 44rpx rgba(15, 23, 42, 0.26);
}

.bottom-tabs__item,
.bottom-tabs__publish {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 86rpx;
  padding: 0;
  margin: 0;
  font-size: 21rpx;
  line-height: 1.2;
  color: #cbd5e1;
  background: transparent;
  border: 0;
  border-radius: 24rpx;
}

.bottom-tabs__item--active {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.12);
}

.bottom-tabs__icon {
  margin-bottom: 6rpx;
  font-size: 30rpx;
}

.bottom-tabs__publish {
  height: 106rpx;
  color: #ffffff;
  background: linear-gradient(135deg, #0f766e, #22c55e);
  box-shadow: 0 14rpx 32rpx rgba(34, 197, 94, 0.32);
  transform: translateY(-18rpx);
}

.bottom-tabs__publish-plus {
  font-size: 42rpx;
  font-weight: 900;
  line-height: 1;
}
</style>
