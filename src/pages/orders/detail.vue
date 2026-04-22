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
              : order.status === 'closed'
                ? 'danger'
                : 'warning'
          "
        />
      </view>
      <text class="detail__meta">价格：{{ formatPrice(order.price) }}</text>
      <text class="detail__meta">联系：{{ order.contact }}</text>
      <text class="detail__meta"
        >更新时间：{{ formatTimestamp(order.updated_at) }}</text
      >
      <view class="quick-links">
        <button
          v-if="role === 'seller' && order.status === 'pending'"
          class="button button--primary"
          @click="handleSellerAction('confirm')"
        >
          确认交易
        </button>
        <button
          v-if="
            role === 'seller' &&
            (order.status === 'pending' || order.status === 'trading')
          "
          class="button"
          @click="handleSellerAction('cancel')"
        >
          取消交易
        </button>
        <button
          v-if="role === 'buyer' && order.status === 'trading'"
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
import { onMounted, ref } from "vue";
import AppShell from "@/components/app-shell.vue";
import StatusTag from "@/components/status-tag.vue";
import { orderStatusLabelMap } from "@/constants/options";
import { orderApi } from "@/services/mockApi";
import { showToast } from "@/store/app";
import type { OrderDetail, OrderId, SellerOrderAction } from "@/types/models";
import { formatPrice, formatTimestamp } from "@/utils/format";

const role = ref<"buyer" | "seller">("buyer");
const order = ref<OrderDetail | null>(null);

const getPageParams = (): { id: OrderId; role: "buyer" | "seller" } => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    options?: Record<string, string>;
  };
  return {
    id: (current.options?.id ?? "") as OrderId,
    role: current.options?.role === "seller" ? "seller" : "buyer",
  };
};

const fetchOrder = async (): Promise<void> => {
  const params = getPageParams();
  role.value = params.role;
  const response = await orderApi.getOrderDetail(params.id);
  order.value = response.data;
};

const handleSellerAction = async (action: SellerOrderAction): Promise<void> => {
  if (!order.value) {
    return;
  }
  const [error] = await orderApi.sellerAction(order.value.order_id, action);
  if (error) {
    showToast(error.message, "warning");
    return;
  }
  showToast(action === "confirm" ? "已确认交易" : "已取消订单");
  await fetchOrder();
};

const handleBuyerComplete = async (): Promise<void> => {
  if (!order.value) {
    return;
  }
  const [error] = await orderApi.buyerAction(order.value.order_id, "complete");
  if (error) {
    showToast(error.message, "warning");
    return;
  }
  showToast("交易已完成");
  await fetchOrder();
};

onMounted(() => {
  void fetchOrder();
});
</script>
