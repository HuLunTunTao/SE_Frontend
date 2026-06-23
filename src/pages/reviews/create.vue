<template>
  <page-shell title="提交评价" subtitle="请对本次交易进行评价">
    <!-- 订单概要 -->
    <view class="paper-panel">
      <text class="paper-section-title">订单概要</text>
      <view v-if="orderInfo" class="review-order-summary">
        <text class="review-order-summary__name">{{ orderInfo.item_name }}</text>
        <text class="review-order-summary__price">{{ formatPrice(orderInfo.price) }}</text>
      </view>
      <view v-else class="review-order-summary">
        <text class="review-order-summary__loading">加载中…</text>
      </view>
    </view>

    <!-- 评分 -->
    <view class="paper-panel">
      <text class="paper-section-title">交易评分</text>

      <view class="review-score-row">
        <text class="paper-label">描述相符</text>
        <star-rating
          v-model="scores.description_score"
          mode="input"
          size="44rpx"
          :show-numeric="false"
        />
        <text v-if="scores.description_score > 0" class="review-score-label">
          {{ scoreLabel(scores.description_score) }}
        </text>
      </view>

      <view class="review-score-row">
        <text class="paper-label">沟通态度</text>
        <star-rating
          v-model="scores.communication_score"
          mode="input"
          size="44rpx"
          :show-numeric="false"
        />
        <text v-if="scores.communication_score > 0" class="review-score-label">
          {{ scoreLabel(scores.communication_score) }}
        </text>
      </view>

      <view class="review-score-row">
        <text class="paper-label">发货速度</text>
        <star-rating
          v-model="scores.fulfillment_score"
          mode="input"
          size="44rpx"
          :show-numeric="false"
        />
        <text v-if="scores.fulfillment_score > 0" class="review-score-label">
          {{ scoreLabel(scores.fulfillment_score) }}
        </text>
      </view>
    </view>

    <!-- 评价内容 -->
    <view class="paper-panel">
      <text class="paper-section-title">评价内容</text>
      <textarea
        v-model="content"
        class="paper-textarea"
        :maxlength="500"
        placeholder="请分享您的交易体验，帮助其他同学做出更好的选择。"
      />
      <text class="paper-hint">{{ content.length }}/500</text>
    </view>

    <!-- 提交 -->
    <sticky-action-bar
      primary-label="提交评价"
      :primary-disabled="submitting || !canSubmit"
      @primary="handleSubmit"
    />
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import StickyActionBar from '@/components/user/sticky-action-bar.vue';
import StarRating from '@/components/user/star-rating.vue';
import { orderApi } from '@/services/api';
import { back, replace } from '@/services/router';
import { showToast } from '@/store/app';
import { resolveErrorMessage } from '@/utils/errorMessage';
import { formatPrice } from '@/utils/format';
import type { OrderId } from '@/types/models';

const orderId = ref<OrderId | null>(null);
const submitting = ref(false);

const scores = reactive({
  description_score: 0,
  communication_score: 0,
  fulfillment_score: 0,
});

const content = ref('');

interface OrderBrief {
  item_name: string;
  price: string;
}
const orderInfo = ref<OrderBrief | null>(null);

const canSubmit = computed(
  () =>
    scores.description_score > 0 &&
    scores.communication_score > 0 &&
    scores.fulfillment_score > 0 &&
    content.value.trim().length > 0,
);

const scoreLabelMap: Record<number, string> = {
  1: '很差',
  2: '较差',
  3: '一般',
  4: '较好',
  5: '非常好',
};

function scoreLabel(score: number): string {
  return scoreLabelMap[score] ?? '';
}

onMounted(() => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as { options?: Record<string, string> };
  const idParam = current.options?.order_id;
  if (idParam === undefined) {
    showToast('参数错误', 'warning');
    back();
    return;
  }
  orderId.value = String(idParam) as OrderId;
  void loadOrderBrief();
});

async function loadOrderBrief(): Promise<void> {
  if (orderId.value === null) return;
  const [error, response] = await orderApi.getOrderDetail(orderId.value);
  if (error !== null) {
    showToast(resolveErrorMessage(error, { default: '加载订单信息失败' }), 'warning');
    back();
    return;
  }
  orderInfo.value = {
    item_name: response.data.item_name,
    price: response.data.price,
  };
}

async function handleSubmit(): Promise<void> {
  if (!canSubmit.value || submitting.value || orderId.value === null) return;
  submitting.value = true;
  try {
    const [error] = await orderApi.submitReview(orderId.value, {
      description_score: scores.description_score,
      communication_score: scores.communication_score,
      fulfillment_score: scores.fulfillment_score,
      content: content.value.trim(),
    });
    if (error !== null) {
      const msg =
        error.message === 'conflict'
          ? '该订单已评价'
          : error.message === 'forbidden'
            ? '无权评价此订单'
            : error.message === 'content_blocked'
              ? '评价内容包含违禁词，请修改后重试'
              : '提交失败，请重试';
      showToast(msg, 'warning');
      return;
    }
    showToast('评价已提交');
    replace(`/pages/orders/detail?order_id=${encodeURIComponent(String(orderId.value))}`);
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.review-order-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.review-order-summary__name {
  font-size: 28rpx;
  font-weight: 600;
  color: #1c1c1c;
}

.review-order-summary__price {
  font-size: 28rpx;
  font-weight: 700;
  color: #b3261e;
}

.review-order-summary__loading {
  font-size: 26rpx;
  color: #9b8f80;
}

.review-score-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-bottom: 24rpx;
}

.review-score-row:last-child {
  margin-bottom: 0;
}

.review-score-label {
  font-size: 24rpx;
  color: #00873c;
  font-weight: 600;
  min-width: 60rpx;
}
</style>
