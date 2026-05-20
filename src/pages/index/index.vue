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
          @confirm="applyCurrentFilter"
        />
        <button class="search-bar__button" @click="applyCurrentFilter">搜索</button>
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
            <view class="filter-chip">卖家信用：{{ sellerCreditLabel }}</view>
          </picker>
          <picker :range="publishTimeLabels" @change="handlePublishTimeChange">
            <view class="filter-chip">发布时间：{{ publishTimeLabel }}</view>
          </picker>
          <button
            v-for="option in moreFilterOptions"
            :key="option.value"
            class="filter-chip"
            :class="{ 'filter-chip--active': selectedMoreFilters.includes(option.value) }"
            @click="toggleMoreFilter(option.value)"
          >
            {{ option.label }}
          </button>
        </view>
      </scroll-view>
    </view>

    <view class="feed-space">
      <item-feed
        :loading="loading"
        :total-count="feedItems.length"
        :left-column-items="leftColumnItems"
        :right-column-items="rightColumnItems"
      />
    </view>

    <view class="bottom-tabs">
      <button class="bottom-tabs__item bottom-tabs__item--active">
        <text class="bottom-tabs__icon">⌂</text>
        <text>首页</text>
      </button>
      <button class="bottom-tabs__item" @click="showComingSoon('位置')">
        <text class="bottom-tabs__icon">⌖</text>
        <text>位置</text>
      </button>
      <button class="bottom-tabs__publish" @click="goTo('/pages/seller/edit')">
        <text class="bottom-tabs__publish-plus">+</text>
        <text>发布商品</text>
      </button>
      <button class="bottom-tabs__item" @click="goTo('/pages/messages/index')">
        <text class="bottom-tabs__icon">✉</text>
        <text>消息</text>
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
import ItemFeed from '@/components/item-feed.vue';
import { useItemFeed } from '@/composables/use-item-feed';
import { categoryOptions } from '@/constants/options';
import { showToast, useAppStore } from '@/store/app';
import type { ItemFilter } from '@/types/models';

type FeedType = 'following' | 'recommend';
type SellerCredit = '' | 'very_good' | 'excellent';
type PublishTime = '' | '12h' | '24h' | '2days' | '3days';
type MoreFilter = 'free_shipping' | 'new' | 'mismatch_return';

const store = useAppStore();
const activeFeed = ref<FeedType>('recommend');
const isNavExpanded = ref(false);
const selectedSellerCredit = ref<SellerCredit>('');
const selectedPublishTime = ref<PublishTime>('');
const selectedMoreFilters = ref<MoreFilter[]>([]);
const sellerCreditLabels = ['不限', '很好', '优秀'];
const publishTimeLabels = ['不限', '12h', '24h', '2days', '3days'];
const navCategories = ['', ...categoryOptions];
const moreFilterOptions: { label: string; value: MoreFilter }[] = [
  { label: '包邮', value: 'free_shipping' },
  { label: '全新', value: 'new' },
  { label: '描述不符包退', value: 'mismatch_return' },
];
const form = reactive({
  keyword: store.itemFilter.keyword,
  category: store.itemFilter.category,
});

const feedFilter = computed<ItemFilter>(() => ({
  ...store.itemFilter,
  keyword: form.keyword,
  category: form.category,
}));

const {
  loading,
  feedItems,
  leftColumnItems,
  rightColumnItems,
  fetchBaseItems,
  appendNextScreen,
  applyFilter,
} = useItemFeed({
  filter: feedFilter,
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

const applyCurrentFilter = (): void => {
  store.itemFilter.keyword = form.keyword;
  store.itemFilter.category = form.category;
  applyFilter();
};

const selectCategory = (category: string): void => {
  form.category = category;
  isNavExpanded.value = false;
  applyCurrentFilter();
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
  background: rgba(15, 23, 42, 0.9);
  border: 2rpx solid rgba(255, 255, 255, 0.12);
  border-radius: 36rpx;
  box-shadow: 0 18rpx 44rpx rgba(15, 23, 42, 0.26);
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
  color: #cbd5e1;
  background: transparent;
  border: 0;
  border-radius: 24rpx;
}

.bottom-tabs__item--active {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.12);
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
