<template>
  <view class="admin-shell">
    <view class="admin-shell__topbar">
      <view class="admin-shell__brand">
        <text class="admin-shell__sys-name">农大二手管理台</text>
        <text class="admin-shell__page-title">{{ title }}</text>
      </view>
      <view class="admin-shell__topbar-right">
        <text v-if="admin" class="admin-shell__admin-name">{{ admin.username }}</text>
        <text class="admin-shell__logout" @click="handleLogout">退出</text>
      </view>
    </view>
    <view class="admin-shell__body">
      <slot />
    </view>
    <view class="admin-shell__nav">
      <view
        v-for="item in navItems"
        :key="item.key"
        class="admin-shell__nav-item"
        :class="{ 'admin-shell__nav-item--active': activeNav === item.key }"
        @click="navigateTo(item.key)"
      >
        <text class="admin-shell__nav-icon">{{ item.icon }}</text>
        <text class="admin-shell__nav-label">{{ item.label }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { replace } from '@/services/router';
import { clearAdminSession, showToast, useAppStore } from '@/store/app';

defineProps<{
  title: string;
}>();

const store = useAppStore();
const admin = ref(store.admin);
const activeNav = ref('dashboard');

interface NavItem {
  key: string;
  icon: string;
  label: string;
  path: string;
}

const navItems: NavItem[] = [
  { key: 'dashboard', icon: '📋', label: '待办', path: '/pages/admin/dashboard' },
  { key: 'items', icon: '📦', label: '商品', path: '/pages/admin/items/index' },
  { key: 'users', icon: '👤', label: '用户', path: '/pages/admin/users/index' },
  { key: 'cases', icon: '⚖️', label: '案件', path: '/pages/admin/cases/index' },
  { key: 'audit', icon: '📜', label: '审计', path: '/pages/admin/logs/index' },
];

const navigateTo = (key: string): void => {
  const item = navItems.find((n) => n.key === key);
  if (item && replace(item.path)) {
    activeNav.value = key;
  }
};

const handleLogout = (): void => {
  clearAdminSession();
  showToast('管理员已退出');
  replace('/pages/admin/login');
};
</script>

<style scoped>
.admin-shell {
  min-height: 100vh;
  background: #f3f1e8;
  display: flex;
  flex-direction: column;
  padding-bottom: 56px;
}

.admin-shell__topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #fdfbf6;
  border-bottom: 1px solid #e5e0d6;
  position: sticky;
  top: 0;
  z-index: 10;
}

.admin-shell__brand {
  display: flex;
  flex-direction: column;
}

.admin-shell__sys-name {
  font-size: 13px;
  font-weight: 600;
  color: #00873c;
  font-family:
    Songti SC,
    STSong,
    serif;
}

.admin-shell__page-title {
  font-size: 11px;
  color: #736b61;
}

.admin-shell__topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.admin-shell__admin-name {
  font-size: 13px;
  color: #3b352e;
}

.admin-shell__logout {
  font-size: 12px;
  color: #b3261e;
  padding: 4px 8px;
}

.admin-shell__body {
  flex: 1;
  padding: 12px 12px 0;
}

.admin-shell__nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  background: #fdfbf6;
  border-top: 1px solid #e5e0d6;
  padding: 4px 0 env(safe-area-inset-bottom);
  z-index: 10;
}

.admin-shell__nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px 4px;
  gap: 2px;
}

.admin-shell__nav-item--active {
  color: #00873c;
}

.admin-shell__nav-icon {
  font-size: 18px;
}

.admin-shell__nav-label {
  font-size: 11px;
  color: #736b61;
}

.admin-shell__nav-item--active .admin-shell__nav-label {
  color: #00873c;
  font-weight: 600;
}
</style>
