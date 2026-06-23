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
        <info-row
          label="成色"
          :value="
            conditionDisplayMap[item.condition] ||
            conditionLabelMap[item.condition] ||
            item.condition
          "
        />
        <info-row label="交易地点" :value="tradeLocationText" />
        <!-- 交付方式和运费字段已移除：不属于 Spec 设计，后端也不支持 -->
      </view>

      <!-- 商品描述 -->
      <view v-if="item.description" class="paper-panel">
        <text class="paper-section-title">商品描述</text>
        <text class="detail-desc">{{ item.description }}</text>
      </view>

      <!-- 卖家信息 -->
      <view class="paper-panel">
        <text class="paper-section-title">卖家信息</text>
        <view class="seller-card">
          <image
            v-if="item.seller_avatar"
            class="seller-card__avatar"
            :src="item.seller_avatar"
            mode="aspectFill"
          />
          <view v-else class="seller-card__avatar-placeholder" />
          <view class="seller-card__body">
            <text class="seller-card__name">{{ item.seller_name }}</text>
            <view v-if="item.seller_avg_rating !== null" class="seller-card__stats">
              <star-rating :model-value="item.seller_avg_rating" :size="'22rpx'" />
              <text class="seller-card__deal-count">
                {{ item.seller_completed_order_count }} 笔已完成交易
              </text>
            </view>
            <text v-else class="seller-card__no-rating">暂无评价</text>
          </view>
        </view>
        <view class="seller-actions">
          <button
            class="paper-btn paper-btn--sm"
            :disabled="isOwnItem"
            @click="handleChatWithSeller"
          >
            私聊
          </button>
          <button class="paper-btn paper-btn--sm" @click="goToSellerHome">进入主页</button>
        </view>
        <info-row label="联系方式" :value="item.contact" />
      </view>

      <!-- 更多操作 -->
      <view class="paper-panel">
        <text class="paper-section-title">更多操作</text>
        <view class="detail-secondary">
          <view class="detail-secondary__item" @click="handleReport">
            <text class="detail-secondary__text">举报商品</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部固定操作 -->
    <sticky-action-bar
      :primary-label="buyButtonText"
      :primary-disabled="!canBuy"
      @primary="showBuySheet = true"
    >
      <template #left>
        <button
          class="favorite-btn"
          :class="{ 'favorite-btn--active': isFavorited }"
          :disabled="isOwnItem || isFavoriteSaving"
          plain
          @click="handleFavoriteToggle"
        >
          {{ isOwnItem ? '自己的商品' : isFavorited ? '已收藏' : '收藏' }}
        </button>
      </template>
    </sticky-action-bar>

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
import { usePullDownRefresh } from '@/utils/usePullDownRefresh';
import PageShell from '@/components/user/page-shell.vue';
import StatusTag from '@/components/status-tag.vue';
import InfoRow from '@/components/user/info-row.vue';
import StickyActionBar from '@/components/user/sticky-action-bar.vue';
import ConfirmSheet from '@/components/user/confirm-sheet.vue';
import StarRating from '@/components/user/star-rating.vue';
import {
  conditionDisplayMap,
  conditionLabelMap,
  itemStatusLabelMap,
  tradeLocationLabelMap,
} from '@/constants/options';
import { ensureLoggedIn, ensureVerifiedUser } from '@/services/authGuard';
import { conversationApi, favoriteApi, itemApi, orderApi } from '@/services/api';
import { navigate } from '@/services/router';
import { showToast, useAppStore } from '@/store/app';
import { resolveErrorMessage } from '@/utils/errorMessage';
import type { ItemDetail, ItemId } from '@/types/models';
import { formatPrice } from '@/utils/format';

const item = ref<ItemDetail | null>(null);
const showBuySheet = ref(false);
const isFavorited = ref(false);
const isFavoriteSaving = ref(false);
const store = useAppStore();

const isOwnItem = computed(() => item.value?.seller_id === store.user?.user_id);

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

const canBuy = computed(() => item.value?.status === 'on_sale' && !isOwnItem.value);

const buyButtonText = computed(() => {
  if (!item.value) return '加载中';
  if (isOwnItem.value) return '自己的商品';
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
  if (store.user && store.token && !isOwnItem.value) {
    try {
      isFavorited.value = (await favoriteApi.getStatus(response.data.item_id)).data.is_favorited;
    } catch {
      isFavorited.value = false;
    }
  }
};

const handleFavoriteToggle = async (): Promise<void> => {
  if (!item.value || isFavoriteSaving.value || isOwnItem.value) return;
  if (!ensureLoggedIn()) return;
  const previous = isFavorited.value;
  isFavorited.value = !previous;
  isFavoriteSaving.value = true;
  try {
    const response = previous
      ? await favoriteApi.unfavorite(item.value.item_id)
      : await favoriteApi.favorite(item.value.item_id);
    isFavorited.value = response.data.is_favorited;
    showToast(isFavorited.value ? '已收藏' : '已取消收藏');
  } catch (error) {
    isFavorited.value = previous;
    showToast(resolveErrorMessage(error, { default: '收藏操作失败' }), 'warning');
  } finally {
    isFavoriteSaving.value = false;
  }
};

const handleBuy = async (): Promise<void> => {
  showBuySheet.value = false;
  if (!item.value) return;
  if (!ensureVerifiedUser()) return;
  const [error, response] = await orderApi.createOrder(item.value.item_id);
  if (error) {
    const code = error.message;
    if (code === 'unauthorized') {
      showToast('未登录，请先登录', 'warning');
      navigate('/pages/auth/login');
      return;
    }
    showToast(
      resolveErrorMessage(error, {
        item_not_found: '商品不存在',
        item_not_available: '商品不可购买',
        item_already_locked: '商品已被其他订单锁定',
        self_purchase_not_allowed: '不能购买自己的商品',
        default: '下单失败',
      }),
      'warning',
    );
    return;
  }
  showToast('下单成功');
  navigate(`/pages/orders/detail?id=${response.data.order_id}&role=buyer`);
};

const handleReport = (): void => {
  if (!item.value) return;
  if (isOwnItem.value) {
    showToast('不能举报自己的商品');
    return;
  }
  if (!ensureLoggedIn()) return;
  navigate(`/pages/reports/create?item_id=${encodeURIComponent(String(item.value.item_id))}`);
};

const handleChatWithSeller = async (): Promise<void> => {
  if (!item.value) return;
  if (isOwnItem.value) {
    showToast('不能和自己发起私聊');
    return;
  }
  if (!ensureVerifiedUser()) return;
  try {
    const res = await conversationApi.startConversation(Number(item.value.seller_id), Number(item.value.item_id));
    const conv = res.data;
    const peer = encodeURIComponent(JSON.stringify(conv.peer));
    const convItem = conv.item ? `&item=${encodeURIComponent(JSON.stringify(conv.item))}` : '';
    navigate(
      `/pages/messages/chat?conversation_id=${conv.conversation_id}&peer=${peer}${convItem}`,
    );
  } catch (error) {
    showToast(resolveErrorMessage(error, { default: '发起会话失败' }), 'warning');
  }
};

const goToSellerHome = (): void => {
  if (!item.value) return;
  navigate(`/pages/seller/home?id=${encodeURIComponent(String(item.value.seller_id))}`);
};

usePullDownRefresh(() => fetchDetail());

onMounted(() => {
  void fetchDetail();
});
</script>

<style scoped>
.detail-page {
  display: flex;
  flex-direction: column;
  padding-bottom: 140rpx;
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

.favorite-btn {
  width: 190rpx;
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 0 20rpx;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  background: #fdfbf6;
  color: #3b352e;
  font-size: 28rpx;
  font-weight: 600;
}

.favorite-btn--active {
  border-color: #e5d5c0;
  background: #f6ebdd;
  color: #a2622a;
}

.favorite-btn[disabled] {
  border-color: #e5e0d6;
  background: #f3f1e8;
  color: #a49e94;
  opacity: 1;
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

/* 卖家卡片 */
.seller-card {
  display: flex;
  align-items: flex-start;
  gap: 20rpx;
  margin-bottom: 18rpx;
}

.seller-card__avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: #f3f1e8;
  flex-shrink: 0;
}

.seller-card__avatar-placeholder {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: #e5e0d6;
  flex-shrink: 0;
}

.seller-card__body {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  flex: 1;
  min-width: 0;
}

.seller-card__name {
  font-size: 28rpx;
  font-weight: 400;
  color: #1c1c1c;
}

.seller-card__stats {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.seller-card__deal-count {
  font-size: 22rpx;
  color: #736b61;
}

.seller-card__no-rating {
  font-size: 22rpx;
  color: #9b8f80;
}

.seller-actions {
  display: flex;
  gap: 12rpx;
  margin-bottom: 14rpx;
}

.seller-actions .paper-btn--sm {
  flex: 1;
}
</style>
