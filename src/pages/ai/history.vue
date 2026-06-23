<template>
  <view class="ai-history-page">
    <view class="history-header">
      <view class="back-btn" @click="goChat">
        <text class="back-icon">←</text>
      </view>
      <text class="header-title">AI 对话历史</text>
    </view>

    <scroll-view
      class="history-list"
      scroll-y
      refresher-enabled
      :refresher-triggered="isRefreshing"
      @refresherrefresh="onRefresh"
    >
      <view v-if="loading" class="loading-hint">
        <text>加载中…</text>
      </view>

      <view
        v-for="conv in conversations"
        :key="conv.id"
        class="conv-item"
        @click="goConversation(conv.id)"
      >
        <view class="conv-info">
          <text class="conv-title">{{ conv.title || '新对话' }}</text>
          <text class="conv-time">{{ formatTime(conv.last_message_at) }}</text>
        </view>
        <view class="conv-delete" @click.stop="confirmDelete(conv)">
          <text class="delete-icon">🗑</text>
        </view>
      </view>

      <view v-if="!loading && conversations.length === 0" class="empty-hint">
        <text>暂无 AI 对话</text>
        <view class="new-chat-btn" @click="goChat">
          <text>开始新的对话</text>
        </view>
      </view>
    </scroll-view>

    <view class="bottom-bar">
      <view class="new-btn" @click="goChat">
        <text>+ 新对话</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { aiApi } from '@/services/real/ai';
import { navigate, ROUTES } from '@/services/router';
import type { AiConversationSummary } from '@/types/models';
import { resolveErrorMessage } from '@/utils/errorMessage';

const conversations = ref<AiConversationSummary[]>([]);
const loading = ref(true);
const isRefreshing = ref(false);

async function loadList() {
  loading.value = true;
  try {
    const res = await aiApi.listConversations(1, 30);
    conversations.value = res.data.list;
  } catch (error) {
    uni.showToast({ title: resolveErrorMessage(error, { default: '加载失败' }), icon: 'none' });
  } finally {
    loading.value = false;
  }
}

async function onRefresh(): Promise<void> {
  isRefreshing.value = true;
  try {
    await loadList();
  } finally {
    isRefreshing.value = false;
  }
}

async function confirmDelete(conv: AiConversationSummary) {
  const res = await new Promise<boolean>((resolve) => {
    uni.showModal({
      title: '删除对话',
      content: `确定删除"${conv.title || '新对话'}"？`,
      success: (r) => resolve(r.confirm),
      fail: () => resolve(false),
    });
  });
  if (!res) return;

  try {
    await aiApi.deleteConversation(conv.id);
    conversations.value = conversations.value.filter((c) => c.id !== conv.id);
  } catch (error) {
    uni.showToast({ title: resolveErrorMessage(error, { default: '删除失败' }), icon: 'none' });
  }
}

function formatTime(ts: number): string {
  const d = new Date(ts * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function goChat() {
  navigate(ROUTES.aiChat, { mode: 'push' });
}

function goConversation(id: number) {
  navigate(`${ROUTES.aiChat}?conversation_id=${id}`, { mode: 'push' });
}

onMounted(loadList);
</script>

<style scoped>
.ai-history-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f3f1e8;
}

.history-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: #fdfbf6;
  border-bottom: 1px solid #e5e0d6;
}

.back-btn { padding-right: 12px; }
.back-icon { font-size: 20px; color: #736b61; }
.header-title { font-size: 16px; font-weight: 600; color: #1c1c1c; }

.history-list { flex: 1; padding: 12px 16px; padding-bottom: 64px; box-sizing: border-box; }

.loading-hint { text-align: center; padding: 20px; color: #736b61; font-size: 13px; }

.conv-item {
  display: flex;
  align-items: center;
  padding: 14px 12px;
  background: #fdfbf6;
  border-radius: 4px;
  margin-bottom: 8px;
  border: 1px solid #e5e0d6;
  overflow: hidden;
}

.conv-info { flex: 1; min-width: 0; }
.conv-title { font-size: 15px; color: #1c1c1c; display: block; margin-bottom: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.conv-time { font-size: 12px; color: #736b61; }

.conv-delete { padding: 4px 8px; }
.delete-icon { font-size: 16px; }

.empty-hint {
  text-align: center;
  padding: 60px 0;
  color: #736b61;
  font-size: 14px;
}

.new-chat-btn {
  margin-top: 16px;
  padding: 8px 24px;
  background: #00873c;
  color: #fff;
  border-radius: 4px;
  font-size: 14px;
  display: inline-block;
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 12px 16px;
  background: #fdfbf6;
  border-top: 1px solid #e5e0d6;
}

.new-btn {
  text-align: center;
  padding: 10px;
  background: #00873c;
  color: #fff;
  border-radius: 4px;
  font-size: 14px;
}
</style>
