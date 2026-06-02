<template>
  <app-shell title="商品详情" subtitle="浏览、购买与状态查看">
    <view v-if="item" class="card detail">
      <image class="detail__image" :src="item.cover" mode="aspectFill" />
      <view class="detail__title-row">
        <text class="detail__title">{{ item.name }}</text>
        <status-tag
          :label="itemStatusLabelMap[item.status]"
          :tone="item.status === 'on_sale' ? 'success' : 'warning'"
        />
      </view>
      <text class="detail__price">{{ formatPrice(item.price) }}</text>
      <text class="detail__meta">{{ item.category }} · {{ item.condition }}</text>
      <text class="detail__meta">卖家：{{ item.seller_name }} · {{ item.contact }}</text>
      <text class="detail__description">{{ item.description }}</text>
      <button
        class="button button--primary"
        :disabled="item.status !== 'on_sale'"
        @click="handleBuy"
      >
        {{ item.status === 'on_sale' ? '立即购买' : '当前不可购买' }}
      </button>
      <button
        v-if="!showReportForm"
        class="button report-button"
        @click="showReportForm = true"
      >
        举报商品
      </button>
      <view v-else class="report-form">
        <textarea
          v-model="reportReason"
          class="textarea"
          placeholder="请描述举报原因（1-500字）"
          maxlength="500"
        />
        <view class="report-form__actions">
          <button class="button" @click="showReportForm = false">取消</button>
          <button
            class="button button--primary"
            :disabled="!reportReason.trim() || isReporting"
            @click="handleReport"
          >
            {{ isReporting ? '提交中...' : '提交举报' }}
          </button>
        </view>
      </view>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
import StatusTag from '@/components/status-tag.vue';
import { itemStatusLabelMap } from '@/constants/options';
import { api } from '@/services/apiProvider';
import { showToast } from '@/store/app';
import type { ItemDetail, ItemId } from '@/types/models';
import { formatPrice } from '@/utils/format';

const item = ref<ItemDetail | null>(null);
const showReportForm = ref(false);
const reportReason = ref('');
const isReporting = ref(false);

const getItemId = (): ItemId => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    options?: Record<string, string>;
  };
  return (current.options?.id ?? '') as ItemId;
};

const fetchDetail = async (): Promise<void> => {
  const data = await api.item.getDetail(getItemId());
  item.value = data;
};

const handleBuy = async (): Promise<void> => {
  if (!item.value) {
    return;
  }
  await api.order.create(item.value.item_id);
  showToast('已创建订单，等待卖家确认');
  void uni.navigateTo({ url: '/pages/orders/list?role=buyer' });
};

const handleReport = async (): Promise<void> => {
  if (!item.value || !reportReason.value.trim() || isReporting.value) return;
  isReporting.value = true;
  try {
    const itemId = getItemId();
    await api.item.report(itemId, reportReason.value.trim());
    showToast('举报已提交');
    showReportForm.value = false;
    reportReason.value = '';
  } catch (error) {
    showToast((error as Error).message || '举报提交失败', 'warning');
  } finally {
    isReporting.value = false;
  }
};

onMounted(() => {
  void fetchDetail();
});
</script>

<style scoped lang="scss">
.report-button {
  margin-top: 12rpx;
  color: #64748b;
  background: transparent;
  border: 2rpx dashed #cbd5e1;
}

.report-form {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
  margin-top: 18rpx;
  padding-top: 18rpx;
  border-top: 2rpx solid #e2e8f0;
}

.report-form__actions {
  display: flex;
  gap: 14rpx;
  justify-content: flex-end;
}
</style>
