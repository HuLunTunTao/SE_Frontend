<template>
  <view class="chat-page">
    <!-- 顶栏 -->
    <view class="chat-header">
      <view class="chat-header__back" @click="goBack">← 返回</view>
      <text class="chat-header__title">{{ peerName }}</text>
      <view class="chat-header__spacer" />
    </view>

    <!-- 关联商品卡片 -->
    <view v-if="convItem" class="chat-item-card" @click="goToItem(convItem.item_id)">
      <image
        class="chat-item-card__cover"
        :src="convItem.cover_image || '/static/default-avatar.png'"
        mode="aspectFill"
      />
      <view class="chat-item-card__body">
        <text class="chat-item-card__name">{{ convItem.name }}</text>
        <text class="chat-item-card__price">{{ convItem.price }}</text>
      </view>
      <text class="chat-item-card__arrow">›</text>
    </view>

    <!-- 消息列表 -->
    <scroll-view class="chat-msgs" scroll-y :scroll-top="scrollTop" @scrolltoupper="loadMore">
      <view class="chat-msgs__content">
        <view v-if="loadingMore" class="chat-loading">加载中…</view>

        <view v-for="msg in messages" :key="msg.message_id" class="msg-wrap">
          <!-- 系统消息：居中卡片 -->
          <view v-if="msg.kind === 'system'" class="msg-system">
            <text class="msg-system__text">{{ msg.content }}</text>
            <text v-if="msg.order_id" class="msg-system__link" @click="viewOrder(msg.order_id)"
              >查看订单 ›</text
            >
          </view>

          <!-- 自己发的：右对齐 -->
          <view v-else-if="String(msg.sender_id) === myUserId" class="msg-row msg-row--mine">
            <view class="msg-bubble msg-bubble--mine">
              <image
                v-if="msg.kind === 'image'"
                :src="msg.image_url"
                mode="widthFix"
                class="msg-img"
                @click="previewImage(msg.image_url!)"
              />
              <text v-else class="msg-text">{{ msg.content }}</text>
            </view>
          </view>

          <!-- 对方发的：左对齐 + 头像 -->
          <view v-else class="msg-row msg-row--peer">
            <image
              class="msg-avatar"
              :src="peerAvatar"
              mode="aspectFill"
              @tap="goToPeerHome"
            />
            <view class="msg-bubble msg-bubble--peer">
              <image
                v-if="msg.kind === 'image'"
                :src="msg.image_url"
                mode="widthFix"
                class="msg-img"
                @click="previewImage(msg.image_url!)"
              />
              <text v-else class="msg-text">{{ msg.content }}</text>
            </view>
          </view>
        </view>

        <view class="chat-bottom-spacer" />
      </view>
    </scroll-view>

    <!-- 输入栏 -->
    <view class="chat-input-bar">
      <view class="chat-input-bar__img" @click="pickImage">📷</view>
      <input
        v-model="inputText"
        class="chat-input-bar__input"
        placeholder="输入消息…"
        :maxlength="2000"
        confirm-type="send"
        @confirm="sendText"
      />
      <view
        class="chat-input-bar__send"
        :class="{ 'chat-input-bar__send--disabled': !inputText.trim() || sending }"
        @click="sendText"
        >发送</view
      >
    </view>
  </view>
</template>

<script setup lang="ts">
import { onHide, onShow, onUnload } from '@dcloudio/uni-app';
import { nextTick, onMounted, ref } from 'vue';
import { useAppStore } from '@/store/app';
import { resolveErrorMessage } from '@/utils/errorMessage';
import { back, navigate } from '@/services/router';
import { conversationApi, imageApi } from '@/services/api';
import { chooseImages } from '@/services/media';
import {
  onWs,
  offWs,
  isWsConnected,
  ensureWsConnected,
  type WsServerEvent,
} from '@/services/socket';
import type { ConversationSummary, MessageItem } from '@/types/models';

const store = useAppStore();

const conversationId = ref(0);
const peerName = ref('聊天');
const peerAvatar = ref('/static/default-avatar.png');
const peerUserId = ref<number | null>(null);
const convItem = ref<ConversationSummary['item']>(null);
const myUserId = String(store.user?.user_id ?? '');

const messages = ref<MessageItem[]>([]);
const inputText = ref('');
const sending = ref(false);
const scrollTop = ref(0);
const loadingMore = ref(false);
let pollTimer: ReturnType<typeof setInterval> | null = null;
let page = 1;

onMounted(() => {
  // 在 onMounted 中安全解析页面参数（getCurrentPages 仅在页面上下文中可用）
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as { options?: Record<string, string> } | undefined;
  conversationId.value = Number(current?.options?.conversation_id ?? '0');
  try {
    const raw = current?.options?.peer;
    if (raw) {
      const p = JSON.parse(decodeURIComponent(raw)) as ConversationSummary['peer'];
      peerName.value = p.nickname;
      peerAvatar.value = p.avatar || '/static/default-avatar.png';
      peerUserId.value = p.user_id;
    }
  } catch {
    /* ignore parse errors */
  }
  try {
    const rawItem = current?.options?.item;
    if (rawItem) {
      convItem.value = JSON.parse(decodeURIComponent(rawItem)) as ConversationSummary['item'];
    }
  } catch {
    /* ignore parse errors */
  }

  // onShow 在 onMounted 之后立即触发，首次的 fetchMessages 在这里做，
  // onShow 只做轻量的 fetchLatest + 恢复轮询
  void fetchMessages();
  void conversationApi.markRead(conversationId.value);
  ensureWsConnected();
  subscribeWs();
  if (pollTimer === null) {
    pollTimer = setInterval(pollFallback, 3000);
  }
});

onShow(() => {
  // 从其他页面返回时立即拉取最新消息并恢复轮询
  if (conversationId.value > 0) {
    void fetchLatest();
  }
  // 顶部商品卡价格等信息刷新(改价后返回聊天需更新,URL 快照只用于首屏)
  void refreshConvItem();
  ensureWsConnected();
  subscribeWs();
  if (pollTimer === null) {
    pollTimer = setInterval(pollFallback, 3000);
  }
});

onHide(() => {
  unsubscribeWs();
  clearPoll();
});
onUnload(() => {
  unsubscribeWs();
  clearPoll();
});

// WS:收到本会话新消息 → 带 data 直接追加(去重),否则拉取最新;并标记已读。
const handleWsMessage = (event: WsServerEvent): void => {
  if (event.type !== 'message' || event.conversation_id !== conversationId.value) return;
  const msg = event.data;
  if (msg) {
    if (!messages.value.some((m) => m.message_id === msg.message_id)) {
      messages.value = [...messages.value, msg];
      void scrollToBottom();
    }
    // 收到改价系统消息 → 实时刷新顶部商品卡价格(对方停留在聊天页时即时生效)
    if (msg.system_event === 'order_price_changed') {
      void refreshConvItem();
    }
  } else {
    // 系统消息(含改价)当前不带 data,走此分支拉取;顺带刷新顶部商品卡
    void fetchLatest();
    void refreshConvItem();
  }
  void conversationApi.markRead(conversationId.value);
};
const handleWsConnected = (): void => {
  if (conversationId.value > 0) void fetchLatest();
};

function subscribeWs(): void {
  onWs('message', handleWsMessage);
  onWs('connected', handleWsConnected);
}
function unsubscribeWs(): void {
  offWs('message', handleWsMessage);
  offWs('connected', handleWsConnected);
}

// 轮询兜底:仅当 WS 未连接时才拉取。
function pollFallback(): void {
  if (isWsConnected()) return;
  void fetchLatest();
}

function clearPoll(): void {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

async function fetchMessages(): Promise<void> {
  try {
    const res = await conversationApi.getMessages(conversationId.value, 1);
    messages.value = [...res.data.list].reverse();
    await scrollToBottom();
  } catch (error) {
    uni.showToast({ title: resolveErrorMessage(error, { default: '加载消息失败' }), icon: 'none' });
  }
}

async function fetchLatest(): Promise<void> {
  try {
    const res = await conversationApi.getMessages(conversationId.value, 1, 20);
    const latest = [...res.data.list].reverse();
    // 只追加新消息，不覆盖已加载的旧消息
    const existingIds = new Set(messages.value.map((m) => m.message_id));
    const newMsgs = latest.filter((m) => !existingIds.has(m.message_id));
    if (newMsgs.length > 0) {
      messages.value = [...messages.value, ...newMsgs];
      await scrollToBottom();
    }
  } catch {
    /* ignore */
  }
}

async function loadMore(): Promise<void> {
  if (loadingMore.value) return;
  loadingMore.value = true;
  try {
    page++;
    const res = await conversationApi.getMessages(conversationId.value, page);
    const older = [...res.data.list].reverse();
    messages.value = [...older, ...messages.value];
  } catch {
    page--;
  } finally {
    loadingMore.value = false;
  }
}

async function sendText(): Promise<void> {
  const text = inputText.value.trim();
  if (!text || sending.value) return;
  sending.value = true;
  try {
    await conversationApi.sendMessage(conversationId.value, 'text', text);
    inputText.value = '';
    await fetchMessages();
  } catch (error) {
    uni.showToast({ title: resolveErrorMessage(error, { default: '发送失败' }), icon: 'none' });
  } finally {
    sending.value = false;
  }
}

async function pickImage(): Promise<void> {
  // 复用统一的 media.chooseImages:它通过 isCancel 区分"用户取消"与真正的失败。
  // 取消时返回的 error 文案为"已取消选择图片",不应当作发送失败处理。
  const [chooseError, paths] = await chooseImages(['album', 'camera'], 1);
  if (chooseError) {
    uni.showToast({ title: chooseError.message, icon: 'none' });
    return;
  }
  const path = paths[0];
  if (!path) return;
  try {
    uni.showLoading({ title: '上传中…', mask: true });
    const uploadRes = await imageApi.uploadImage(path);
    uni.hideLoading();
    await conversationApi.sendMessage(
      conversationId.value,
      'image',
      undefined,
      uploadRes.data.image_id,
    );
    await fetchMessages();
  } catch (error) {
    uni.hideLoading();
    uni.showToast({ title: resolveErrorMessage(error, { default: '图片发送失败' }), icon: 'none' });
  }
}

function previewImage(url: string): void {
  uni.previewImage({ urls: [url] });
}

// 刷新顶部关联商品卡(名称/价格/封面)。后端 startConversation 直接读当前 Item.price 构建
// conv.item,故能反映卖家改价后的最新价格;首屏先用 URL 快照渲染,onShow 再拉取更新。
async function refreshConvItem(): Promise<void> {
  if (peerUserId.value === null || convItem.value === null) return;
  try {
    const res = await conversationApi.startConversation(peerUserId.value, convItem.value.item_id);
    if (res.data.item) {
      convItem.value = res.data.item;
    }
  } catch {
    // 刷新失败时保留原有快照,不打扰用户
  }
}

function viewOrder(orderId: number): void {
  navigate('/pages/orders/detail?id=' + String(orderId));
}

function goToItem(itemId: number): void {
  navigate('/pages/items/detail?id=' + String(itemId));
}

function goToPeerHome(): void {
  if (peerUserId.value === null) return;
  navigate('/pages/seller/home?id=' + String(peerUserId.value));
}

function goBack(): void {
  back();
}

async function scrollToBottom(): Promise<void> {
  await nextTick();
  scrollTop.value = 999999;
}
</script>

<style scoped>
.chat-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: #f3f1e8;
}
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 24rpx;
  background: #fdfbf6;
  border-bottom: 2rpx solid #e5e0d6;
}
.chat-header__back {
  font-size: 28rpx;
  color: #698cd4;
  cursor: pointer;
}
.chat-header__title {
  font-size: 32rpx;
  font-weight: 500;
  color: #3d3929;
}
.chat-header__spacer {
  width: 80rpx;
}

/* ── 关联商品卡片 ── */
.chat-item-card {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx 24rpx;
  background: #fdfbf6;
  border-bottom: 2rpx solid #e5e0d6;
  cursor: pointer;
}
.chat-item-card__cover {
  width: 80rpx;
  height: 80rpx;
  border-radius: 8rpx;
  flex-shrink: 0;
  background: #e5e0d6;
}
.chat-item-card__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}
.chat-item-card__name {
  font-size: 28rpx;
  color: #3d3929;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.chat-item-card__price {
  font-size: 26rpx;
  color: #b3261e;
  font-weight: 600;
}
.chat-item-card__arrow {
  font-size: 36rpx;
  color: #ccc;
  flex-shrink: 0;
}

.chat-msgs {
  flex: 1;
  min-height: 0;
  width: 100%;
}
.chat-msgs__content {
  width: 100%;
  padding: 16rpx 24rpx;
}
.chat-loading {
  text-align: center;
  font-size: 24rpx;
  color: #999;
  padding: 16rpx;
}
.chat-bottom-spacer {
  height: 16rpx;
}

/* ── 系统消息 ── */
.msg-system {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx 0;
}
.msg-system__text {
  font-size: 24rpx;
  color: #999;
  background: #ece8dd;
  border-radius: 8rpx;
  padding: 8rpx 20rpx;
  text-align: center;
}
.msg-system__link {
  font-size: 24rpx;
  color: #698cd4;
  margin-top: 6rpx;
}

/* ── 消息行 ── */
.msg-wrap {
  width: 100%;
  margin-bottom: 24rpx;
}
.msg-row {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
  width: 100%;
  min-width: 0;
}
.msg-row--mine {
  justify-content: flex-end;
}
.msg-row--peer {
  justify-content: flex-start;
}
.msg-avatar {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  flex-shrink: 0;
  background: #e5e0d6;
}
.msg-bubble {
  max-width: 70%;
  min-width: 0;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  overflow: hidden;
}
.msg-bubble--mine {
  background: #95c99a;
  border-bottom-right-radius: 4rpx;
}
.msg-bubble--peer {
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-bottom-left-radius: 4rpx;
}
.msg-text {
  display: block;
  font-size: 30rpx;
  color: #3d3929;
  line-height: 1.5;
  word-break: break-all;
}
.msg-img {
  display: block;
  width: 360rpx;
  max-width: 100%;
  border-radius: 8rpx;
}

/* ── 输入栏 ── */
.chat-input-bar {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx 24rpx;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
  background: #fdfbf6;
  border-top: 2rpx solid #e5e0d6;
}
.chat-input-bar__img {
  font-size: 44rpx;
  cursor: pointer;
  flex-shrink: 0;
}
.chat-input-bar__input {
  flex: 1;
  min-width: 0;
  height: 72rpx;
  padding: 0 20rpx;
  background: #f3f1e8;
  border-radius: 36rpx;
  font-size: 28rpx;
}
.chat-input-bar__send {
  font-size: 28rpx;
  color: #fff;
  background: #698cd4;
  padding: 12rpx 24rpx;
  border-radius: 8rpx;
  flex-shrink: 0;
}
.chat-input-bar__send--disabled {
  opacity: 0.5;
}
</style>
