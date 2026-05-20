<template>
  <view>
    <view v-if="loading && totalCount === 0" class="loading">加载中...</view>
    <empty-state v-else-if="totalCount === 0" :title="emptyTitle" :description="emptyDescription" />
    <view v-else class="waterfall">
      <view class="waterfall__column">
        <view
          v-for="entry in leftColumnItems"
          :key="entry.render_id"
          class="post-card post-card--left"
          @click="goToDetail(entry.item_id)"
        >
          <image class="post-card__image" :src="entry.cover" mode="aspectFill" />
          <view class="post-card__body">
            <text class="post-card__title">{{ entry.name }}</text>
            <text class="post-card__meta">{{ entry.category }} · {{ entry.condition }}</text>
            <view class="post-card__footer">
              <text class="post-card__price">{{ formatPrice(entry.price) }}</text>
              <status-tag
                :label="itemStatusLabelMap[entry.status]"
                :tone="entry.status === 'on_sale' ? 'success' : 'warning'"
              />
            </view>
            <text class="post-card__seller">
              {{ entry.seller_name }} · {{ formatTimestamp(entry.created_at) }}
            </text>
          </view>
        </view>
      </view>

      <view class="waterfall__column waterfall__column--right">
        <view
          v-for="entry in rightColumnItems"
          :key="entry.render_id"
          class="post-card post-card--right"
          @click="goToDetail(entry.item_id)"
        >
          <image class="post-card__image" :src="entry.cover" mode="aspectFill" />
          <view class="post-card__body">
            <text class="post-card__title">{{ entry.name }}</text>
            <text class="post-card__meta">{{ entry.category }} · {{ entry.condition }}</text>
            <view class="post-card__footer">
              <text class="post-card__price">{{ formatPrice(entry.price) }}</text>
              <status-tag
                :label="itemStatusLabelMap[entry.status]"
                :tone="entry.status === 'on_sale' ? 'success' : 'warning'"
              />
            </view>
            <text class="post-card__seller">
              {{ entry.seller_name }} · {{ formatTimestamp(entry.created_at) }}
            </text>
          </view>
        </view>
      </view>
    </view>

    <view v-if="loading && totalCount > 0" class="loading">正在加载下一屏...</view>
  </view>
</template>

<script setup lang="ts">
import EmptyState from '@/components/empty-state.vue';
import StatusTag from '@/components/status-tag.vue';
import { itemStatusLabelMap } from '@/constants/options';
import type { ItemId, ItemSummary } from '@/types/models';
import { formatPrice, formatTimestamp } from '@/utils/format';

type FeedEntry = ItemSummary & {
  render_id: string;
};

const props = defineProps<{
  loading: boolean;
  totalCount: number;
  leftColumnItems: FeedEntry[];
  rightColumnItems: FeedEntry[];
  emptyTitle?: string;
  emptyDescription?: string;
}>();

const emptyTitle = props.emptyTitle ?? '暂无商品';
const emptyDescription = props.emptyDescription ?? '换个条件试试，或者先发布一件商品。';

const goToDetail = (itemId: ItemId): void => {
  void uni.navigateTo({ url: `/pages/items/detail?id=${itemId}` });
};
</script>

<style scoped lang="scss">
.waterfall {
  display: flex;
  gap: 20rpx;
  align-items: flex-start;
  max-width: 720rpx;
  margin: 0 auto;
}

.waterfall__column {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 22rpx;
}

.waterfall__column--right {
  padding-top: 44rpx;
}

.post-card {
  overflow: hidden;
  background: #ffffff;
  border: 2rpx solid rgba(226, 232, 240, 0.8);
  border-radius: 28rpx;
  box-shadow: 0 16rpx 34rpx rgba(15, 23, 42, 0.07);
}

.post-card--left:nth-child(2n) {
  transform: translateY(18rpx);
}

.post-card--right:nth-child(2n + 1) {
  transform: translateY(-10rpx);
}

.post-card__image {
  width: 100%;
  height: 230rpx;
  background: #e2e8f0;
}

.post-card__body {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  padding: 18rpx;
}

.post-card__title {
  font-size: 28rpx;
  font-weight: 800;
  line-height: 1.35;
  color: #0f172a;
}

.post-card__meta,
.post-card__seller {
  font-size: 22rpx;
  line-height: 1.4;
  color: #64748b;
}

.post-card__footer {
  display: flex;
  gap: 10rpx;
  align-items: center;
  justify-content: space-between;
}

.post-card__price {
  font-size: 30rpx;
  font-weight: 900;
  color: #ef4444;
}
</style>
