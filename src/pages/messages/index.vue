<template>
  <page-shell title="消息" subtitle="交易会话与系统通知" is-tab-page>
    <scroll-view
      class="conv-scroll"
      scroll-y
      refresher-enabled
      :refresher-triggered="isRefreshing"
      @refresherrefresh="onRefresh"
      @scrolltolower="loadMore"
    >
      <view class="conv-list">
        <!-- 系统通知固定入口（始终展示）-->
        <view class="conv-card paper-panel" @click="goToNotifications">
          <view class="conv-sys-icon">🔔</view>
          <view class="conv-body">
            <view class="conv-top">
              <text class="conv-name">系统通知</text>
            </view>
            <view class="conv-bottom">
              <text class="conv-preview">商品审核等平台通知</text>
              <view v-if="notifUnread > 0" class="conv-badge">{{
                notifUnread > 99 ? '99+' : notifUnread
              }}</view>
            </view>
          </view>
        </view>

        <view v-if="!isLoading && loadError" class="conv-end">{{ loadError }}</view>
        <view v-else-if="!isLoading && conversations.length === 0" class="conv-end"
          >暂无会话消息</view
        >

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
              <view v-if="conv.unread_count > 0" class="conv-badge">{{
                conv.unread_count > 99 ? '99+' : conv.unread_count
              }}</view>
            </view>
          </view>
        </view>

        <view v-if="loadingMore" class="conv-loading">加载中…</view>
        <view v-else-if="!hasMore && conversations.length > 0" class="conv-end"
          >— 没有更多了 —</view
        >
      </view>
    </scroll-view>
  </page-shell>
</template>

<script setup lang="ts">
import { onHide, onShow, onUnload } from '@dcloudio/uni-app';
import { onMounted, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import { ensureLoggedIn } from '@/services/authGuard';
import { navigate } from '@/services/router';
import { setCustomTabBarSelected, setCustomTabBarUnreadMessages } from '@/utils/tabBar';
import { conversationApi, notificationApi } from '@/services/api';
import { onWs, offWs, isWsConnected, ensureWsConnected } from '@/services/socket';
import type { ConversationSummary } from '@/types/models';

const conversations = ref<ConversationSummary[]>([]);
const notifUnread = ref(0);
const isRefreshing = ref(false);
const isLoading = ref(true);
const loadError = ref('');
const loadingMore = ref(false);
const page = ref(1);
const hasMore = ref(true);
let pollTimer: ReturnType<typeof setInterval> | null = null;

// WS 事件处理(注册到全局 socket;Set 去重,重复 onShow 不会重复订阅)。
const handleWsMessage = (): void => {
  void fetchConversations(false);
};
const handleWsNotification = (): void => {
  void fetchNotifUnread();
};
const handleWsConnected = (): void => {
  // (重)连成功补拉一次,防止断线期间漏事件。
  void fetchConversations(true);
  void fetchNotifUnread();
};

function subscribeWs(): void {
  onWs('message', handleWsMessage);
  onWs('notification', handleWsNotification);
  onWs('connected', handleWsConnected);
}
function unsubscribeWs(): void {
  offWs('message', handleWsMessage);
  offWs('notification', handleWsNotification);
  offWs('connected', handleWsConnected);
}

// 轮询兜底:仅当 WS 未连接时才拉取(WS 正常时不空拉)。
function pollFallback(): void {
  if (isWsConnected()) return;
  void fetchConversations(false);
  void fetchNotifUnread();
}

onShow(() => {
  setCustomTabBarSelected(1);
  if (!ensureLoggedIn(undefined, { replace: true })) return;
  ensureWsConnected();
  subscribeWs();
  // 进入页立即拉一次最新数据;之后实时靠 WS,轮询仅兜底。
  void fetchConversations(true);
  void fetchNotifUnread();
  if (pollTimer === null) {
    pollTimer = setInterval(pollFallback, 3000);
  }
});

onMounted(() => {
  if (!ensureLoggedIn(undefined, { replace: true })) return;
  // onShow 在 onMounted 之后立即触发，这里不需要重复拉取
  if (pollTimer === null) {
    pollTimer = setInterval(pollFallback, 3000);
  }
});

onHide(() => {
  unsubscribeWs();
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
});

onUnload(() => {
  unsubscribeWs();
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
});

function syncUnreadToTabBar(): void {
  const convTotal = conversations.value.reduce((sum, c) => sum + (c.unread_count ?? 0), 0);
  setCustomTabBarUnreadMessages(convTotal + notifUnread.value);
}

async function fetchNotifUnread(): Promise<void> {
  try {
    const res = await notificationApi.getUnreadCount();
    notifUnread.value = res.data.unread_count;
    syncUnreadToTabBar();
  } catch {
    // 通知未读数获取失败不影响会话列表
  }
}

function goToNotifications(): void {
  navigate('/pages/notifications/list');
}

async function onRefresh(): Promise<void> {
  isRefreshing.value = true;
  try {
    await Promise.all([fetchConversations(true), fetchNotifUnread()]);
  } finally {
    isRefreshing.value = false;
  }
}

async function fetchConversations(reset = false): Promise<void> {
  try {
    if (reset) {
      const res = await conversationApi.listConversations(1);
      conversations.value = res.data.list;
      page.value = 1;
      hasMore.value = res.data.pagination.page < res.data.pagination.total_pages;
      loadError.value = '';
    } else {
      // 轮询：始终拉第一页获取最新会话，合并更新
      const res = await conversationApi.listConversations(1);
      const latest = res.data.list;
      const latestMap = new Map(latest.map((c) => [c.conversation_id, c]));
      const existingIds = new Set(conversations.value.map((c) => c.conversation_id));
      // 更新已有会话的预览信息，插入新增会话
      const updated = conversations.value.map((c) => latestMap.get(c.conversation_id) ?? c);
      const newConvs = latest.filter((c) => !existingIds.has(c.conversation_id));
      conversations.value = [...newConvs, ...updated];
      hasMore.value = res.data.pagination.page < res.data.pagination.total_pages;
      loadError.value = '';
    }
    syncUnreadToTabBar();
  } catch (err) {
    // 只在初始加载失败时展示错误；轮询失败保持现有数据
    if (reset) {
      loadError.value = err instanceof Error ? err.message : '加载失败，下拉刷新重试';
    }
  } finally {
    isLoading.value = false;
  }
}

async function loadMore(): Promise<void> {
  if (loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;
  try {
    const nextPage = page.value + 1;
    const res = await conversationApi.listConversations(nextPage);
    conversations.value = [...conversations.value, ...res.data.list];
    page.value = nextPage;
    hasMore.value = res.data.pagination.page < res.data.pagination.total_pages;
  } catch {
    // silently ignore
  } finally {
    loadingMore.value = false;
  }
}

function goToChat(conv: ConversationSummary): void {
  const peer = encodeURIComponent(JSON.stringify(conv.peer));
  const item = conv.item ? encodeURIComponent(JSON.stringify(conv.item)) : '';
  navigate(
    `/pages/messages/chat?conversation_id=${conv.conversation_id}&peer=${peer}&item=${item}`,
  );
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
.conv-scroll {
  flex: 1;
  min-height: 0;
}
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
.conv-sys-icon {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  flex-shrink: 0;
  background: #e8f3ec;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 44rpx;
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
.conv-loading,
.conv-end {
  text-align: center;
  font-size: 24rpx;
  color: #999;
  padding: 24rpx 0;
}
</style>
