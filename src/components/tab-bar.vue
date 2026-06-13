<template>
  <view v-if="!hidden" class="tab-shell">
    <view class="tab-shadow" />
    <view class="tab-bar">
      <view
        v-for="(item, index) in list"
        :key="item.pagePath"
        class="tab-item"
        :class="{ 'tab-item--active': selected === index }"
        @click="switchTab(index, item.pagePath, item.key)"
      >
        <view class="tab-icon" :class="`tab-icon--${item.key}`">
          <view class="tab-icon__part tab-icon__part--a" />
          <view class="tab-icon__part tab-icon__part--b" />
          <view class="tab-icon__part tab-icon__part--c" />
          <view
            v-if="item.key === 'messages' && unreadMessages > 0"
            class="tab-badge"
          >{{ unreadMessages > 99 ? '99+' : unreadMessages }}</view>
        </view>
        <view class="tab-label">{{ item.text }}</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

/* global getApp */

const AUTH_REQUIRED = new Set(['messages', 'publish', 'orders', 'profile']);

const list = [
  { key: 'home', pagePath: '/pages/index/index', text: '首页' },
  { key: 'messages', pagePath: '/pages/messages/index', text: '消息' },
  { key: 'publish', pagePath: '/pages/seller/edit', text: '发布' },
  { key: 'orders', pagePath: '/pages/orders/list', text: '订单' },
  { key: 'profile', pagePath: '/pages/profile/index', text: '我的' },
];

const selected = ref(0);
const hidden = ref(false);
const unreadMessages = ref(0);

const TITLE_TO_KEY: Record<string, string> = {
  '首页': 'home',
  '消息': 'messages',
  '发布': 'publish',
  '订单': 'orders',
  '我的': 'profile',
};

function detectSelected(): number {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1];
  if (current) {
    // Try to infer selected from the route
    const route = (current as Record<string, unknown>).route as string | undefined;
    if (route) {
      // e.g. "pages/index/index" or "pages/messages/index"
      for (let i = 0; i < list.length; i++) {
        if (route.startsWith(list[i]!.pagePath)) return i;
      }
    }
  }
  return selected.value;
}

function getGlobalState(): Record<string, unknown> {
  const app = getApp();
  app.globalData = app.globalData || {};
  app.globalData.customTabBarState = app.globalData.customTabBarState || {
    selected: 0,
    hidden: false,
    unreadMessages: 0,
    instances: [],
  };
  return app.globalData.customTabBarState;
}

// Expose setData to match WeChat custom-tab-bar API so utils/tabBar.ts can sync
const instance = {
  setData(data: Record<string, unknown>): void {
    if (typeof data.selected === 'number') selected.value = data.selected;
    if (typeof data.hidden === 'boolean') hidden.value = data.hidden;
    if (typeof data.unreadMessages === 'number') unreadMessages.value = data.unreadMessages;
  },
};

onMounted(() => {
  const state = getGlobalState();
  const instances = state.instances as Array<{ setData: (data: Record<string, unknown>) => void }>;
  if (!instances.includes(instance)) {
    instances.push(instance);
  }
  selected.value = (state.selected as number) ?? detectSelected();
  hidden.value = (state.hidden as boolean) ?? false;
  unreadMessages.value = (state.unreadMessages as number) ?? 0;
});

onBeforeUnmount(() => {
  const state = getGlobalState();
  const instances = state.instances as Array<{ setData: (data: Record<string, unknown>) => void }>;
  state.instances = instances.filter((inst) => inst !== instance);
});

function switchTab(index: number, path: string, key: string): void {
  if (AUTH_REQUIRED.has(key)) {
    const app = getApp();
    if (!app?.globalData?.checkIsLoggedIn?.()) {
      uni.showToast({ title: '请先登录', icon: 'none', duration: 1800 });
      uni.redirectTo({
        url: `/pages/auth/login?redirect=${encodeURIComponent(path)}`,
      });
      return;
    }
  }

  selected.value = index;

  // Sync to global state so other instances stay in sync
  const state = getGlobalState();
  state.selected = index;
  const instances = state.instances as Array<{ setData: (data: Record<string, unknown>) => void }>;
  instances.forEach((inst) => {
    if (inst !== instance) inst.setData({ selected: index });
  });

  uni.switchTab({ url: path });
}
</script>

<style scoped>
.tab-shell {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 999;
  height: calc(160rpx + env(safe-area-inset-bottom, 0px));
  pointer-events: none;
}

.tab-shadow {
  position: absolute;
  right: 24rpx;
  bottom: calc(16rpx + env(safe-area-inset-bottom, 0px));
  left: 24rpx;
  z-index: 1;
  height: 112rpx;
  background: #fdfbf6;
  border-radius: 30rpx;
  box-shadow: 0 12rpx 28rpx rgba(28, 28, 28, 0.14);
}

.tab-bar {
  position: absolute;
  right: 24rpx;
  bottom: calc(16rpx + env(safe-area-inset-bottom, 0px));
  left: 24rpx;
  z-index: 2;
  display: flex;
  height: 112rpx;
  overflow: hidden;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 30rpx;
  pointer-events: auto;
}

.tab-item {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #736b61;
  cursor: pointer;
}

.tab-item--active {
  color: #00873c;
  background: #e8f3ec;
}

.tab-icon {
  position: relative;
  width: 42rpx;
  height: 42rpx;
  margin-bottom: 6rpx;
  color: inherit;
}

.tab-label {
  font-size: 22rpx;
  font-weight: 600;
  line-height: 26rpx;
  color: inherit;
}

.tab-badge {
  position: absolute;
  top: -4rpx;
  right: -12rpx;
  min-width: 28rpx;
  height: 28rpx;
  line-height: 28rpx;
  padding: 0 6rpx;
  background: #d75644;
  color: #fff;
  font-size: 18rpx;
  font-weight: 700;
  border-radius: 14rpx;
  text-align: center;
  z-index: 10;
}

/* CSS icons — identical to custom-tab-bar/index.wxss */

.tab-icon__part {
  position: absolute;
  box-sizing: border-box;
  border-color: currentColor;
}

.tab-icon--home .tab-icon__part--a {
  top: 7rpx;
  left: 9rpx;
  width: 25rpx;
  height: 25rpx;
  border-top: 6rpx solid currentColor;
  border-left: 6rpx solid currentColor;
  transform: rotate(45deg);
}

.tab-icon--home .tab-icon__part--b {
  right: 8rpx;
  bottom: 5rpx;
  left: 8rpx;
  height: 24rpx;
  border: 6rpx solid currentColor;
  border-top: 0;
  border-radius: 3rpx;
}

.tab-icon--messages .tab-icon__part--a {
  top: 8rpx;
  right: 4rpx;
  bottom: 8rpx;
  left: 4rpx;
  border: 5rpx solid currentColor;
  border-radius: 5rpx;
}

.tab-icon--messages .tab-icon__part--b {
  top: 16rpx;
  left: 11rpx;
  width: 20rpx;
  height: 16rpx;
  border-left: 5rpx solid currentColor;
  border-bottom: 5rpx solid currentColor;
  transform: rotate(-45deg);
}

.tab-icon--publish .tab-icon__part--a {
  top: 5rpx;
  right: 5rpx;
  bottom: 5rpx;
  left: 5rpx;
  border: 5rpx solid currentColor;
  border-radius: 5rpx;
}

.tab-icon--publish .tab-icon__part--b {
  top: 11rpx;
  left: 19rpx;
  width: 5rpx;
  height: 20rpx;
  background: currentColor;
  border-radius: 999rpx;
}

.tab-icon--publish .tab-icon__part--c {
  top: 19rpx;
  left: 11rpx;
  width: 20rpx;
  height: 5rpx;
  background: currentColor;
  border-radius: 999rpx;
}

.tab-icon--orders .tab-icon__part--a {
  top: 5rpx;
  right: 8rpx;
  bottom: 5rpx;
  left: 8rpx;
  border: 5rpx solid currentColor;
  border-radius: 4rpx;
}

.tab-icon--orders .tab-icon__part--b {
  top: 15rpx;
  right: 15rpx;
  left: 15rpx;
  height: 5rpx;
  background: currentColor;
  box-shadow: 0 10rpx 0 currentColor;
}

.tab-icon--profile .tab-icon__part--a {
  top: 5rpx;
  left: 13rpx;
  width: 16rpx;
  height: 16rpx;
  border: 5rpx solid currentColor;
  border-radius: 50%;
}

.tab-icon--profile .tab-icon__part--b {
  right: 8rpx;
  bottom: 4rpx;
  left: 8rpx;
  height: 19rpx;
  border: 5rpx solid currentColor;
  border-bottom: 0;
  border-radius: 24rpx 24rpx 0 0;
}
</style>
