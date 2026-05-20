<template>
  <view class="messages-page">
    <view class="messages-header">
      <text class="messages-header__title">消息</text>
      <view class="messages-header__actions">
        <button class="messages-header__button" @click="handleClear">清理</button>
        <button
          class="messages-header__button messages-header__button--strong"
          @click="goTo('/pages/messages/settings')"
        >
          设置
        </button>
      </view>
    </view>

    <view class="messages-search">
      <text class="messages-search__icon">⌕</text>
      <input v-model="keyword" class="messages-search__input" placeholder="搜索通知标题或内容" />
    </view>

    <view v-if="filteredNotifications.length === 0" class="card">
      <empty-state title="暂无通知" description="当前没有可展示的通知消息。" />
    </view>

    <view v-else class="messages-list">
      <view
        v-for="notification in filteredNotifications"
        :key="notification.id"
        class="card notification-card"
      >
        <view class="notification-card__head">
          <view class="notification-card__tag-group">
            <status-tag
              :label="notification.type === 'order' ? '订单通知' : '系统通知'"
              :tone="notification.type === 'order' ? 'warning' : 'default'"
            />
            <status-tag
              :label="notification.status === 'unread' ? '未读' : '已读'"
              :tone="notification.status === 'unread' ? 'success' : 'default'"
            />
          </view>
          <text class="notification-card__time">{{
            formatTimestamp(notification.created_at)
          }}</text>
        </view>
        <text class="notification-card__title">{{ notification.title }}</text>
        <text class="notification-card__content">{{ notification.content }}</text>
      </view>
    </view>

    <app-bottom-tabs active-tab="messages" />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import AppBottomTabs from '@/components/app-bottom-tabs.vue';
import EmptyState from '@/components/empty-state.vue';
import StatusTag from '@/components/status-tag.vue';
import { notificationApi } from '@/services/mockApi';
import { showToast } from '@/store/app';
import type { NotificationItem } from '@/types/models';
import { formatTimestamp } from '@/utils/format';

const keyword = ref('');
const notifications = ref<NotificationItem[]>([]);

const filteredNotifications = computed(() => {
  const normalizedKeyword = keyword.value.trim();
  if (normalizedKeyword.length === 0) {
    return notifications.value;
  }
  return notifications.value.filter((item) => {
    return item.title.includes(normalizedKeyword) || item.content.includes(normalizedKeyword);
  });
});

const fetchNotifications = async (): Promise<void> => {
  const response = await notificationApi.getNotifications();
  notifications.value = response.data.list;
};

const handleClear = async (): Promise<void> => {
  await notificationApi.clearNotifications();
  notifications.value = [];
  showToast('通知已清空');
};

const goTo = (url: string): void => {
  void uni.navigateTo({ url });
};

onMounted(() => {
  void fetchNotifications();
});
</script>

<style scoped lang="scss">
.messages-page {
  min-height: 100vh;
  padding: 28rpx 24rpx 150rpx;
  background:
    radial-gradient(circle at 100% 0, rgba(14, 165, 233, 0.14), transparent 28%),
    linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
}

.messages-header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10rpx 0 20rpx;
  margin-bottom: 18rpx;
  background: rgba(248, 250, 252, 0.92);
  backdrop-filter: blur(18rpx);
}

.messages-header__title {
  font-size: 42rpx;
  font-weight: 800;
  color: #0f172a;
}

.messages-header__actions {
  display: flex;
  gap: 12rpx;
}

.messages-header__button {
  height: 68rpx;
  padding: 0 22rpx;
  margin: 0;
  font-size: 24rpx;
  color: #0f172a;
  background: #ffffff;
  border: 2rpx solid #cbd5e1;
  border-radius: 999rpx;
}

.messages-header__button--strong {
  color: #ffffff;
  background: #0f766e;
  border-color: #0f766e;
}

.messages-search {
  display: flex;
  gap: 14rpx;
  align-items: center;
  height: 88rpx;
  padding: 0 24rpx;
  margin-bottom: 22rpx;
  background: #ffffff;
  border: 2rpx solid #dbeafe;
  border-radius: 999rpx;
  box-shadow: 0 10rpx 28rpx rgba(15, 23, 42, 0.06);
}

.messages-search__icon {
  font-size: 32rpx;
  color: #0f766e;
}

.messages-search__input {
  flex: 1;
  height: 88rpx;
}

.messages-list {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.notification-card {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.notification-card__head {
  display: flex;
  gap: 12rpx;
  align-items: center;
  justify-content: space-between;
}

.notification-card__tag-group {
  display: flex;
  gap: 12rpx;
  align-items: center;
}

.notification-card__time {
  font-size: 22rpx;
  color: #64748b;
}

.notification-card__title {
  font-size: 30rpx;
  font-weight: 700;
  color: #0f172a;
}

.notification-card__content {
  font-size: 25rpx;
  line-height: 1.7;
  color: #475569;
}
</style>
