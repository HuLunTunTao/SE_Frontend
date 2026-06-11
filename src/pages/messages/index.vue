<template>
  <page-shell title="消息" subtitle="交易会话与系统通知" is-tab-page>
    <empty-state v-if="!isLoading && conversations.length === 0" title="暂无消息" description="交易消息和系统通知会显示在这里" />

    <view v-else class="conv-list">
      <view
        v-for="conv in conversations"
        :key="conv.conversation_id"
        class="conv-card paper-panel"
        @click="goToChat(conv)"
      >
        <image
          v-if="conv.item"
          class="conv-item-cover"
          :src="conv.item.cover_image || '/static/default-avatar.png'"
          mode="aspectFill"
        />
        <image
          v-else
          class="conv-avatar"
          :src="conv.peer.avatar || '/static/default-avatar.png'"
          mode="aspectFill"
        />
        <view class="conv-body">
          <view class="conv-top">
            <text class="conv-name">{{ conv.peer.nickname }}</text>
            <text class="conv-time">{{ formatTime(conv.last_message_at) }}</text>
          </view>
          <view class="conv-bottom">
            <text class="conv-preview">{{ previewText(conv.last_message) }}</text>
            <view v-if="conv.unread_count > 0" class="conv-badge">{{ conv.unread_count > 99 ? '99+' : conv.unread_count }}</view>
          </view>
        </view>
      </view>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { onHide, onShow, onUnload } from '@dcloudio/uni-app';
import { onMounted, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import EmptyState from '@/components/empty-state.vue';
import { ensureLoggedIn } from '@/services/authGuard';
import { navigate } from '@/services/router';
import { setCustomTabBarSelected } from '@/utils/tabBar';
import { conversationApi } from '@/services/api';
import type { ConversationSummary } from '@/types/models';

const conversations = ref<ConversationSummary[]>([]);
const isLoading = ref(true);
let pollTimer: ReturnType<typeof setInterval> | null = null;

onShow(() => {
  setCustomTabBarSelected(1);
});

onMounted(() => {
  if (!ensureLoggedIn(undefined, { replace: true })) return;
  void fetchConversations();
  pollTimer = setInterval(() => {
    void fetchConversations();
  }, 3000);
});

onHide(() => {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
});

onUnload(() => {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
});

async function fetchConversations(): Promise<void> {
  try {
    const res = await conversationApi.listConversations();
    conversations.value = res.data.list;
  } catch {
    // silently ignore poll errors
  } finally {
    isLoading.value = false;
  }
}

function goToChat(conv: ConversationSummary): void {
  const peer = encodeURIComponent(JSON.stringify(conv.peer));
  const item = conv.item ? encodeURIComponent(JSON.stringify(conv.item)) : '';
  navigate(`/pages/messages/chat?conversation_id=${conv.conversation_id}&peer=${peer}&item=${item}`);
}

function previewText(msg: ConversationSummary['last_message']): string {
  if (!msg) return '';
  if (msg.kind === 'system') return `[系统] ${msg.content ?? ''}`;
  if (msg.kind === 'image') return '[图片]';
  const text = msg.content ?? '';
  return text.length > 30 ? text.slice(0, 30) + '…' : text;
}

function formatTime(ts: number): string {
  const d = new Date(ts * 1000);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = today.getTime() - msgDay.getTime();

  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (diff === 0) return `${hh}:${mm}`;
  if (diff === 86400000) return '昨天';
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
</script>

<style scoped>
.conv-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 16rpx 0;
}
.conv-card {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 24rpx;
  cursor: pointer;
}
.conv-avatar {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  flex-shrink: 0;
  background: #e5e0d6;
}
.conv-item-cover {
  width: 96rpx;
  height: 96rpx;
  border-radius: 8rpx;
  flex-shrink: 0;
  background: #e5e0d6;
}
.conv-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
.conv-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.conv-name {
  font-size: 30rpx;
  font-weight: 500;
  color: #3d3929;
}
.conv-time {
  font-size: 22rpx;
  color: #999;
  flex-shrink: 0;
}
.conv-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.conv-preview {
  font-size: 26rpx;
  color: #999;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}
.conv-badge {
  min-width: 36rpx;
  height: 36rpx;
  line-height: 36rpx;
  padding: 0 8rpx;
  background: #d75644;
  color: #fff;
  font-size: 22rpx;
  border-radius: 18rpx;
  text-align: center;
  flex-shrink: 0;
}
</style>
