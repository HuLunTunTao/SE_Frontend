<template>
  <page-shell title="系统通知" subtitle="商品审核等平台通知">
    <empty-state
      v-if="notifications.length === 0"
      title="暂无系统通知"
      description="商品审核结果等平台通知会显示在这里。"
    />

    <view v-else class="notif-list">
      <view
        v-for="notif in notifications"
        :key="notif.notification_id"
        class="paper-panel notif-row"
        @click="handleRowClick(notif)"
      >
        <view class="notif-row__head">
          <status-tag :label="eventLabel(notif.event)" :tone="eventTone(notif.event)" />
          <text class="notif-row__time">{{ formatNotifTime(notif.created_at) }}</text>
        </view>
        <text class="notif-row__content">{{ notif.content }}</text>
      </view>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import StatusTag from '@/components/status-tag.vue';
import EmptyState from '@/components/empty-state.vue';
import { ensureLoggedIn } from '@/services/authGuard';
import { notificationApi } from '@/services/api';
import { navigate } from '@/services/router';
import { usePullDownRefresh } from '@/utils/usePullDownRefresh';
import type { NotificationItem } from '@/types/models';

const notifications = ref<NotificationItem[]>([]);

const eventLabel = (event: string): string => {
  if (event === 'item_approved') return '审核通过';
  if (event === 'item_rejected') return '审核未通过';
  if (event === 'item_off_shelf') return '已下架';
  return '通知';
};

const eventTone = (event: string): 'default' | 'warning' | 'success' | 'danger' => {
  if (event === 'item_approved') return 'success';
  if (event === 'item_rejected' || event === 'item_off_shelf') return 'danger';
  return 'default';
};

const handleRowClick = (notif: NotificationItem): void => {
  // 有关联商品时跳到卖家商品详情,方便查看/修改;无关联则不跳转。
  if (notif.item_id !== null) {
    navigate(`/pages/seller/edit?id=${encodeURIComponent(String(notif.item_id))}`);
  }
};

const formatNotifTime = (timestamp: number): string => {
  const elapsedSeconds = Math.max(0, Math.floor(Date.now() / 1000) - timestamp);
  if (elapsedSeconds < 3600) return '刚刚';
  if (elapsedSeconds < 86400) return `${Math.floor(elapsedSeconds / 3600)} 小时前`;
  if (elapsedSeconds < 86400 * 30) return `${Math.floor(elapsedSeconds / 86400)} 天前`;
  return `${Math.floor(elapsedSeconds / (86400 * 30))} 个月前`;
};

const fetchNotifications = async (): Promise<void> => {
  const response = await notificationApi.list();
  notifications.value = response.data.list;
};

usePullDownRefresh(() => fetchNotifications());

onMounted(() => {
  if (!ensureLoggedIn(undefined, { replace: true })) return;
  void (async (): Promise<void> => {
    await fetchNotifications();
    // 进入通知页即视为全部已读,清空未读红点。失败不影响列表展示。
    try {
      await notificationApi.markAllRead();
    } catch {
      // ignore
    }
  })();
});
</script>

<style scoped>
.notif-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  padding-bottom: 24rpx;
}

.notif-row {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  cursor: pointer;
}

.notif-row__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.notif-row__time {
  color: #736b61;
  font-size: 22rpx;
}

.notif-row__content {
  color: #1c1c1c;
  font-size: 28rpx;
  line-height: 1.5;
}
</style>
