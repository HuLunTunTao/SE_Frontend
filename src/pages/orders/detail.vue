<template>
  <app-shell title="订单详情" subtitle="确认、取消与完成">
    <view v-if="order" class="card detail">
      <image class="detail__image" :src="order.item_cover" mode="aspectFill" />
      <view class="detail__title-row">
        <text class="detail__title">{{ order.item_name }}</text>
        <status-tag
          :label="orderStatusLabelMap[order.status]"
          :tone="
            order.status === 'completed'
              ? 'success'
              : order.status === 'cancelled' || order.status === 'closed'
                ? 'danger'
                : 'warning'
          "
        />
      </view>
      <text class="detail__meta">价格：{{ formatPrice(order.price) }}</text>
      <text class="detail__meta">联系：{{ order.contact }}</text>
      <text class="detail__meta">更新时间：{{ formatTimestamp(order.updated_at) }}</text>

      <view v-if="order.status === 'pending_payment'" class="status-block">
        <text class="status-block__title">待付款</text>
        <text class="status-block__desc">订单金额 {{ formatPrice(order.price) }}</text>
        <button v-if="role === 'buyer'" class="button button--primary" @click="handlePay">
          模拟钱包付款
        </button>
      </view>

      <view v-else-if="order.status === 'escrowed'" class="status-block">
        <text class="status-block__title">已托管</text>
        <text v-if="role === 'buyer'" class="status-block__desc">
          已付款，平台模拟托管中，等待卖家交付
        </text>
        <text v-else class="status-block__desc">买家已付款，请交付</text>
      </view>

      <view v-else-if="order.status === 'shipped'" class="status-block">
        <text class="status-block__title">待确认收货</text>
        <text class="status-block__desc">卖家已交付，等待买家确认</text>
      </view>

      <view v-else-if="order.status === 'disputed'" class="status-block">
        <text class="status-block__title">争议处理中</text>
        <text class="status-block__desc">订单存在争议，平台处理中</text>
      </view>

      <view v-else-if="order.status === 'completed'" class="status-block">
        <text class="status-block__title">交易完成</text>
        <text class="status-block__desc">订单已完成，交易结束</text>
      </view>

      <view v-else-if="order.status === 'cancelled'" class="status-block">
        <text class="status-block__title">已取消</text>
        <text class="status-block__desc">订单已取消，未付款</text>
      </view>

      <view v-else-if="order.status === 'refunded'" class="status-block">
        <text class="status-block__title">已退款</text>
        <text class="status-block__desc">模拟托管金额已退回买家钱包</text>
      </view>

      <view v-else-if="order.status === 'closed'" class="status-block">
        <text class="status-block__title">已关闭</text>
        <text class="status-block__desc">订单已被平台关闭</text>
      </view>

      <view class="quick-links">
        <button
          v-if="role === 'seller' && order.status === 'pending_payment'"
          class="button"
          @click="handleSellerAction('cancel')"
        >
          取消订单
        </button>
        <button
          v-if="role === 'buyer' && order.status === 'escrowed'"
          class="button button--primary"
          @click="handleBuyerComplete"
        >
          确认完成
        </button>
      </view>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
import StatusTag from '@/components/status-tag.vue';
import { orderStatusLabelMap } from '@/constants/options';
import { orderApi } from '@/services/mockApi';
import { showToast } from '@/store/app';
import type { OrderDetail, OrderId, BuyerOrderAction, SellerOrderAction } from '@/types/models';
import { formatPrice, formatTimestamp } from '@/utils/format';

const role = ref<'buyer' | 'seller'>('buyer');
const order = ref<OrderDetail | null>(null);

const getPageParams = (): { id: OrderId; role: 'buyer' | 'seller' } => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    options?: Record<string, string>;
  };
  return {
    id: (current.options?.id ?? '') as OrderId,
    role: current.options?.role === 'seller' ? 'seller' : 'buyer',
  };
};

const fetchOrder = async (): Promise<void> => {
  const params = getPageParams();
  role.value = params.role;
  const response = await orderApi.getOrderDetail(params.id);
  order.value = response.data;
};

const handlePay = async (): Promise<void> => {
  if (!order.value) return;
  const [error] = await orderApi.payOrder(order.value.order_id);
  if (error) {
    const code = error.message;
    if (code === 'insufficient_balance') {
      showToast('模拟钱包余额不足', 'warning');
    } else if (code === 'invalid_order_status') {
      showToast('当前订单状态不可执行该操作', 'warning');
    } else if (code === 'order_not_found') {
      showToast('订单不存在', 'warning');
    } else if (code === 'forbidden') {
      showToast('无权限操作', 'warning');
    } else {
      showToast('付款失败', 'warning');
    }
    return;
  }
  showToast('模拟付款成功');
  await fetchOrder();
};

const handleSellerAction = async (action: SellerOrderAction): Promise<void> => {
  if (!order.value) return;
  const [error] = await orderApi.sellerAction(order.value.order_id, action);
  if (error) {
    showToast(error.message, 'warning');
    return;
  }
  showToast(action === 'confirm' ? '已确认交易' : '已取消订单');
  await fetchOrder();
};

const handleBuyerComplete = async (): Promise<void> => {
  if (!order.value) return;
  const [error] = await orderApi.buyerAction(order.value.order_id, 'complete');
  if (error) {
    showToast(error.message, 'warning');
    return;
  }
  showToast('交易已完成');
  await fetchOrder();
};

onMounted(() => {
  void fetchOrder();
});
</script>

<style scoped>
.status-block {
  margin-top: 16px;
  padding: 12px;
  background-color: #f5f7fb;
  border-radius: 8px;
}
.status-block__title {
  font-size: 16px;
  font-weight: bold;
  color: #333;
}
.status-block__desc {
  font-size: 14px;
  color: #666;
  margin-top: 4px;
  display: block;
}
</style>
