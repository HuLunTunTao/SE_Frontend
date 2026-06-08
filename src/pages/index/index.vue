<template>
  <view class="home-page">
    <view class="home-top">
      <view class="search-bar">
        <text class="search-bar__icon">⌕</text>
        <input
          v-model="form.keyword"
          class="search-bar__input"
          placeholder="搜索商品、描述、卖家"
          confirm-type="search"
          @confirm="applyFilter"
        />
        <button class="search-bar__button" @click="applyFilter">搜索</button>
      </view>

      <view class="nav-row">
        <button
          class="nav-row__item"
          :class="{ 'nav-row__item--active': activeFeed === 'following' }"
          @click="activeFeed = 'following'"
        >
          关注
        </button>
        <button
          class="nav-row__item"
          :class="{ 'nav-row__item--active': activeFeed === 'recommend' }"
          @click="activeFeed = 'recommend'"
        >
          推荐
        </button>
        <button class="nav-row__toggle" @click="isNavExpanded = !isNavExpanded">
          {{ isNavExpanded ? '⌃' : '⌄' }}
        </button>
      </view>

      <view v-if="isNavExpanded" class="nav-dropdown">
        <button
          v-for="category in navCategories"
          :key="category"
          class="nav-dropdown__button"
          @click="selectCategory(category)"
        >
          {{ category || '全部' }}
        </button>
      </view>

      <scroll-view class="filter-strip" scroll-x>
        <view class="filter-strip__content">
          <picker :range="sellerCreditLabels" @change="handleSellerCreditChange">
            <view class="filter-chip"> 卖家信用：{{ sellerCreditLabel }} </view>
          </picker>
          <picker :range="publishTimeLabels" @change="handlePublishTimeChange">
            <view class="filter-chip"> 发布时间：{{ publishTimeLabel }} </view>
          </picker>
          <button
            v-for="option in moreFilterOptions"
            :key="option.value"
            class="filter-chip"
            :class="{
              'filter-chip--active': selectedMoreFilters.includes(option.value),
            }"
            @click="toggleMoreFilter(option.value)"
          >
            {{ option.label }}
          </button>
        </view>
      </scroll-view>
    </view>

    <view class="feed-space">
      <view v-if="loading && feedItems.length === 0" class="loading"> 加载中... </view>
      <empty-state
        v-else-if="feedItems.length === 0"
        title="暂无商品"
        description="换个筛选条件，或者先发布一件商品。"
      />
      <view v-else class="waterfall">
        <view class="waterfall__column">
          <view
            v-for="entry in leftColumnItems"
            :key="entry.render_id"
            class="post-card post-card--left"
            @click="goTo(`/pages/items/detail?id=${entry.item_id}`)"
          >
            <image class="post-card__image" :src="entry.cover" mode="aspectFill" />
            <view class="post-card__body">
              <text class="post-card__title">{{ entry.name }}</text>
              <text class="post-card__meta"> {{ entry.category }} · {{ entry.condition }} </text>
              <view class="post-card__footer">
                <text class="post-card__price">{{ formatPrice(entry.price) }}</text>
                <status-tag
                  :label="itemStatusLabelMap[entry.status]"
                  :tone="entry.status === 'on_sale' ? 'success' : 'warning'"
                />
              </view>
              <text class="post-card__seller">
                {{ entry.seller_name }} ·
                {{ formatTimestamp(entry.created_at) }}
              </text>
            </view>
          </view>
        </view>

        <view class="waterfall__column waterfall__column--right">
          <view
            v-for="entry in rightColumnItems"
            :key="entry.render_id"
            class="post-card post-card--right"
            @click="goTo(`/pages/items/detail?id=${entry.item_id}`)"
          >
            <image class="post-card__image" :src="entry.cover" mode="aspectFill" />
            <view class="post-card__body">
              <text class="post-card__title">{{ entry.name }}</text>
              <text class="post-card__meta"> {{ entry.category }} · {{ entry.condition }} </text>
              <view class="post-card__footer">
                <text class="post-card__price">{{ formatPrice(entry.price) }}</text>
                <status-tag
                  :label="itemStatusLabelMap[entry.status]"
                  :tone="entry.status === 'on_sale' ? 'success' : 'warning'"
                />
              </view>
              <text class="post-card__seller">
                {{ entry.seller_name }} ·
                {{ formatTimestamp(entry.created_at) }}
              </text>
            </view>
          </view>
        </view>
      </view>
      <view v-if="loading && feedItems.length > 0" class="loading"> 正在加载下一屏... </view>
    </view>

    <view class="bottom-tabs">
      <button class="bottom-tabs__item bottom-tabs__item--active">
        <text class="bottom-tabs__icon">⌂</text>
        <text>首页</text>
      </button>
      <button class="bottom-tabs__item" @click="showComingSoon('消息')">
        <text class="bottom-tabs__icon">✉</text>
        <text>消息</text>
      </button>
      <button class="bottom-tabs__publish" @click="goTo('/pages/seller/edit')">
        <text class="bottom-tabs__publish-plus">+</text>
        <text>发布</text>
      </button>
      <button class="bottom-tabs__item" @click="goTo('/pages/orders/list?role=buyer')">
        <text class="bottom-tabs__icon">☰</text>
        <text>订单</text>
      </button>
      <button class="bottom-tabs__item" @click="goTo('/pages/profile/index')">
        <text class="bottom-tabs__icon">◉</text>
        <text>我的</text>
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onReachBottom } from '@dcloudio/uni-app';
import { computed, onMounted, reactive, ref } from 'vue';
import EmptyState from '@/components/empty-state.vue';
import StatusTag from '@/components/status-tag.vue';
import { categoryOptions, itemStatusLabelMap } from '@/constants/options';
import { ensureLoggedIn, ensureVerifiedUser } from '@/services/authGuard';
import { itemApi } from '@/services/mockApi';
import { showToast, useAppStore } from '@/store/app';
import type { ItemSummary } from '@/types/models';
import { formatPrice, formatTimestamp } from '@/utils/format';

type FeedType = 'following' | 'recommend';
type SellerCredit = '' | 'very_good' | 'excellent';
type PublishTime = '' | '12h' | '24h' | '2days' | '3days';
type MoreFilter = 'free_shipping' | 'new' | 'mismatch_return';
type FeedItem = ItemSummary & {
  render_id: string;
};

const PAGE_SIZE = 8;
const store = useAppStore();
const loading = ref(false);
const baseItems = ref<ItemSummary[]>([]);
const feedItems = ref<FeedItem[]>([]);
const currentPage = ref(0);
const activeFeed = ref<FeedType>('recommend');
const isNavExpanded = ref(false);
const selectedSellerCredit = ref<SellerCredit>('');
const selectedPublishTime = ref<PublishTime>('');
const selectedMoreFilters = ref<MoreFilter[]>([]);
const sellerCreditLabels = ['不限', '很好', '优秀'];
const publishTimeLabels = ['不限', '12h', '24h', '2days', '3days'];
const navCategories = ['', ...categoryOptions];
const moreFilterOptions: {
  label: string;
  value: MoreFilter;
}[] = [
  { label: '包邮', value: 'free_shipping' },
  { label: '全新', value: 'new' },
  { label: '描述不符包退', value: 'mismatch_return' },
];
const form = reactive({
  keyword: store.itemFilter.keyword,
  category: store.itemFilter.category,
});

const sellerCreditLabel = computed(() => {
  if (selectedSellerCredit.value === 'very_good') {
    return '很好';
  }
  if (selectedSellerCredit.value === 'excellent') {
    return '优秀';
  }
  return '不限';
});

const publishTimeLabel = computed(() => {
  if (selectedPublishTime.value.length === 0) {
    return '不限';
  }
  return selectedPublishTime.value;
});

const decoratedItems = computed(() => {
  const keyword = form.keyword.trim();
  return baseItems.value.filter((item) => {
    const keywordMatched =
      keyword.length === 0 ||
      item.name.includes(keyword) ||
      item.category.includes(keyword) ||
      item.seller_name.includes(keyword);
    const categoryMatched = form.category.length === 0 || item.category === form.category;
    return keywordMatched && categoryMatched;
  });
});

const leftColumnItems = computed(() => feedItems.value.filter((_, index) => index % 2 === 0));
const rightColumnItems = computed(() => feedItems.value.filter((_, index) => index % 2 === 1));

const fetchBaseItems = async (): Promise<void> => {
  loading.value = true;
  store.itemFilter.keyword = '';
  store.itemFilter.category = '';
  const response = await itemApi.getItems(store.itemFilter);
  baseItems.value = response.data.list;
  feedItems.value = [];
  currentPage.value = 0;
  appendNextScreen();
  loading.value = false;
};

const appendNextScreen = (): void => {
  if (decoratedItems.value.length === 0) {
    feedItems.value = [];
    return;
  }
  const nextPage = currentPage.value + 1;
  const nextItems = Array.from({ length: PAGE_SIZE }, (_, index) => {
    const sourceIndex = (currentPage.value * PAGE_SIZE + index) % decoratedItems.value.length;
    const source = decoratedItems.value[sourceIndex] ?? decoratedItems.value[0];
    return {
      ...source,
      render_id: `${source.item_id}_${nextPage}_${index}`,
    };
  });
  feedItems.value = [...feedItems.value, ...nextItems];
  currentPage.value = nextPage;
};

const applyFilter = (): void => {
  store.itemFilter.keyword = form.keyword;
  store.itemFilter.category = form.category;
  feedItems.value = [];
  currentPage.value = 0;
  appendNextScreen();
};

const selectCategory = (category: string): void => {
  form.category = category;
  isNavExpanded.value = false;
  applyFilter();
};

const handleSellerCreditChange = (event: { detail: { value: string } }): void => {
  const index = Number(event.detail.value);
  selectedSellerCredit.value = index === 1 ? 'very_good' : index === 2 ? 'excellent' : '';
};

const handlePublishTimeChange = (event: { detail: { value: string } }): void => {
  const index = Number(event.detail.value);
  selectedPublishTime.value =
    index === 1 ? '12h' : index === 2 ? '24h' : index === 3 ? '2days' : index === 4 ? '3days' : '';
};

const toggleMoreFilter = (value: MoreFilter): void => {
  selectedMoreFilters.value = selectedMoreFilters.value.includes(value)
    ? selectedMoreFilters.value.filter((item) => item !== value)
    : [...selectedMoreFilters.value, value];
};

const requiresVerifiedUser = (url: string): boolean =>
  url.startsWith('/pages/seller/') ||
  url.startsWith('/pages/orders/') ||
  url.startsWith('/pages/wallet/');

const requiresLoggedIn = (url: string): boolean => url.startsWith('/pages/profile/');

const goTo = (url: string): void => {
  if (requiresVerifiedUser(url) && !ensureVerifiedUser(url)) {
    return;
  }
  if (requiresLoggedIn(url) && !ensureLoggedIn(url)) {
    return;
  }
  void uni.navigateTo({ url });
};

const showComingSoon = (label: string): void => {
  showToast(`${label}功能待接入`, 'warning');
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
});
</script>

<style scoped lang="scss">
.home-page {
  min-height: 100vh;
  padding-bottom: 150rpx;
  background:
    radial-gradient(circle at 12% 12%, rgba(20, 184, 166, 0.16), transparent 30%),
    linear-gradient(180deg, #eefbf8 0%, #f5f7fb 36%, #f8fafc 100%);
}

.home-top {
  position: sticky;
  top: 0;
  z-index: 10;
  min-height: 20vh;
  padding: 24rpx 28rpx 18rpx;
  background: rgba(248, 250, 252, 0.94);
  border-bottom: 2rpx solid rgba(226, 232, 240, 0.82);
  backdrop-filter: blur(20rpx);
}

.search-bar {
  display: flex;
  gap: 14rpx;
  align-items: center;
  min-height: 86rpx;
  padding: 0 12rpx 0 22rpx;
  background: #ffffff;
  border: 2rpx solid #ccfbf1;
  border-radius: 999rpx;
  box-shadow: 0 12rpx 32rpx rgba(15, 118, 110, 0.1);
}

.search-bar__icon {
  font-size: 34rpx;
  color: #0f766e;
}

.search-bar__input {
  flex: 1;
  height: 86rpx;
  font-size: 28rpx;
}

.search-bar__button {
  width: 124rpx;
  height: 62rpx;
  margin: 0;
  font-size: 24rpx;
  line-height: 62rpx;
  color: #ffffff;
  background: #0f766e;
  border: 0;
  border-radius: 999rpx;
}

.nav-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  margin-top: 18rpx;
}

.nav-row__item {
  flex: 1;
  height: 64rpx;
  margin: 0;
  font-size: 28rpx;
  color: #64748b;
  background: transparent;
  border: 0;
  border-radius: 999rpx;
}

.nav-row__item--active {
  font-weight: 800;
  color: #0f172a;
  background: #ffffff;
  box-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.08);
}

.nav-row__toggle {
  width: 72rpx;
  height: 64rpx;
  margin: 0;
  font-size: 34rpx;
  line-height: 64rpx;
  color: #0f766e;
  background: #ecfdf5;
  border: 0;
  border-radius: 50%;
}

.nav-dropdown {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
  padding: 18rpx;
  margin-top: 16rpx;
  background: #ffffff;
  border-radius: 24rpx;
  box-shadow: 0 14rpx 32rpx rgba(15, 23, 42, 0.08);
}

.nav-dropdown__button {
  min-width: 120rpx;
  height: 58rpx;
  margin: 0;
  font-size: 24rpx;
  line-height: 58rpx;
  color: #334155;
  background: #f8fafc;
  border: 0;
  border-radius: 999rpx;
}

.filter-strip {
  width: 100%;
  margin-top: 16rpx;
  white-space: nowrap;
}

.filter-strip__content {
  display: inline-flex;
  gap: 12rpx;
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  height: 58rpx;
  padding: 0 20rpx;
  margin: 0;
  font-size: 23rpx;
  line-height: 58rpx;
  color: #475569;
  background: #ffffff;
  border: 2rpx solid #e2e8f0;
  border-radius: 999rpx;
}

.filter-chip--active {
  color: #0f766e;
  background: #ecfdf5;
  border-color: #5eead4;
}

.feed-space {
  padding: 24rpx 24rpx 0;
}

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

.loading {
  padding: 36rpx 0;
  color: #64748b;
  text-align: center;
}

.bottom-tabs {
  position: fixed;
  right: 24rpx;
  bottom: 24rpx;
  left: 24rpx;
  z-index: 20;
  display: grid;
  grid-template-columns: 1fr 1fr 1.28fr 1fr 1fr;
  gap: 10rpx;
  align-items: end;
  padding: 14rpx;
  background: #ffffff;
  border: 2rpx solid rgba(226, 232, 240, 0.82);
  border-radius: 36rpx;
  box-shadow: 0 18rpx 44rpx rgba(15, 23, 42, 0.12);
}

.bottom-tabs__item,
.bottom-tabs__publish {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 86rpx;
  padding: 0;
  margin: 0;
  font-size: 21rpx;
  line-height: 1.2;
  color: #0f766e;
  background: transparent;
  border: 0;
  border-radius: 24rpx;
}

.bottom-tabs__item--active {
  color: #0f766e;
  background: rgba(15, 118, 110, 0.08);
}

.bottom-tabs__icon {
  margin-bottom: 6rpx;
  font-size: 30rpx;
}

.bottom-tabs__publish {
  height: 106rpx;
  color: #ffffff;
  background: linear-gradient(135deg, #0f766e, #22c55e);
  box-shadow: 0 14rpx 32rpx rgba(34, 197, 94, 0.32);
  transform: translateY(-18rpx);
}

.bottom-tabs__publish-plus {
  font-size: 42rpx;
  font-weight: 900;
  line-height: 1;
}
</style>
