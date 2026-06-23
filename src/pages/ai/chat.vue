<template>
  <view class="ai-chat-page">
    <!-- 顶栏 -->
    <view class="chat-header">
      <view class="back-btn" @click="goBack">
        <text class="back-icon">←</text>
      </view>
      <text class="header-title">{{ convTitle }}</text>
      <view class="header-right" @click="goHistory">
        <text class="history-icon">☰</text>
      </view>
    </view>

    <!-- 消息列表 -->
    <scroll-view
      class="msg-list"
      scroll-y
      :scroll-top="scrollTop"
      @scrolltoupper="loadMore"
    >
      <view v-if="loadingMore" class="loading-hint">
        <text>加载中…</text>
      </view>

      <view v-for="msg in messages" :key="msg.id" class="msg-wrapper">
        <!-- 用户消息 -->
        <view v-if="msg.role === 'user'" class="msg-row msg-mine">
          <view class="msg-bubble msg-bubble-mine">
            <text class="msg-text">{{ msg.content_markdown }}</text>
          </view>
        </view>

        <!-- AI 消息 -->
        <view v-else class="msg-row msg-ai">
          <view class="msg-bubble msg-bubble-ai">
            <text v-if="msg.status === 'pending'" class="msg-text msg-pending">思考中…</text>
            <text v-else-if="msg.status === 'failed'" class="msg-text msg-error">回复失败，请重试</text>
            <MarkdownMessage
              v-else
              :content="msg.content_markdown"
              :streaming="streamingMessageId === msg.id"
            />
          </view>
          <!-- 商品卡片：本轮流式结束（streamingMessageId 不再指向本条）后才显示，
               避免 AI 文本还在逐字输出时商品卡片就提前弹出。历史消息的
               streamingMessageId 为 null，自然满足条件，不受影响。 -->
          <scroll-view
            v-if="msg.item_cards && msg.item_cards.length > 0 && streamingMessageId !== msg.id"
            class="item-cards-scroll"
            scroll-x
            :show-scrollbar="false"
          >
            <view class="item-cards-row">
              <view
                v-for="card in msg.item_cards"
                :key="card.item_id"
                class="item-card"
                @click="goItemDetail(card.item_id)"
              >
                <image
                  v-if="card.cover_image"
                  :src="card.cover_image"
                  class="card-cover"
                  mode="aspectFill"
                />
                <view class="card-info">
                  <text class="card-name">{{ card.name }}</text>
                  <text class="card-price">¥{{ card.price }}</text>
                </view>
              </view>
            </view>
          </scroll-view>
        </view>
      </view>

      <view v-if="messages.length === 0 && !loading" class="empty-hint">
        <text>开始和 AI 对话吧</text>
      </view>
    </scroll-view>

    <!-- 输入栏 -->
    <view class="input-bar">
      <input
        class="msg-input"
        v-model="inputText"
        placeholder="输入你的问题…"
        :disabled="sending"
        @confirm="send"
      />
      <view
        class="send-btn"
        :class="{ 'send-disabled': sending || !inputText.trim() }"
        @click="send"
      >
        <text>发送</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { onHide, onUnload } from '@dcloudio/uni-app';
import { aiApi } from '@/services/real/ai';
import { requestAiStream } from '@/services/ai-stream';
import { navigate, ROUTES } from '@/services/router';
import type { AiMessageItem } from '@/types/models';
import MarkdownMessage from '@/components/ai/MarkdownMessage.vue';
import { resolveErrorMessage } from '@/utils/errorMessage';

const conversationId = ref<number>(0);
const convTitle = ref('问AI');
const messages = ref<AiMessageItem[]>([]);
const inputText = ref('');
const sending = ref(false);
const loading = ref(true);
const loadingMore = ref(false);
const scrollTop = ref(0);
// 当前正在流式输出的 assistant 消息 id；非流式期间或流式结束后置为 null。
const streamingMessageId = ref<number | null>(null);
let latestMessageId = 0;

function genRequestKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function ensureConversation() {
  if (conversationId.value > 0) return;
  try {
    const res = await aiApi.createConversation();
    conversationId.value = res.data.id;
  } catch (error) {
    uni.showToast({ title: resolveErrorMessage(error, { default: '创建会话失败' }), icon: 'none' });
  }
}

async function loadMessages() {
  if (conversationId.value === 0) return;
  try {
    const res = await aiApi.listMessages(conversationId.value, 1, 50);
    // 后端 ai-conversation.service.ts 已按 createdAt asc 返回（旧→新),
    // 直接赋值即可；此前误用 .reverse() 导致历史消息顺序颠倒。
    messages.value = res.data.list;
    if (messages.value.length > 0) {
      latestMessageId = Math.max(...messages.value.map((m) => m.id));
    }
    scrollToBottom();
  } catch (error) {
    uni.showToast({ title: resolveErrorMessage(error, { default: '加载消息失败' }), icon: 'none' });
  }
}

async function loadMore() {
  if (loadingMore.value || conversationId.value === 0) return;
  loadingMore.value = true;
  // 简单实现：消息不多时无需真正分页
  loadingMore.value = false;
}

async function send() {
  const text = inputText.value.trim();
  if (!text || sending.value) return;

  await ensureConversation();
  if (conversationId.value === 0) return;

  sending.value = true;
  inputText.value = '';

  // 乐观展示用户消息
  const tempUserMsg: AiMessageItem = {
    id: -Date.now(),
    role: 'user',
    content_markdown: text,
    status: 'completed',
    created_at: Math.floor(Date.now() / 1000),
  };
  messages.value.push(tempUserMsg);

  // 乐观展示 AI 占位
  const tempAiMsg: AiMessageItem = {
    id: -Date.now() - 1,
    role: 'assistant',
    content_markdown: '',
    status: 'pending',
    created_at: Math.floor(Date.now() / 1000),
  };
  messages.value.push(tempAiMsg);
  // 标记此条 assistant 消息正在流式接收，使 MarkdownMessage 启用节流渲染
  streamingMessageId.value = tempAiMsg.id;
  scrollToBottom();

  try {
    await sendWithStream(text, tempAiMsg);
  } catch {
    // 流式失败，进入非流式降级前先关闭流式标记
    streamingMessageId.value = null;
    try {
      const res = await aiApi.sendMessage(conversationId.value, text, genRequestKey());
      const result = res.data;
      replaceAiMessage(tempAiMsg.id, {
        id: result.assistant_message.message_id,
        content_markdown: result.assistant_message.content_markdown,
        status: result.assistant_message.status === 'completed' ? 'completed' : 'failed',
        item_cards: result.assistant_message.item_cards || [],
      });
    } catch {
      replaceAiMessage(tempAiMsg.id, { status: 'failed' });
    }
  } finally {
    sending.value = false;
    // 安全网：无论走流式还是降级，离开 send() 时都不应仍标记为 streaming
    streamingMessageId.value = null;
    scrollToBottom();
  }
}

function replaceAiMessage(oldId: number, patch: Partial<AiMessageItem>): void {
  const idx = messages.value.findIndex((m) => m.id === oldId);
  if (idx !== -1) {
    messages.value[idx] = { ...messages.value[idx], ...patch } as AiMessageItem;
  }
}

function sendWithStream(text: string, tempAiMsg: AiMessageItem): Promise<void> {
  return new Promise((resolve, reject) => {
    let streamDone = false;

    requestAiStream(
      conversationId.value,
      text,
      genRequestKey(),
      {
        onContentDelta(e) {
          const idx = messages.value.findIndex((m) => m.id === tempAiMsg.id);
          if (idx !== -1) {
            const current = messages.value[idx];
            if (current) {
              messages.value[idx] = {
                ...current,
                content_markdown: (current.content_markdown ?? '') + e.delta,
                status: 'completed' as const,
              };
            }
          }
        },
        onItemCards(e) {
          replaceAiMessage(tempAiMsg.id, {
            item_cards: e.items.map((it) => ({
              item_id: it.item_id,
              name: it.name,
              price: it.price,
              cover_image: it.cover_image ?? null,
            })),
          });
        },
        onDone(e) {
          streamDone = true;
          replaceAiMessage(tempAiMsg.id, {
            content_markdown: e.content_markdown,
            status: e.status === 'completed' ? 'completed' : 'failed' as const,
          });
          resolve();
        },
        onError() {
          if (!streamDone) reject(new Error('stream error'));
        },
        onFallback() {
          if (!streamDone) reject(new Error('fallback'));
        },
      },
    );
  });
}

function scrollToBottom() {
  scrollTop.value = 99999;
}

function goBack() {
  navigate(ROUTES.home, { mode: 'tab' });
}

function goHistory() {
  navigate(ROUTES.aiHistory, { mode: 'push' });
}

function goItemDetail(itemId: number) {
  navigate(`${ROUTES.itemDetail}?id=${itemId}`, { mode: 'push' });
}

onMounted(async () => {
  // 从历史页进入时携带 conversation_id
  const pages = getCurrentPages();
  const page = pages[pages.length - 1];
  const query = (page as { options?: Record<string, string> }).options ?? {};
  const convIdFromQuery = Number(query['conversation_id']);

  if (convIdFromQuery > 0) {
    conversationId.value = convIdFromQuery;
    aiApi.getConversation(convIdFromQuery).then(r => { convTitle.value = r.data.title || '问AI' }).catch(() => {});
    await loadMessages();
  }
  loading.value = false;
});

onHide(() => { /* 保持状态 */ });
onUnload(() => { /* 清理 */ });
</script>

<style scoped>
.ai-chat-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #FDFBF6;
  overflow-x: hidden;
  width: 100vw;
  max-width: 100%;
}

.chat-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: #fdfbf6;
  border-bottom: 1px solid #e5e0d6;
}

.back-btn { padding-right: 12px; }
.back-icon { font-size: 20px; color: #736B61; }
.header-title { flex: 1; font-size: 16px; font-weight: 600; color: #2C2416; }
.header-right { padding-left: 12px; }
.history-icon { font-size: 18px; color: #736B61; }

.msg-list {
  flex: 1;
  width: 100%;
  min-width: 0;
  padding: 12px 16px;
  box-sizing: border-box;
  overflow-y: auto;
}

.loading-hint { text-align: center; padding: 8px; color: #9B8E7F; font-size: 12px; }

.msg-wrapper {
  width: 100%;
  min-width: 0;
  margin-bottom: 16px;
  box-sizing: border-box;
}

.msg-row {
  display: flex;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
.msg-mine { justify-content: flex-end; }
.msg-ai { flex-direction: column; }

.msg-bubble {
  max-width: 80%;
  min-width: 0;
  padding: 10px 14px;
  box-sizing: border-box;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.5;
  overflow: hidden;
  word-wrap: break-word;
  word-break: break-all;
  overflow-wrap: break-word;
}

.msg-bubble-mine {
  background: #00873c;
  color: #fff;
  border-radius: 4px;
  align-self: flex-end;
}

.msg-bubble-ai {
  background: #fdfbf6;
  color: #1c1c1c;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  align-self: flex-start;
}

.msg-text {
  white-space: pre-wrap;
  word-break: break-all;
  overflow-wrap: break-word;
  max-width: 100%;
}

.msg-pending { color: #9B8E7F; font-style: italic; }
.msg-error { color: #D75644; }

.item-cards-scroll { margin-top: 10px; white-space: nowrap; }
.item-cards-row { display: flex; flex-direction: row; gap: 10px; padding-bottom: 2px; }
.item-card {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 160px;
  background: #fdfbf6;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
}
.card-cover { width: 160px; height: 120px; background: #f3f1e8; }
.card-info { padding: 10px 12px; }
.card-name { font-size: 13px; color: #1c1c1c; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; line-height: 1.4; }
.card-price { font-size: 15px; color: #00873c; font-weight: 600; margin-top: 4px; }

.empty-hint { text-align: center; padding: 40px; color: #9B8E7F; font-size: 14px; }

.input-bar {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  background: #fdfbf6;
  border-top: 1px solid #e5e0d6;
  gap: 8px;
}

.msg-input {
  flex: 1;
  height: 36px;
  padding: 0 12px;
  background: #f3f1e8;
  border-radius: 4px;
  font-size: 14px;
  border: none;
}

.send-btn {
  padding: 8px 16px;
  background: #00873C;
  color: #fff;
  border-radius: 4px;
  font-size: 13px;
}

.send-disabled {
  background: #c4bfb5;
  color: #fff;
}
</style>
