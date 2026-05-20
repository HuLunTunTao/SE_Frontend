<template>
  <app-shell title="设置" subtitle="个人、交易与账号入口" show-back>
    <view v-for="group in groups" :key="group.title" class="card">
      <text class="section-title">{{ group.title }}</text>
      <view class="settings-list">
        <button
          v-for="item in group.items"
          :key="item.path"
          class="settings-list__item"
          @click="handleGo(item.path)"
        >
          <text>{{ item.label }}</text>
          <text class="settings-list__arrow">></text>
        </button>
      </view>
    </view>

    <button class="button logout-button" @click="handleLogout">退出登录</button>
  </app-shell>
</template>

<script setup lang="ts">
import AppShell from '@/components/app-shell.vue';
import { clearUserSession, showToast } from '@/store/app';

type SettingsGroup = {
  title: string;
  items: {
    label: string;
    path: string;
  }[];
};

const groups: SettingsGroup[] = [
  {
    title: '个人',
    items: [
      { label: '个人资料', path: '/pages/profile/personal' },
      { label: '地址管理', path: '/pages/profile/address' },
      { label: '账号与安全', path: '/pages/profile/security' },
    ],
  },
  {
    title: '交易',
    items: [
      { label: '支付方式', path: '/pages/profile/payment' },
      { label: '收款方式', path: '/pages/profile/payout' },
    ],
  },
  {
    title: '关于',
    items: [{ label: '关于我们', path: '/pages/profile/about' }],
  },
];

const handleGo = (path: string): void => {
  void uni.navigateTo({ url: path });
};

const handleLogout = (): void => {
  clearUserSession();
  showToast('已退出登录');
  void uni.reLaunch({ url: '/pages/auth/login' });
};
</script>

<style scoped lang="scss">
.settings-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-top: 18rpx;
}

.settings-list__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 88rpx;
  padding: 0 4rpx;
  margin: 0;
  font-size: 28rpx;
  color: #111827;
  background: transparent;
  border: 0;
  border-bottom: 2rpx solid #f1f5f9;
  border-radius: 0;
}

.settings-list__arrow {
  color: #94a3b8;
}

.logout-button {
  width: 100%;
  color: #b91c1c;
  border-color: #fecaca;
}
</style>
