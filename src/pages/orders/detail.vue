<template>
  <page-shell title="订单详情" subtitle="确认、付款与状态流转">
    <!-- 加载失败 -->
    <view v-if="loadError" class="paper-panel">
      <empty-state title="加载失败" description="无法获取订单信息">
        <button class="paper-btn" style="margin-top: 24rpx" @click="goBack">返回订单列表</button>
      </empty-state>
    </view>

    <!-- 状态板（首屏最重要） -->
    <view v-if="order" class="order-status-board" :class="`order-status-board--${statusBoardTone}`">
      <view class="order-status-board__header">
        <text class="order-status-board__status">{{ orderStatusLabelMap[order.status] }}</text>
        <text class="order-status-board__role">{{
          role === 'buyer' ? '我是买家' : '我是卖家'
        }}</text>
      </view>
      <text class="order-status-board__next">{{ nextStepText }}</text>
    </view>

    <!-- 合法主操作 -->
    <view v-if="order && primaryAction" class="paper-panel">
      <button
        class="paper-btn paper-btn--primary"
        style="width: 100%"
        :disabled="isActing"
        @click="executePrimaryAction"
      >
        {{ primaryAction.label }}
      </button>
      <text
        v-if="primaryAction.note"
        class="paper-hint"
        style="display: block; margin-top: 12rpx; text-align: center"
      >
        {{ primaryAction.note }}
      </text>
    </view>

    <!-- 模拟钱包/托管说明 -->
    <view v-if="order" class="wallet-note">
      <text class="wallet-note__text">模拟钱包 · 模拟托管 · 仅用于课程演示，非真实资金流转</text>
    </view>

    <!-- 商品摘要 -->
    <view v-if="order" class="paper-panel">
      <text class="paper-section-title">商品信息</text>
      <view class="order-item-row" @click="goToItem">
        <image
          v-if="order.item_cover"
          class="order-item-row__cover"
          :src="order.item_cover"
          mode="aspectFill"
        />
        <view v-else class="order-item-row__cover-placeholder" />
        <view class="order-item-row__body">
          <text class="order-item-row__name">{{ order.item_name }}</text>
          <text class="order-item-row__price">{{ formatPrice(order.price) }}</text>
        </view>
        <text class="order-item-row__arrow">›</text>
      </view>
    </view>

    <!-- 订单信息账本 -->
    <view v-if="order" class="paper-panel">
      <text class="paper-section-title">订单信息</text>
      <info-row label="订单金额" :value="formatPrice(order.price)" />
      <info-row label="买家" :value="order.buyer_name" />
      <info-row label="卖家" :value="order.seller_name" />
      <info-row v-if="showContact" label="联系方式" :value="order.contact ?? '未填写'" />
      <info-row label="更新时间" :value="formatTimestamp(order.updated_at)" />
      <info-row v-if="orderItemId" label="商品编号" :value="orderItemId" />
    </view>

    <!-- 联系对方 -->
    <view v-if="order" class="paper-panel">
      <text class="paper-section-title">联系对方</text>
      <button class="paper-btn" style="width: 100%" @click="handleChatWithPeer">
        {{ role === 'buyer' ? '联系卖家' : '联系买家' }}
      </button>
    </view>

    <!-- 已评价展示 -->
    <view v-if="order && order.review" class="paper-panel">
      <text class="paper-section-title">我的评价</text>
      <view class="review-display">
        <view class="review-display__scores">
          <view class="review-display__score-row">
            <text class="review-display__label">描述相符</text>
            <star-rating :model-value="order.review.description_score" :size="'28rpx'" />
          </view>
          <view class="review-display__score-row">
            <text class="review-display__label">沟通态度</text>
            <star-rating :model-value="order.review.communication_score" :size="'28rpx'" />
          </view>
          <view class="review-display__score-row">
            <text class="review-display__label">发货速度</text>
            <star-rating :model-value="order.review.fulfillment_score" :size="'28rpx'" />
          </view>
        </view>
        <text v-if="order.review.content" class="review-display__content">
          {{ order.review.content }}
        </text>
        <text class="review-display__time">
          {{ formatTimestamp(order.review.created_at) }}
        </text>
      </view>
    </view>

    <!-- 次级操作与危险操作 -->
    <view v-if="order && secondaryActions.length > 0" class="paper-panel">
      <text class="paper-section-title">更多操作</text>
      <view class="secondary-actions">
        <button
          v-for="action in secondaryActions"
          :key="action.key"
          class="paper-btn"
          :class="{ 'paper-btn--danger': action.danger }"
          style="width: 100%; margin-bottom: 12rpx"
          :disabled="isActing"
          @click="handleSecondaryAction(action)"
        >
          {{ action.label }}
        </button>
      </view>
    </view>

    <!-- 危险操作确认 -->
    <confirm-sheet
      :visible="showConfirmSheet"
      :title="confirmSheetTitle"
      :message="confirmSheetMessage"
      :confirm-text="confirmSheetConfirmText"
      @confirm="handleConfirmAction"
      @update:visible="showConfirmSheet = $event"
    />
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { usePullDownRefresh } from '@/utils/usePullDownRefresh';
import PageShell from '@/components/user/page-shell.vue';
import InfoRow from '@/components/user/info-row.vue';
import EmptyState from '@/components/empty-state.vue';
import ConfirmSheet from '@/components/user/confirm-sheet.vue';
import StarRating from '@/components/user/star-rating.vue';
import { orderStatusLabelMap } from '@/constants/options';
import { ensureVerifiedUser } from '@/services/authGuard';
import { conversationApi } from '@/services/api';
import { orderApi } from '@/services/api';
import { itemApi } from '@/services/api';
import { back, navigate } from '@/services/router';
import { showToast } from '@/store/app';
import { resolveErrorMessage } from '@/utils/errorMessage';
import type { OrderDetail, OrderId } from '@/types/models';
import { formatPrice, formatTimestamp } from '@/utils/format';

interface OrderAction {
  key: string;
  label: string;
  note?: string;
  danger?: boolean;
}

const role = ref<'buyer' | 'seller'>('buyer');
const order = ref<OrderDetail | null>(null);
const loadError = ref(false);
const isActing = ref(false);
const showConfirmSheet = ref(false);
const confirmSheetTitle = ref('');
const confirmSheetMessage = ref('');
const confirmSheetConfirmText = ref('确认');
const pendingActionKey = ref('');

const orderItemId = computed(() => order.value?.item_id ?? '');

const nextStepText = computed(() => {
  if (!order.value) return '';
  const s = order.value.status;
  const r = role.value;
  const steps: Record<string, Record<string, string>> = {
    pending_payment: {
      buyer: '请尽快完成付款，付款后资金将进入模拟托管。',
      seller: '买家尚未付款，请耐心等待。',
    },
    escrowed: {
      buyer: '资金已托管，等待卖家交付商品。',
      seller: '买家已付款，请尽快交付商品。',
    },
    shipped: {
      buyer: '卖家已交付，请确认收货后完成交易。',
      seller: '商品已交付，等待买家确认收货。',
    },
    disputed: {
      buyer: '订单存在争议，平台正在处理中。',
      seller: '订单存在争议，平台正在处理中。',
    },
    completed: {
      buyer: '交易已完成，感谢您的购买。',
      seller: '交易已完成，资金已结算。',
    },
    cancelled: {
      buyer: '订单已取消，款项未扣除。',
      seller: '订单已取消。',
    },
    refunded: {
      buyer: '款项已退回您的模拟钱包。',
      seller: '已退款给买家。',
    },
    closed: {
      buyer: '订单已被平台关闭。',
      seller: '订单已被平台关闭。',
    },
  };
  return steps[s]?.[r] ?? '';
});

const statusBoardTone = computed(() => {
  if (!order.value) return 'info';
  const s = order.value.status;
  if (s === 'completed') return 'success';
  if (s === 'disputed') return 'warning';
  if (s === 'cancelled' || s === 'closed' || s === 'refunded') return 'danger';
  return 'info';
});

const showContact = computed(() => {
  if (!order.value) return false;
  const hiddenStatuses = ['pending_payment', 'cancelled'];
  return !hiddenStatuses.includes(order.value.status);
});

const primaryAction = computed<OrderAction | null>(() => {
  if (!order.value) return null;
  const s = order.value.status;
  const r = role.value;

  if (r === 'buyer' && s === 'pending_payment') {
    return { key: 'pay', label: '模拟钱包付款', note: '资金将进入模拟托管，非真实扣款。' };
  }
  if (r === 'buyer' && s === 'shipped') {
    return { key: 'confirmReceipt', label: '确认收货', note: '确认后资金将结算给卖家。' };
  }
  return null;
});

const secondaryActions = computed<OrderAction[]>(() => {
  if (!order.value) return [];
  const s = order.value.status;
  const r = role.value;
  const actions: OrderAction[] = [];

  // 取消：pending_payment 双方可取消，escrowed 双方可取消退款，shipped 仅卖家可取消退款
  if (s === 'pending_payment') {
    actions.push({ key: 'cancelOrder', label: '取消订单', danger: true });
  } else if (s === 'escrowed') {
    actions.push({ key: 'cancelOrder', label: '协商取消并退款', danger: true });
  } else if (s === 'shipped' && r === 'seller') {
    actions.push({ key: 'cancelOrder', label: '主动取消并退款', danger: true });
  }

  // 卖家发货
  if (r === 'seller' && s === 'escrowed') {
    actions.push({ key: 'ship', label: '确认交付' });
  }

  // 卖家改价(价格协商):待付款时卖家可同意议价后改价,改后买家按新价付款
  if (r === 'seller' && s === 'pending_payment') {
    actions.push({ key: 'changePrice', label: '修改价格' });
  }

  // 争议：escrowed/shipped 双方可发起
  if ((s === 'escrowed' || s === 'shipped') && (r === 'buyer' || r === 'seller')) {
    actions.push({ key: 'dispute', label: '发起争议', danger: true });
  }

  // 评价：completed + 买家 + 未评价
  if (s === 'completed' && r === 'buyer' && order.value.review === null) {
    actions.push({ key: 'writeReview', label: '去评价' });
  }

  return actions;
});

const getPageParams = (): { id: OrderId } => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as { options?: Record<string, string> };
  return { id: (current.options?.id ?? '') as OrderId };
};

const fetchOrder = async (): Promise<void> => {
  loadError.value = false;
  const params = getPageParams();
  const [error, response] = await orderApi.getOrderDetail(params.id);
  if (error) {
    loadError.value = true;
    return;
  }
  order.value = response.data;
  // Trust the API response, not the URL param
  role.value = response.data.role;
};

const goBack = (): void => {
  back();
};

const goToItem = (): void => {
  if (!order.value) return;
  navigate(`/pages/items/detail?id=${encodeURIComponent(order.value.item_id)}`);
};

const handleChatWithPeer = async (): Promise<void> => {
  if (!order.value || !ensureVerifiedUser()) return;
  const peerId = role.value === 'buyer' ? order.value.seller_id : order.value.buyer_id;
  try {
    const res = await conversationApi.startConversation(
      peerId as unknown as number,
      order.value.item_id as unknown as number,
    );
    const conv = res.data;
    const peer = encodeURIComponent(JSON.stringify(conv.peer));
    const convItem = conv.item ? `&item=${encodeURIComponent(JSON.stringify(conv.item))}` : '';
    navigate(
      `/pages/messages/chat?conversation_id=${conv.conversation_id}&peer=${peer}${convItem}`,
    );
  } catch {
    showToast('发起会话失败', 'warning');
  }
};

const executePrimaryAction = (): void => {
  if (!primaryAction.value) return;
  pendingActionKey.value = primaryAction.value.key;
  confirmSheetTitle.value = primaryAction.value.label;
  confirmSheetMessage.value = primaryAction.value.note ?? '';
  confirmSheetConfirmText.value = primaryAction.value.label;
  showConfirmSheet.value = true;
};

const handleSecondaryAction = (action: OrderAction): void => {
  // 争议 / 评价：直接跳转到表单页
  if (action.key === 'dispute') {
    if (!order.value) return;
    navigate(
      `/pages/orders/dispute/create?order_id=${encodeURIComponent(String(order.value.order_id))}`,
    );
    return;
  }
  if (action.key === 'writeReview') {
    if (!order.value) return;
    navigate(
      `/pages/reviews/create?order_id=${encodeURIComponent(String(order.value.order_id))}`,
    );
    return;
  }
  if (action.key === 'changePrice') {
    void handleChangePrice();
    return;
  }
  executeSecondaryAction(action);
};

// 卖家改价:弹出可编辑输入框,校验后调用改价接口并刷新订单。
// 不走 ConfirmSheet(它只读),改价需要输入新价格。
const handleChangePrice = async (): Promise<void> => {
  if (!order.value || isActing.value) return;
  const current = order.value;
  uni.showModal({
    title: '修改价格',
    editable: true,
    placeholderText: '请输入新价格,如 18.00',
    content: current.price,
    success: (res) => {
      if (!res.confirm) return;
      const input = (res.content ?? '').trim();
      if (!/^\d+(\.\d{1,2})?$/.test(input) || Number(input) <= 0) {
        showToast('请输入正确的价格', 'warning');
        return;
      }
      void submitChangePrice(current.item_id, input);
    },
  });
};

const submitChangePrice = async (itemId: OrderDetail['item_id'], price: string): Promise<void> => {
  if (isActing.value) return;
  isActing.value = true;
  try {
    const [error] = await itemApi.changePrice(itemId, price);
    if (error) {
      showToast(resolveErrorMessage(error, { default: '改价失败' }), 'warning');
      return;
    }
    showToast('价格已更新');
    await fetchOrder();
    if (loadError.value) {
      loadError.value = false;
      console.warn('[order] 改价成功后刷新订单详情失败,用户可手动刷新页面');
    }
  } finally {
    isActing.value = false;
  }
};

const executeSecondaryAction = (action: OrderAction): void => {
  pendingActionKey.value = action.key;
  confirmSheetTitle.value = action.label;
  confirmSheetMessage.value = '此操作不可撤销，请确认。';
  confirmSheetConfirmText.value = action.label;
  showConfirmSheet.value = true;
};

const handleConfirmAction = async (): Promise<void> => {
  showConfirmSheet.value = false;
  if (!order.value || isActing.value) return;
  isActing.value = true;
  let actionSucceeded = false;

  try {
    switch (pendingActionKey.value) {
      case 'pay': {
        const [error] = await orderApi.payOrder(order.value.order_id);
        if (error) {
          await handleActionError(error.message);
          return;
        }
        actionSucceeded = true;
        showToast('模拟付款成功');
        break;
      }
      case 'cancelOrder': {
        const [error] = await orderApi.cancelOrder(order.value.order_id);
        if (error) {
          await handleActionError(error.message);
          return;
        }
        actionSucceeded = true;
        showToast(order.value.status === 'escrowed' ? '已协商退款' : '已取消订单');
        break;
      }
      case 'confirmReceipt': {
        const [error] = await orderApi.confirmReceipt(order.value.order_id);
        if (error) {
          await handleActionError(error.message);
          return;
        }
        actionSucceeded = true;
        showToast('已确认收货');
        break;
      }
      case 'ship': {
        const [error] = await orderApi.shipOrder(order.value.order_id);
        if (error) {
          await handleActionError(error.message);
          return;
        }
        actionSucceeded = true;
        showToast('已确认交付');
        break;
      }
      case 'dispute': {
        if (!order.value) return;
        navigate(
          `/pages/orders/dispute/create?order_id=${encodeURIComponent(String(order.value.order_id))}`,
        );
        break;
      }
      default:
        showToast('该操作暂未接入', 'warning');
        break;
    }
    // 操作成功后尝试刷新订单详情
    // 如果刷新失败，保留成功状态，用户可以手动刷新页面
    if (actionSucceeded) {
      await fetchOrder();
      // 如果刷新失败（loadError 为 true），清除错误状态，保留成功提示
      if (loadError.value) {
        loadError.value = false;
        console.warn('[order] 操作成功后刷新订单详情失败，用户可手动刷新页面');
      }
    }
  } finally {
    isActing.value = false;
  }
};

const handleActionError = async (message: string): Promise<void> => {
  const messages: Record<string, string> = {
    insufficient_balance: '模拟钱包余额不足',
    wallet_not_found: '未找到模拟钱包',
    wallet_unavailable: '模拟钱包当前不可用',
    invalid_order_status: '当前订单状态不可执行该操作',
    order_not_found: '订单不存在',
    forbidden: '无权限操作',
    conflict: '操作冲突，订单状态可能已变化，已为你刷新',
  };
  showToast(messages[message] ?? '操作失败', 'warning');
  // conflict 表示订单状态在服务端可能已变化（如已被对方操作）：提示后顺带刷新一次，
  // 让用户立即看到最新状态，而不是停留在过期视图上反复点击。
  if (message === 'conflict') {
    await fetchOrder();
    if (loadError.value) {
      loadError.value = false;
      console.warn('[order] 冲突后刷新订单详情失败，用户可手动刷新页面');
    }
  }
};

usePullDownRefresh(() => fetchOrder());

onMounted(() => {
  if (!ensureVerifiedUser(undefined, { replace: true })) return;
  void fetchOrder();
});

// 从争议表单页返回时，刷新订单状态（争议提交后状态变为 disputed）
onShow(() => {
  if (order.value) {
    void fetchOrder();
  }
});
</script>

<style scoped>
/* 状态板 */
.order-status-board {
  padding: 28rpx;
  border-radius: 8rpx;
  margin-bottom: 24rpx;
  border: 2rpx solid #e5e0d6;
  background: #fdfbf6;
}

.order-status-board--info {
  background: #e8f0f8;
  border-color: #c8d8e8;
}

.order-status-board--success {
  background: #e8f3ec;
  border-color: #b8d8c4;
}

.order-status-board--warning {
  background: #f6ebdd;
  border-color: #e5d5c0;
}

.order-status-board--danger {
  background: #fbedeb;
  border-color: #f5c6c0;
}

.order-status-board__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10rpx;
}

.order-status-board__status {
  font-size: 32rpx;
  font-weight: 600;
  color: #1c1c1c;
}

.order-status-board__role {
  font-size: 24rpx;
  color: #736b61;
}

.order-status-board__next {
  display: block;
  font-size: 26rpx;
  color: #3b352e;
  line-height: 1.6;
}

/* 模拟声明 */
.wallet-note {
  background: #e8f0f8;
  border: 1rpx solid #c8d8e8;
  border-radius: 6rpx;
  padding: 14rpx 24rpx;
  margin-bottom: 24rpx;
}

.wallet-note__text {
  font-size: 22rpx;
  color: #0f4c81;
}

/* 商品行 */
.order-item-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  cursor: pointer;
}

.order-item-row__cover {
  width: 100rpx;
  height: 100rpx;
  border-radius: 6rpx;
  background: #f3f1e8;
  flex-shrink: 0;
}

.order-item-row__cover-placeholder {
  width: 100rpx;
  height: 100rpx;
  border-radius: 6rpx;
  background: #f3f1e8;
  flex-shrink: 0;
}

.order-item-row__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}

.order-item-row__name {
  font-size: 28rpx;
  font-weight: 600;
  color: #1c1c1c;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-item-row__price {
  font-size: 26rpx;
  font-weight: 700;
  color: #b3261e;
}

.order-item-row__arrow {
  font-size: 32rpx;
  color: #c4bfb2;
  flex-shrink: 0;
}

.secondary-actions {
  display: flex;
  flex-direction: column;
}

/* 评价展示 */
.review-display__scores {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-bottom: 16rpx;
}

.review-display__score-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.review-display__label {
  font-size: 24rpx;
  color: #736b61;
  width: 100rpx;
}

.review-display__content {
  display: block;
  font-size: 26rpx;
  color: #1c1c1c;
  line-height: 1.6;
  margin-bottom: 10rpx;
}

.review-display__time {
  font-size: 22rpx;
  color: #9b8f80;
}
</style>
