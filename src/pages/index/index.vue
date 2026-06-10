<template>
  <view class="home-page">
    <view class="home-top">
      <view class="home-heading">
        <view class="home-heading__copy">
          <text class="home-heading__kicker">校园二手交易</text>
          <text class="home-heading__title">禾易遗</text>
          <text class="home-heading__subtitle">在校内慢慢淘，清楚地买卖。</text>
        </view>
        <view class="home-heading__seal">
          <text>CAU</text>
        </view>
      </view>

      <view class="control-card">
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

        <view class="feed-switch">
          <button
            class="feed-switch__item"
            :class="{ 'feed-switch__item--active': activeFeed === 'recommend' }"
            @click="activeFeed = 'recommend'"
          >
            推荐
          </button>
          <button
            class="feed-switch__item"
            :class="{ 'feed-switch__item--active': activeFeed === 'following' }"
            @click="activeFeed = 'following'"
          >
            关注
          </button>
          <button class="feed-switch__more" @click="isNavExpanded = !isNavExpanded">
            {{ categoryLabel }}
          </button>
        </view>

        <view v-if="isNavExpanded" class="nav-dropdown">
          <button
            v-for="category in navCategories"
            :key="category"
            class="nav-dropdown__button"
            :class="{ 'nav-dropdown__button--active': form.category === category }"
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
  </view>
</template>

<script setup lang="ts">
import { onReachBottom } from '@dcloudio/uni-app';
import { computed, onMounted, reactive, ref } from 'vue';
import EmptyState from '@/components/empty-state.vue';
import StatusTag from '@/components/status-tag.vue';
import { categoryOptions, itemStatusLabelMap } from '@/constants/options';
import { itemApi } from '@/services/api';
import { navigate } from '@/services/router';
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

const categoryLabel = computed(() => (form.category.length === 0 ? '全部分类' : form.category));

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
  try {
    store.itemFilter.keyword = '';
    store.itemFilter.category = '';
    const response = await itemApi.getItems(store.itemFilter);
    baseItems.value = response.data.list;
    feedItems.value = [];
    currentPage.value = 0;
    appendNextScreen();
  } catch {
    baseItems.value = [];
    feedItems.value = [];
    currentPage.value = 0;
    showToast('商品加载失败，请稍后重试', 'warning');
  } finally {
    loading.value = false;
  }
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

const goTo = (url: string): void => {
  navigate(url);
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
  padding-bottom: 76rpx;
  background: #f3f1e8;
}

.home-page button {
  padding: 0;
  margin: 0;
  line-height: 1.2;
}

.home-page button::after {
  border: 0;
}

.home-top {
  position: sticky;
  top: 0;
  z-index: 10;
  padding: 28rpx 30rpx 22rpx;
  background: #f3f1e8;
  border-bottom: 2rpx solid #e5e0d6;
}

.home-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 2rpx 2rpx 24rpx;
}

.home-heading__copy {
  flex: 1;
}

.home-heading__kicker,
.home-heading__title,
.home-heading__subtitle {
  display: block;
}

.home-heading__kicker {
  font-size: 22rpx;
  line-height: 1.4;
  color: #00873c;
}

.home-heading__title {
  margin-top: 6rpx;
  font-size: 48rpx;
  font-weight: 800;
  line-height: 1.16;
  color: #1c1c1c;
}

.home-heading__subtitle {
  margin-top: 10rpx;
  font-size: 24rpx;
  line-height: 1.5;
  color: #736b61;
}

.home-heading__seal {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 82rpx;
  height: 82rpx;
  margin-left: 24rpx;
  color: #00873c;
  background: #e8f3ec;
  border: 2rpx solid #c8dcca;
  border-radius: 8rpx;
  font-size: 22rpx;
  font-weight: 700;
}

.control-card {
  padding: 22rpx;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 10rpx;
}

.search-bar {
  display: flex;
  align-items: center;
  min-height: 82rpx;
  padding: 0 10rpx 0 20rpx;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 8rpx;
}

.search-bar__icon {
  width: 42rpx;
  font-size: 32rpx;
  color: #00873c;
}

.search-bar__input {
  flex: 1;
  height: 82rpx;
  padding: 0 16rpx;
  font-size: 27rpx;
  color: #1c1c1c;
}

.search-bar__button {
  width: 112rpx;
  height: 58rpx;
  font-size: 24rpx;
  line-height: 58rpx;
  color: #ffffff;
  background: #00873c;
  border: 0;
  border-radius: 6rpx;
}

.feed-switch {
  display: flex;
  align-items: center;
  margin-top: 18rpx;
  border: 2rpx solid #e5e0d6;
  border-radius: 8rpx;
  overflow: hidden;
}

.feed-switch__item,
.feed-switch__more {
  flex: 1;
  height: 66rpx;
  font-size: 26rpx;
  color: #3b352e;
  background: transparent;
  border: 0;
  border-radius: 0;
}

.feed-switch__item--active {
  font-weight: 700;
  color: #00873c;
  background: #e8f3ec;
}

.feed-switch__more {
  max-width: 180rpx;
  padding: 0 16rpx;
  color: #736b61;
  border-left: 2rpx solid #e5e0d6;
}

.nav-dropdown {
  display: flex;
  flex-wrap: wrap;
  padding: 14rpx 0 0;
  margin-right: -12rpx;
  background: #ffffff;
  border-top: 2rpx solid #e5e0d6;
  margin-top: 18rpx;
}

.nav-dropdown__button {
  min-width: 118rpx;
  height: 56rpx;
  margin: 0 12rpx 12rpx 0;
  font-size: 24rpx;
  line-height: 56rpx;
  color: #3b352e;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
}

.nav-dropdown__button--active {
  color: #00873c;
  background: #e8f3ec;
  border-color: #c8dcca;
}

.filter-strip {
  width: 100%;
  margin-top: 18rpx;
  white-space: nowrap;
}

.filter-strip__content {
  display: inline-flex;
  padding-right: 22rpx;
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  height: 56rpx;
  padding: 0 18rpx;
  margin: 0 12rpx 0 0;
  font-size: 23rpx;
  line-height: 56rpx;
  color: #736b61;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
}

.filter-chip--active {
  color: #00873c;
  background: #e8f3ec;
  border-color: #c8dcca;
}

.feed-space {
  padding: 28rpx 28rpx 0;
}

.waterfall {
  display: flex;
  align-items: flex-start;
  max-width: 720rpx;
  margin: 0 auto;
}

.waterfall__column {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.waterfall__column--right {
  margin-left: 20rpx;
  padding-top: 44rpx;
}

.post-card {
  overflow: hidden;
  margin-bottom: 22rpx;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 8rpx;
  box-shadow: 0 8rpx 18rpx rgba(120, 113, 108, 0.08);
}

.post-card--left:nth-child(2n) {
  transform: translateY(12rpx);
}

.post-card--right:nth-child(2n + 1) {
  transform: translateY(-8rpx);
}

.post-card__image {
  width: 100%;
  height: 222rpx;
  background: #e5e0d6;
}

.post-card__body {
  display: flex;
  flex-direction: column;
  padding: 20rpx;
}

.post-card__title {
  font-size: 27rpx;
  font-weight: 700;
  line-height: 1.35;
  color: #1c1c1c;
}

.post-card__meta,
.post-card__seller {
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.4;
  color: #736b61;
}

.post-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 14rpx;
}

.post-card__price {
  font-size: 30rpx;
  font-weight: 800;
  color: #b3261e;
}

.loading {
  padding: 36rpx 0;
  color: #736b61;
  text-align: center;
}
</style>
