<template>
  <page-shell title="商品详情" subtitle="浏览、购买与状态查看">
    <view v-if="item" class="detail-page">
      <!-- 图片轮播 -->
      <view class="detail-images">
        <swiper v-if="displayImages.length > 0" class="detail-images__swiper" indicator-dots>
          <swiper-item v-for="url in displayImages" :key="url">
            <image class="detail-images__image" :src="url" mode="aspectFill" />
          </swiper-item>
        </swiper>
        <view v-else class="detail-images__placeholder">
          <text class="detail-images__placeholder-text">暂无图片</text>
        </view>
      </view>

      <!-- 商品摘要 -->
      <view class="paper-panel">
        <view class="detail-summary">
          <text class="detail-summary__name">{{ item.name }}</text>
          <status-tag :label="itemStatusLabelMap[item.status]" :tone="itemStatusTone" />
        </view>
        <text class="detail-price">{{ formatPrice(item.price) }}</text>
      </view>

      <!-- 商品属性账本 -->
      <view class="paper-panel">
        <text class="paper-section-title">商品信息</text>
        <info-row label="分类" :value="item.category" />
        <info-row label="成色" :value="item.condition" />
        <info-row label="交易地点" :value="tradeLocationText" />
        <info-row label="交付方式" :value="deliveryLabel" />
        <info-row v-if="item.delivery_method === 'mail'" label="运费" :value="shippingLabel" />
      </view>

      <!-- 商品描述 -->
      <view v-if="item.description" class="paper-panel">
        <text class="paper-section-title">商品描述</text>
        <text class="detail-desc">{{ item.description }}</text>
      </view>

      <!-- 卖家信息 -->
      <view class="paper-panel">
        <text class="paper-section-title">卖家信息</text>
        <info-row label="卖家" :value="item.seller_name" />
        <info-row label="联系方式" :value="item.contact" />
      </view>

      <!-- 更多操作（待接入） -->
      <view class="paper-panel">
        <text class="paper-section-title">更多操作</text>
        <view class="detail-secondary">
          <view class="detail-secondary__item detail-secondary__item--pending">
            <text class="detail-secondary__text">私聊卖家</text>
            <text class="detail-secondary__tag">待接入</text>
          </view>
          <view class="detail-secondary__item detail-secondary__item--pending">
            <text class="detail-secondary__text">举报商品</text>
            <text class="detail-secondary__tag">待接入</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部固定操作 -->
    <sticky-action-bar
      :primary-label="buyButtonText"
      :primary-disabled="!canBuy"
      @primary="showBuySheet = true"
    />

    <!-- 下单确认弹层 -->
    <confirm-sheet
      :visible="showBuySheet"
      title="确认下单"
      :message="buyConfirmMessage"
      confirm-text="确认下单"
      cancel-text="再想想"
      :danger="false"
      @confirm="handleBuy"
      @update:visible="showBuySheet = $event"
    />
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import StatusTag from '@/components/status-tag.vue';
import InfoRow from '@/components/user/info-row.vue';
import StickyActionBar from '@/components/user/sticky-action-bar.vue';
import ConfirmSheet from '@/components/user/confirm-sheet.vue';
import { itemStatusLabelMap, tradeLocationLabelMap } from '@/constants/options';
import { ensureVerifiedUser } from '@/services/authGuard';
import { itemApi, orderApi } from '@/services/api';
import { navigate } from '@/services/router';
import { showToast } from '@/store/app';
import type { DeliveryMethod, ItemDetail, ItemId, ShippingFeeType } from '@/types/models';
import { formatPrice } from '@/utils/format';

const item = ref<ItemDetail | null>(null);
const showBuySheet = ref(false);

const displayImages = computed(() => {
  if (!item.value) return [];
  if (item.value.images.length > 0) return item.value.images;
  if (item.value.cover) return [item.value.cover];
  return [];
});

const itemStatusTone = computed(() => {
  if (!item.value) return 'default';
  if (item.value.status === 'on_sale') return 'success';
  if (item.value.status === 'reserved' || item.value.status === 'trading') return 'warning';
  if (item.value.status === 'rejected') return 'danger';
  return 'default';
});

const tradeLocationText = computed(() => {
  if (!item.value) return '';
  return item.value.trade_locations.map((tl) => tradeLocationLabelMap[tl] ?? tl).join('、');
});

const deliveryMethodLabelMap: Record<DeliveryMethod, string> = {
  mail: '邮寄',
  self_pickup: '买家自提',
};

const shippingFeeLabelMap: Record<ShippingFeeType, string> = {
  free_shipping: '包邮',
  paid_shipping: '不包邮',
  no_shipping: '无需邮寄',
};

const deliveryLabel = computed(() => {
  if (!item.value) return '';
  return deliveryMethodLabelMap[item.value.delivery_method] ?? item.value.delivery_method;
});

const shippingLabel = computed(() => {
  if (!item.value) return '';
  return shippingFeeLabelMap[item.value.shipping_fee_type] ?? item.value.shipping_fee_type;
});

const canBuy = computed(() => item.value?.status === 'on_sale');

const buyButtonText = computed(() => {
  if (!item.value) return '加载中';
  if (item.value.status === 'on_sale') return '立即下单';
  if (item.value.status === 'reserved') return '商品已被锁定';
  if (item.value.status === 'trading') return '交易中';
  if (item.value.status === 'sold') return '已售出';
  if (item.value.status === 'off_shelf') return '已下架';
  if (item.value.status === 'pending_review') return '待审核';
  if (item.value.status === 'rejected') return '审核未通过';
  return '当前不可购买';
});

const buyConfirmMessage = computed(() => {
  if (!item.value) return '';
  const name = item.value.name;
  const price = formatPrice(item.value.price);
  return `商品：${name}\n金额：${price}\n\n此为模拟交易，仅用于课程演示。`;
});

const getItemId = (): ItemId => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as { options?: Record<string, string> };
  return (current.options?.id ?? '') as ItemId;
};

const fetchDetail = async (): Promise<void> => {
  const response = await itemApi.getItemDetail(getItemId());
  item.value = response.data;
};

const handleBuy = async (): Promise<void> => {
  showBuySheet.value = false;
  if (!item.value) return;
  if (!ensureVerifiedUser()) return;
  const [error, response] = await orderApi.createOrder(item.value.item_id);
  if (error) {
    const code = error.message;
    if (code === 'item_not_found') showToast('商品不存在', 'warning');
    else if (code === 'item_not_available') showToast('商品不可购买', 'warning');
    else if (code === 'item_already_locked') showToast('商品已被其他订单锁定', 'warning');
    else if (code === 'self_purchase_not_allowed') showToast('不能购买自己的商品', 'warning');
    else if (code === 'unauthorized') {
      showToast('未登录，请先登录', 'warning');
      navigate('/pages/auth/login');
    } else showToast('下单失败', 'warning');
    return;
  }
  showToast('下单成功');
  navigate(`/pages/orders/detail?id=${response.data.order_id}&role=buyer`);
};

onMounted(() => {
  void fetchDetail();
});
</script>

<style scoped>
.detail-page {
  display: flex;
  flex-direction: column;
}

.detail-images__swiper {
  width: 100%;
  height: 500rpx;
  border-radius: 8rpx;
  overflow: hidden;
  margin-bottom: 24rpx;
  background: #f3f1e8;
}

.detail-images__image {
  width: 100%;
  height: 100%;
}

.detail-images__placeholder {
  width: 100%;
  height: 360rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 8rpx;
  margin-bottom: 24rpx;
}

.detail-images__placeholder-text {
  font-size: 28rpx;
  color: #736b61;
}

.detail-summary {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
  margin-bottom: 12rpx;
}

.detail-summary__name {
  font-size: 34rpx;
  font-weight: 600;
  color: #1c1c1c;
  flex: 1;
  line-height: 1.4;
}

.detail-price {
  display: block;
  font-size: 38rpx;
  font-weight: 700;
  color: #b3261e;
}

.detail-desc {
  display: block;
  font-size: 28rpx;
  color: #1c1c1c;
  line-height: 1.8;
}

.detail-secondary {
  display: flex;
  gap: 24rpx;
}

.detail-secondary__item {
  display: flex;
  align-items: center;
  gap: 10rpx;
  cursor: pointer;
}

.detail-secondary__item--pending {
  cursor: default;
}

.detail-secondary__text {
  font-size: 26rpx;
  color: #3b352e;
}

.detail-secondary__item--pending .detail-secondary__text {
  color: #736b61;
}

.detail-secondary__tag {
  font-size: 20rpx;
  color: #736b61;
  background: #f3f1e8;
  padding: 2rpx 10rpx;
  border-radius: 4rpx;
}
</style>
