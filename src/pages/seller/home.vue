<template>
  <page-shell title="卖家主页" subtitle="查看卖家信息与在售商品">
    <!-- 加载中 -->
    <view v-if="!profile && !loadError" class="paper-panel">
      <empty-state title="加载中" description="正在获取卖家信息…" />
    </view>

    <!-- 加载失败 -->
    <view v-if="loadError" class="paper-panel">
      <empty-state title="加载失败" :description="errorMessage">
        <button class="paper-btn" style="margin-top: 24rpx" @click="backPage">返回</button>
      </empty-state>
    </view>

    <!-- 卖家信息 -->
    <view v-if="profile" class="paper-panel seller-profile-header">
      <view class="seller-profile-header__main">
        <image
          v-if="profile.avatar"
          class="seller-profile-header__avatar"
          :src="profile.avatar"
          mode="aspectFill"
        />
        <view v-else class="seller-profile-header__avatar-placeholder" />
        <view class="seller-profile-header__info">
          <text class="seller-profile-header__name">{{ profile.nickname }}</text>
          <text class="seller-profile-header__joined">
            {{ formatTimestamp(profile.joined_at) }} 加入
          </text>
        </view>
      </view>
    </view>

    <!-- 统计卡片 -->
    <view v-if="profile" class="paper-panel">
      <text class="paper-section-title">交易数据</text>
      <view class="stats-grid">
        <view class="stats-grid__item">
          <text class="stats-grid__value">
            <star-rating
              v-if="profile.stats.total_review_count > 0"
              :model-value="profile.stats.avg_rating"
              :size="'22rpx'"
            />
            <text v-else class="stats-grid__na">暂无</text>
          </text>
          <text class="stats-grid__label">综合评分</text>
        </view>
        <view class="stats-grid__item">
          <text class="stats-grid__value">{{ profile.stats.completed_order_count }}</text>
          <text class="stats-grid__label">已完成交易</text>
        </view>
        <view class="stats-grid__item">
          <text class="stats-grid__value">{{ profile.stats.on_sale_count }}</text>
          <text class="stats-grid__label">在售商品</text>
        </view>
      </view>

      <!-- 三维评分明细 -->
      <view v-if="profile.stats.total_review_count > 0" class="stats-detail">
        <view class="stats-detail__row">
          <text class="stats-detail__label">描述相符</text>
          <star-rating :model-value="profile.stats.avg_description_score" :size="'22rpx'" />
          <text class="stats-detail__num">{{ profile.stats.avg_description_score.toFixed(1) }}</text>
        </view>
        <view class="stats-detail__row">
          <text class="stats-detail__label">沟通态度</text>
          <star-rating :model-value="profile.stats.avg_communication_score" :size="'22rpx'" />
          <text class="stats-detail__num">
            {{ profile.stats.avg_communication_score.toFixed(1) }}
          </text>
        </view>
        <view class="stats-detail__row">
          <text class="stats-detail__label">发货速度</text>
          <star-rating :model-value="profile.stats.avg_fulfillment_score" :size="'22rpx'" />
          <text class="stats-detail__num">{{ profile.stats.avg_fulfillment_score.toFixed(1) }}</text>
        </view>
      </view>
    </view>

    <!-- 在售商品 -->
    <view v-if="profile" class="paper-panel">
      <text class="paper-section-title">在售商品</text>
      <!-- 空状态 -->
      <empty-state
        v-if="items.length === 0 && !itemsLoading"
        title="暂无在售商品"
        description="该卖家暂时没有正在出售的商品。"
      />
      <!-- 商品列表 -->
      <view v-else class="seller-items-list">
        <view
          v-for="sitem in items"
          :key="sitem.item_id"
          class="seller-item-row"
          @click="goToItem(sitem.item_id)"
        >
          <image
            v-if="sitem.cover_image"
            class="seller-item-row__cover"
            :src="sitem.cover_image"
            mode="aspectFill"
          />
          <view v-else class="seller-item-row__cover-placeholder" />
          <view class="seller-item-row__body">
            <text class="seller-item-row__name">{{ sitem.name }}</text>
            <text class="seller-item-row__price">{{ formatPrice(sitem.price) }}</text>
          </view>
          <text class="seller-item-row__arrow">›</text>
        </view>
      </view>
      <text v-if="itemsLoading" class="paper-hint" style="text-align: center; margin-top: 12rpx">
        加载中…
      </text>
    </view>

    <!-- 近期评价 -->
    <view v-if="profile" class="paper-panel">
      <text class="paper-section-title">近期评价（{{ profile.stats.total_review_count }}）</text>
      <empty-state
        v-if="reviews.length === 0 && !reviewsLoading"
        title="暂无评价"
        description="该卖家暂时没有收到评价。"
      />
      <view v-else class="reviews-list">
        <view v-for="rev in reviews" :key="rev.review_id" class="review-card">
          <view class="review-card__buyer">
            <text class="review-card__buyer-name">{{ rev.buyer.nickname }}</text>
            <star-rating
              :model-value="(rev.description_score + rev.communication_score + rev.fulfillment_score) / 3"
              :size="'20rpx'"
            />
          </view>
          <text v-if="rev.content" class="review-card__content">{{ rev.content }}</text>
          <text class="review-card__time">{{ formatTimestamp(rev.created_at) }}</text>
        </view>
      </view>
      <text
        v-if="reviewsLoading"
        class="paper-hint"
        style="text-align: center; margin-top: 12rpx"
      >
        加载中…
      </text>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { usePullDownRefresh } from '@/utils/usePullDownRefresh';
import PageShell from '@/components/user/page-shell.vue';
import EmptyState from '@/components/empty-state.vue';
import StarRating from '@/components/user/star-rating.vue';
import { sellerApi } from '@/services/api';
import { back, navigate } from '@/services/router';
import { formatPrice, formatTimestamp } from '@/utils/format';
import type { SellerPublicProfile, SellerPublicReview, SellerOnSaleItem } from '@/types/models';

const profile = ref<SellerPublicProfile | null>(null);
const loadError = ref(false);
const errorMessage = ref('');

const items = ref<SellerOnSaleItem[]>([]);
const itemsLoading = ref(false);

const reviews = ref<SellerPublicReview[]>([]);
const reviewsLoading = ref(false);

function getSellerId(): number | null {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as { options?: Record<string, string> };
  const idParam = current.options?.id;
  if (idParam === undefined) return null;
  const num = Number(idParam);
  return Number.isNaN(num) ? null : num;
}

async function fetchProfile(sellerId: number): Promise<void> {
  try {
    const response = await sellerApi.getPublicProfile(sellerId);
    profile.value = response.data;
  } catch {
    loadError.value = true;
    errorMessage.value = '无法获取卖家信息，卖家可能不存在或已被注销。';
  }
}

async function fetchItems(sellerId: number): Promise<void> {
  itemsLoading.value = true;
  try {
    const response = await sellerApi.getItems(sellerId, { page: 1, page_size: 20 });
    items.value = response.data.list;
  } catch {
    items.value = [];
  } finally {
    itemsLoading.value = false;
  }
}

async function fetchReviews(sellerId: number): Promise<void> {
  reviewsLoading.value = true;
  try {
    const response = await sellerApi.getReviews(sellerId, { page: 1, page_size: 5 });
    reviews.value = response.data.list;
  } catch {
    reviews.value = [];
  } finally {
    reviewsLoading.value = false;
  }
}

function goToItem(itemId: number): void {
  navigate(`/pages/items/detail?id=${encodeURIComponent(String(itemId))}`);
}

function backPage(): void {
  back();
}

function loadData(): void {
  const sellerId = getSellerId();
  if (sellerId === null) {
    loadError.value = true;
    errorMessage.value = '参数错误。';
    return;
  }
  void fetchProfile(sellerId);
  void fetchItems(sellerId);
  void fetchReviews(sellerId);
}

usePullDownRefresh(async () => {
  const sellerId = getSellerId();
  if (sellerId === null) return;
  await Promise.all([fetchProfile(sellerId), fetchItems(sellerId), fetchReviews(sellerId)]);
});

onMounted(() => {
  loadData();
});

onShow(() => {
  // 从其他页面返回时刷新商品和评价（档案不需要刷新）
  const sellerId = getSellerId();
  if (sellerId === null || profile.value === null) return;
  void fetchItems(sellerId);
  void fetchReviews(sellerId);
});
</script>

<style scoped>
/* 卖家头部 */
.seller-profile-header__main {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.seller-profile-header__avatar {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: #f3f1e8;
  flex-shrink: 0;
}

.seller-profile-header__avatar-placeholder {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: #e5e0d6;
  flex-shrink: 0;
}

.seller-profile-header__info {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.seller-profile-header__name {
  font-size: 32rpx;
  font-weight: 700;
  color: #1c1c1c;
}

.seller-profile-header__joined {
  font-size: 22rpx;
  color: #9b8f80;
}

/* 统计网格 */
.stats-grid {
  display: flex;
  justify-content: space-around;
  margin-bottom: 20rpx;
}

.stats-grid__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
}

.stats-grid__value {
  font-size: 28rpx;
  font-weight: 700;
  color: #1c1c1c;
}

.stats-grid__na {
  font-size: 22rpx;
  color: #9b8f80;
}

.stats-grid__label {
  font-size: 22rpx;
  color: #736b61;
}

/* 评分明细 */
.stats-detail {
  border-top: 1rpx solid #e5e0d6;
  padding-top: 18rpx;
}

.stats-detail__row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 8rpx;
}

.stats-detail__row:last-child {
  margin-bottom: 0;
}

.stats-detail__label {
  font-size: 24rpx;
  color: #736b61;
  width: 100rpx;
}

.stats-detail__num {
  font-size: 22rpx;
  color: #1c1c1c;
  font-weight: 600;
}

/* 在售商品列表 */
.seller-items-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.seller-item-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  cursor: pointer;
}

.seller-item-row__cover {
  width: 100rpx;
  height: 100rpx;
  border-radius: 6rpx;
  background: #f3f1e8;
  flex-shrink: 0;
}

.seller-item-row__cover-placeholder {
  width: 100rpx;
  height: 100rpx;
  border-radius: 6rpx;
  background: #e5e0d6;
  flex-shrink: 0;
}

.seller-item-row__body {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  flex: 1;
  min-width: 0;
}

.seller-item-row__name {
  font-size: 28rpx;
  font-weight: 600;
  color: #1c1c1c;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.seller-item-row__price {
  font-size: 26rpx;
  font-weight: 700;
  color: #b3261e;
}

.seller-item-row__arrow {
  font-size: 32rpx;
  color: #c4bfb2;
  flex-shrink: 0;
}

/* 评价列表 */
.reviews-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.review-card {
  border-bottom: 1rpx solid #e5e0d6;
  padding-bottom: 16rpx;
}

.review-card:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.review-card__buyer {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 8rpx;
}

.review-card__buyer-name {
  font-size: 24rpx;
  font-weight: 600;
  color: #3b352e;
}

.review-card__content {
  display: block;
  font-size: 24rpx;
  color: #1c1c1c;
  line-height: 1.6;
  margin-bottom: 6rpx;
}

.review-card__time {
  font-size: 20rpx;
  color: #9b8f80;
}
</style>
