<template>
  <view class="profile-page">
    <view class="profile-header">
      <view class="profile-header__main" @click="goTo('/pages/profile/nickname')">
        <image class="profile-header__avatar" :src="user?.avatar" mode="aspectFill" />
        <view class="profile-header__content">
          <text class="profile-header__label">我的</text>
          <text class="profile-header__name">{{ user?.nickname || '未登录用户' }}</text>
          <text class="profile-header__action">设置昵称 ></text>
        </view>
      </view>
      <view class="profile-header__actions">
        <button class="profile-header__button" @click="goTo('/pages/profile/help')">帮助</button>
        <button
          class="profile-header__button profile-header__button--strong"
          @click="goTo('/pages/profile/settings')"
        >
          设置
        </button>
      </view>
    </view>

    <view class="card">
      <view class="section-head">
        <text class="section-title">我的交易</text>
        <text class="section-head__meta">快速查看发布与成交状态</text>
      </view>
      <view class="trade-grid">
        <button class="trade-grid__item" @click="goTo('/pages/seller/items')">
          <text class="trade-grid__icon">▣</text>
          <text class="trade-grid__title">我发布的</text>
        </button>
        <button class="trade-grid__item" @click="goTo('/pages/orders/list?role=seller')">
          <text class="trade-grid__icon">↗</text>
          <text class="trade-grid__title">我的卖出的</text>
        </button>
        <button class="trade-grid__item" @click="goTo('/pages/orders/list?role=buyer')">
          <text class="trade-grid__icon">↙</text>
          <text class="trade-grid__title">我买到的</text>
        </button>
      </view>

      <view v-if="stats" class="stats-grid">
        <view class="stats-card">
          <text class="stats-card__value">{{ stats.on_sale_count }}</text>
          <text class="stats-card__label">在售商品</text>
        </view>
        <view class="stats-card">
          <text class="stats-card__value">{{ stats.completed_order_count }}</text>
          <text class="stats-card__label">已售出</text>
        </view>
        <view class="stats-card">
          <text class="stats-card__value">{{ formatPrice(stats.total_gmv) }}</text>
          <text class="stats-card__label">成交总额</text>
        </view>
        <view class="stats-card">
          <text class="stats-card__value">{{ stats.in_progress_order_count }}</text>
          <text class="stats-card__label">进行中</text>
        </view>
      </view>
    </view>

    <view class="recommend-section">
      <view class="recommend-section__head">
        <text class="section-title">推荐</text>
        <text class="recommend-section__meta">与你首页推荐保持一致</text>
      </view>
      <item-feed
        :loading="loading"
        :total-count="feedItems.length"
        :left-column-items="leftColumnItems"
        :right-column-items="rightColumnItems"
        empty-title="暂无推荐"
        empty-description="当前还没有可展示的商品。"
      />
    </view>

    <app-bottom-tabs active-tab="profile" />
  </view>
</template>

<script setup lang="ts">
import { onReachBottom } from '@dcloudio/uni-app';
import { computed, onMounted, ref } from 'vue';
import AppBottomTabs from '@/components/app-bottom-tabs.vue';
import ItemFeed from '@/components/item-feed.vue';
import { useItemFeed } from '@/composables/use-item-feed';
import { api } from '@/services/apiProvider';
import { useAppStore } from '@/store/app';
import type { ItemFilter, SellerStatistics } from '@/types/models';
import { formatPrice } from '@/utils/format';

const store = useAppStore();
const user = computed(() => store.user);
const stats = ref<SellerStatistics | null>(null);
const feedFilter = computed<ItemFilter>(() => ({
  keyword: '',
  category: '',
  minPrice: store.itemFilter.minPrice,
  maxPrice: store.itemFilter.maxPrice,
  sortBy: store.itemFilter.sortBy,
  status: store.itemFilter.status,
}));

const { loading, feedItems, leftColumnItems, rightColumnItems, fetchBaseItems, appendNextScreen } =
  useItemFeed({
    filter: feedFilter,
  });

const goTo = (url: string): void => {
  void uni.navigateTo({ url });
};

const fetchStats = async (): Promise<void> => {
  try {
    stats.value = await api.user.getMyStatistics();
  } catch {
    stats.value = null;
  }
};

onReachBottom(() => {
  if (loading.value) {
    return;
  }
  loading.value = true;
  setTimeout(() => {
    appendNextScreen();
    loading.value = false;
  }, 260);
});

onMounted(() => {
  void fetchBaseItems();
  void fetchStats();
});
</script>

<style scoped lang="scss">
.profile-page {
  min-height: 100vh;
  padding: 28rpx 24rpx 150rpx;
  background:
    radial-gradient(circle at top right, rgba(15, 118, 110, 0.18), transparent 28%),
    linear-gradient(180deg, #f0fdfa 0%, #f8fafc 42%, #f8fafc 100%);
}

.profile-header {
  position: sticky;
  top: 0;
  z-index: 12;
  display: flex;
  gap: 20rpx;
  align-items: flex-start;
  justify-content: space-between;
  padding: 12rpx 0 26rpx;
  margin-bottom: 18rpx;
  background: linear-gradient(180deg, rgba(240, 253, 250, 0.96), rgba(248, 250, 252, 0.92));
  backdrop-filter: blur(18rpx);
}

.profile-header__main {
  display: flex;
  gap: 18rpx;
  align-items: center;
  min-width: 0;
}

.profile-header__avatar {
  width: 104rpx;
  height: 104rpx;
  border: 4rpx solid rgba(255, 255, 255, 0.9);
  border-radius: 32rpx;
  box-shadow: 0 16rpx 30rpx rgba(15, 23, 42, 0.12);
}

.profile-header__content {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}

.profile-header__label,
.profile-header__action {
  font-size: 22rpx;
  color: #64748b;
}

.profile-header__name {
  font-size: 40rpx;
  font-weight: 800;
  color: #0f172a;
}

.profile-header__actions {
  display: flex;
  gap: 12rpx;
  align-items: center;
}

.profile-header__button {
  height: 68rpx;
  padding: 0 24rpx;
  margin: 0;
  font-size: 24rpx;
  color: #0f172a;
  background: rgba(255, 255, 255, 0.84);
  border: 2rpx solid rgba(203, 213, 225, 0.8);
  border-radius: 999rpx;
}

.profile-header__button--strong {
  color: #ffffff;
  background: #0f766e;
  border-color: #0f766e;
}

.section-head,
.recommend-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18rpx;
}

.section-head__meta,
.recommend-section__meta {
  font-size: 22rpx;
  color: #64748b;
}

.trade-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18rpx;
}

.trade-grid__item {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  align-items: flex-start;
  justify-content: center;
  min-height: 176rpx;
  padding: 24rpx 22rpx;
  margin: 0;
  text-align: left;
  background: linear-gradient(160deg, #ffffff, #f8fafc);
  border: 2rpx solid #dbeafe;
  border-radius: 28rpx;
}

.trade-grid__icon {
  font-size: 34rpx;
  color: #0f766e;
}

.trade-grid__title {
  font-size: 28rpx;
  font-weight: 700;
  line-height: 1.4;
  color: #0f172a;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 18rpx;
}

.stats-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  padding: 18rpx 8rpx;
  background: #f0fdfa;
  border-radius: 18rpx;
}

.stats-card__value {
  font-size: 30rpx;
  font-weight: 800;
  color: #0f766e;
}

.stats-card__label {
  font-size: 20rpx;
  color: #64748b;
}

.recommend-section {
  margin-top: 28rpx;
}
</style>
