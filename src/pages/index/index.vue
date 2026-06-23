<template>
  <view class="home-page">
    <view class="home-top">
      <view class="home-heading">
        <view class="home-heading__copy">
          <text class="home-heading__kicker">校园二手交易</text>
          <text class="home-heading__title">禾易遗</text>
          <text class="home-heading__subtitle">在校内慢慢淘，清楚地买卖。</text>
        </view>
        <view class="home-heading__seal" @click="goAiChat">
          <text>问AI</text>
        </view>
      </view>

      <view class="control-card" :class="{ 'control-card--search': isSearchMode }">
        <view class="search-bar" :class="{ 'search-bar--searching': isSearchMode }">
          <text class="search-bar__icon">⌕</text>
          <view class="search-bar__input-wrap">
            <input
              v-model="form.keyword"
              class="search-bar__input"
              :placeholder="isSearchFocused ? '' : (placeholderVisible ? ' ' : '搜索商品、描述、卖家')"
              confirm-type="search"
              @focus="onSearchFocus"
              @blur="onSearchBlur"
              @input="onSearchInput"
              @confirm="applyFilter"
            />
            <view
              v-if="!isSearchFocused && !form.keyword"
              class="placeholder-overlay"
              :class="{ 'placeholder-overlay--hidden': !placeholderVisible }"
            >
              <text class="placeholder-overlay__text">{{ searchPlaceholder }}</text>
            </view>
          </view>
          <button
            class="search-bar__camera ui-button"
            :disabled="loading || imageSearchLoading"
            @click="startImageSearch"
          >
            识图
          </button>
          <!-- 搜索按钮始终可见 -->
          <button
            class="search-bar__button ui-button"
            :disabled="!form.keyword.trim()"
            @click="applyFilter"
          >
            搜索
          </button>
        </view>

        <view v-if="isImageSearchMode" class="image-search-banner">
          <text class="image-search-banner__text">正在展示识图搜索结果</text>
          <button class="image-search-banner__clear ui-button" @click="clearImageSearchResults">
            清除
          </button>
        </view>

        <view v-if="isSearchMode && !isImageSearchMode" class="search-banner">
          <view class="search-banner__left">
            <text class="search-banner__text">"{{ submittedKeyword }}" 的搜索结果</text>
            <text v-if="searchTotal > 0" class="search-banner__count">共 {{ searchTotal }} 件</text>
          </view>
          <button class="search-banner__clear ui-button" @click="clearSearch">清除</button>
        </view>

        <view class="control-row">
          <view class="feed-switch">
            <button
              class="feed-switch__item ui-button"
              :class="{ 'feed-switch__item--active': activeFeed === 'recommend' }"
              @click="activeFeed = 'recommend'"
            >
              推荐
            </button>
            <button
              class="feed-switch__item ui-button"
              :class="{ 'feed-switch__item--active': activeFeed === 'following' }"
              @click="activeFeed = 'following'"
            >
              关注
            </button>
          </view>
          <button class="filter-entry ui-button" @click="openFilterSheet">
            <text>筛选</text>
            <text v-if="activeFilterCount > 0" class="filter-entry__count">
              {{ activeFilterCount }}
            </text>
          </button>
        </view>

        <view class="location-bar">
          <button
            class="location-chip ui-button"
            :class="{ 'location-chip--active': store.itemFilter.tradeLocations.length === 0 }"
            @click="clearTradeLocations"
          >
            全部地点
          </button>
          <button
            v-for="location in directTradeLocations"
            :key="location.value"
            class="location-chip ui-button"
            :class="{
              'location-chip--active': store.itemFilter.tradeLocations.includes(location.value),
            }"
            @click="toggleTradeLocation(location.value)"
          >
            {{ location.label }}
          </button>
          <button class="location-chip location-chip--more ui-button" @click="openFilterSheet">
            更多
          </button>
        </view>
      </view>
    </view>

    <view class="feed-space">
      <view v-if="isSearchLoading && feedItems.length === 0" class="loading">正在搜索中…</view>
      <view v-else-if="loading && feedItems.length === 0" class="loading">加载中...</view>
      <empty-state
        v-else-if="feedItems.length === 0 && !isSearchMode"
        title="暂无商品"
        description="换个筛选条件，或者先发布一件商品。"
      />
      <empty-state
        v-else-if="feedItems.length === 0 && isSearchMode"
        title="暂时没有找到相关商品"
        description="试试更具体地描述需求，例如'想买一本大一高数教材'"
      />
      <view v-else class="waterfall">
        <view class="waterfall__column">
          <view
            v-for="entry in leftColumnItems"
            :key="entry.render_id"
            class="post-card post-card--left"
            hover-class="post-card--pressed"
            @click="goTo(`/pages/items/detail?id=${entry.item_id}`)"
          >
            <image
              class="post-card__image"
              :src="entry.cover"
              mode="aspectFill"
              :style="{ height: getImageHeight(entry.item_id) }"
            />
            <view class="post-card__body">
              <text class="post-card__title">{{ entry.name }}</text>
              <text class="post-card__meta"
                >{{ entry.category }} ·
                {{ conditionLabelMap[entry.condition] || entry.condition }}</text
              >
              <text
                v-if="getTimeLabel(entry.created_at)"
                class="time-tag"
                :class="getTimeLabel(entry.created_at)?.className"
              >
                {{ getTimeLabel(entry.created_at)?.text }}
              </text>
              <view class="post-card__locations">
                <text v-for="location in entry.trade_locations" :key="location">
                  {{ tradeLocationLabelMap[location] }}
                </text>
              </view>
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
            hover-class="post-card--pressed"
            @click="goTo(`/pages/items/detail?id=${entry.item_id}`)"
          >
            <image
              class="post-card__image"
              :src="entry.cover"
              mode="aspectFill"
              :style="{ height: getImageHeight(entry.item_id) }"
            />
            <view class="post-card__body">
              <text class="post-card__title">{{ entry.name }}</text>
              <text class="post-card__meta"
                >{{ entry.category }} ·
                {{ conditionLabelMap[entry.condition] || entry.condition }}</text
              >
              <text
                v-if="getTimeLabel(entry.created_at)"
                class="time-tag"
                :class="getTimeLabel(entry.created_at)?.className"
              >
                {{ getTimeLabel(entry.created_at)?.text }}
              </text>
              <view class="post-card__locations">
                <text v-for="location in entry.trade_locations" :key="location">
                  {{ tradeLocationLabelMap[location] }}
                </text>
              </view>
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
      <view v-if="loading && feedItems.length > 0" class="loading">正在加载下一屏...</view>
      <view
        v-else-if="isSearchMode && !hasMoreSearch && feedItems.length > 0 && !loading"
        class="loading"
      >
        没有更多搜索结果了
      </view>
    </view>

    <view v-if="isFilterSheetOpen" class="sheet-mask" @click="closeFilterSheet">
      <view class="filter-sheet" @click.stop>
        <view class="sheet-handle"></view>
        <view class="sheet-header">
          <text class="sheet-title">筛选商品</text>
          <button class="sheet-close ui-button" @click="closeFilterSheet">关闭</button>
        </view>

        <view class="sheet-section">
          <text class="sheet-section__title">分类</text>
          <view class="option-grid">
            <button
              class="option-chip ui-button"
              :class="{ 'option-chip--active': filterDraft.category === '' }"
              @click="filterDraft.category = ''"
            >
              全部
            </button>
            <button
              v-for="category in categoryOptions"
              :key="category"
              class="option-chip ui-button"
              :class="{ 'option-chip--active': filterDraft.category === category }"
              @click="filterDraft.category = category"
            >
              {{ category }}
            </button>
          </view>
        </view>

        <view class="sheet-section">
          <text class="sheet-section__title">成色</text>
          <view class="option-grid">
            <button
              class="option-chip ui-button"
              :class="{ 'option-chip--active': filterDraft.condition === '' }"
              @click="filterDraft.condition = ''"
            >
              全部
            </button>
            <button
              v-for="option in conditionOptions"
              :key="option.value"
              class="option-chip ui-button"
              :class="{ 'option-chip--active': filterDraft.condition === option.value }"
              @click="filterDraft.condition = option.value"
            >
              {{ option.label }}
            </button>
          </view>
        </view>

        <view class="sheet-section">
          <text class="sheet-section__title">交易地点</text>
          <view class="option-grid">
            <button
              v-for="location in tradeLocationOptions"
              :key="location.value"
              class="option-chip ui-button"
              :class="{
                'option-chip--active': filterDraft.tradeLocations.includes(location.value),
              }"
              @click="toggleDraftTradeLocation(location.value)"
            >
              {{ location.label }}
            </button>
          </view>
        </view>

        <view class="sheet-section">
          <text class="sheet-section__title">价格区间</text>
          <view class="price-row">
            <input
              v-model="filterDraft.minPrice"
              class="price-input"
              type="digit"
              placeholder="最低价"
            />
            <text class="price-row__dash">-</text>
            <input
              v-model="filterDraft.maxPrice"
              class="price-input"
              type="digit"
              placeholder="最高价"
            />
          </view>
        </view>

        <view class="sheet-section">
          <text class="sheet-section__title">排序</text>
          <view class="option-grid">
            <button
              v-for="option in sortOptions"
              :key="option.value"
              class="option-chip option-chip--wide ui-button"
              :class="{ 'option-chip--active': filterDraft.sortBy === option.value }"
              @click="filterDraft.sortBy = option.value"
            >
              {{ option.label }}
            </button>
          </view>
        </view>

        <view class="sheet-actions">
          <button class="sheet-action sheet-action--secondary ui-button" @click="resetFilterDraft">
            清空
          </button>
          <button class="sheet-action sheet-action--primary ui-button" @click="applyFilterSheet">
            完成
          </button>
        </view>
      </view>
    </view>

    <view v-if="isAltchaPanelOpen" class="altcha-mask" @click="closeAltchaPanel">
      <view class="altcha-panel" @click.stop>
        <view class="sheet-handle"></view>
        <view class="sheet-header">
          <text class="sheet-title">识图搜索验证</text>
          <button class="sheet-close ui-button" @click="closeAltchaPanel">关闭</button>
        </view>
        <text class="altcha-panel__hint">为避免识图接口被滥用，请先完成一次安全验证。</text>
        <altcha-challenge
          purpose="image_search"
          :auto-start="true"
          :hide-footer="true"
          @verified="onImageSearchVerified"
          @failed="onImageSearchVerificationFailed"
        />
      </view>
    </view>

    <view class="tab-fade"></view>
    <!-- #ifdef H5 -->
    <tab-bar />
    <!-- #endif -->

    <!-- 识图搜索 loading overlay -->
    <view v-if="imageSearchLoading" class="image-search-overlay">
      <view class="image-search-overlay__card">
        <view class="image-search-overlay__spinner" />
        <text class="image-search-overlay__text">正在识图搜索中…</text>
        <button class="image-search-overlay__cancel" @click="cancelImageSearch">
          取消
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
// #ifdef H5
import TabBar from '@/components/tab-bar.vue';
// #endif
import { onPullDownRefresh, onReachBottom, onShow } from '@dcloudio/uni-app';
import { computed, onMounted, reactive, ref } from 'vue';
import AltchaChallenge from '@/components/user/altcha-challenge.vue';
import EmptyState from '@/components/empty-state.vue';
import StatusTag from '@/components/status-tag.vue';
import {
  categoryOptions,
  conditionLabelMap,
  conditionOptions,
  defaultItemFilter,
  itemStatusLabelMap,
  tradeLocationLabelMap,
  tradeLocationOptions,
} from '@/constants/options';
import { imageApi, itemApi } from '@/services/api';
import type { AltchaVerifyResponse } from '@/services/real/altcha';
import { navigate, ROUTES } from '@/services/router';
import { chooseImages } from '@/services/media';
import { showToast, useAppStore } from '@/store/app';
import { resolveErrorMessage } from '@/utils/errorMessage';
import type { ItemFilter, ItemSummary, TradeLocation } from '@/types/models';
import { formatPrice, formatTimestamp } from '@/utils/format';
import { setCustomTabBarHidden, setCustomTabBarSelected } from '@/utils/tabBar';

/* ---------- 发布时间标签 ---------- */
type TimeLabel = { text: string; className: string } | null;

const getTimeLabel = (createdAt: number): TimeLabel => {
  const nowSec = Date.now() / 1000;
  const diffMin = (nowSec - createdAt) / 60;
  const diffHour = diffMin / 60;
  const diffDay = diffHour / 24;

  if (diffMin <= 10) return { text: '刚刚发布', className: 'time-tag--just-now' };
  if (diffMin <= 30) return { text: '半小时内', className: 'time-tag--half-hour' };
  if (diffHour <= 1) return { text: '1小时内', className: 'time-tag--one-hour' };
  if (diffHour <= 5) return { text: '5小时内', className: 'time-tag--five-hours' };
  if (diffDay <= 1) return { text: '1天内', className: 'time-tag--one-day' };
  if (diffDay <= 3) return { text: '3天内', className: 'time-tag--three-days' };
  if (diffDay <= 7) return { text: '1周内', className: 'time-tag--one-week' };
  return null;
};

/* ---------- 瀑布流图片高度 ---------- */
const getImageHeight = (itemId: string): string => {
  const heights = ['200rpx', '240rpx', '280rpx', '320rpx'];
  let hash = 0;
  for (let i = 0; i < itemId.length; i++) {
    hash = (hash << 5) - hash + itemId.charCodeAt(i);
    hash |= 0;
  }
  return heights[Math.abs(hash) % heights.length];
};

type FeedType = 'following' | 'recommend';
type FeedItem = ItemSummary & {
  render_id: string;
};
type FilterDraft = {
  category: string;
  condition: string;
  minPrice: string;
  maxPrice: string;
  sortBy: ItemFilter['sortBy'];
  tradeLocations: TradeLocation[];
};

const SCREEN_PAGE_SIZE = 8;
const RECOMMEND_POOL_SIZE = 100;
const SEARCH_PAGE_SIZE = 20;
const store = useAppStore();
const loading = ref(false);
const imageSearchLoading = ref(false);
const imageSearchCancelled = ref(false);
const baseItems = ref<ItemSummary[]>([]);
const feedItems = ref<FeedItem[]>([]);
const currentPage = ref(0);
const activeFeed = ref<FeedType>('recommend');
const isFilterSheetOpen = ref(false);
const isAltchaPanelOpen = ref(false);
const isImageSearchMode = ref(false);
const isSearchFocused = ref(false);
const searchTotal = ref(0);
const searchPage = ref(1);
const hasMoreSearch = ref(false);
const directTradeLocations = tradeLocationOptions.slice(0, 3);
const form = reactive({
  keyword: store.itemFilter.keyword,
});

// ── 搜索模式 —— 仅当用户提交搜索后才进入，打字不触发 ─────────────────
const submittedKeyword = ref('');
const isSearchMode = computed(() => submittedKeyword.value.length > 0);
const isSearchLoading = ref(false);

// ── placeholder 轮播 ──────────────────────────────────────────────────
const exactExamples = [
  '高数教材', '线性代数', '概率论教材', '四级真题', '六级真题',
  '考研数学', '台灯', '自行车', '显示器', '键盘', '鼠标', '路由器', '耳机',
];
const intentExamples = [
  '想买一本大一高数教材', '宿舍用的小台灯', '适合考研复习的资料',
  '便宜一点的二手自行车', '想找计算机专业课本', '需要一个外接显示器写代码',
  '想买不用太新的键盘', '适合上网课的耳机', '预算 50 元以内的学习用品',
  '想买搬宿舍能用的收纳箱', '有没有便宜的英语考试资料', '想找可以自提的生活用品',
];

const searchPlaceholder = ref('搜索商品、描述、卖家');
const placeholderVisible = ref(true);
let placeholderTimer: ReturnType<typeof setInterval> | null = null;
let lastExactIdx = -1;
let lastIntentIdx = -1;
// 轮流标志：true=准确搜索, false=意图搜索
let toggleExactNext = true;

function pickPlaceholder(): { text: string; isExact: boolean } {
  toggleExactNext = !toggleExactNext;
  if (toggleExactNext) {
    // 准确搜索案例
    let idx = Math.floor(Math.random() * exactExamples.length);
    if (idx === lastExactIdx) idx = (idx + 1) % exactExamples.length;
    lastExactIdx = idx;
    return { text: exactExamples[idx] ?? '搜索商品', isExact: true };
  } else {
    // 意图搜索案例
    let idx = Math.floor(Math.random() * intentExamples.length);
    if (idx === lastIntentIdx) idx = (idx + 1) % intentExamples.length;
    lastIntentIdx = idx;
    return { text: intentExamples[idx] ?? '搜索商品', isExact: false };
  }
}

function startPlaceholderRotation(): void {
  if (placeholderTimer !== null) return;
  placeholderTimer = setInterval(() => {
    if (isSearchFocused.value || form.keyword.trim().length > 0) return;
    // 触发退出动画
    placeholderVisible.value = false;
    setTimeout(() => {
      const picked = pickPlaceholder();
      searchPlaceholder.value = picked.text;
      placeholderVisible.value = true;
    }, 250);
  }, 3500);
}

function stopPlaceholderRotation(): void {
  if (placeholderTimer !== null) {
    clearInterval(placeholderTimer);
    placeholderTimer = null;
  }
}

function onSearchFocus(): void {
  isSearchFocused.value = true;
  placeholderVisible.value = false;
}

function onSearchBlur(): void {
  isSearchFocused.value = false;
  if (form.keyword.trim().length === 0) {
    placeholderVisible.value = true;
    startPlaceholderRotation();
  }
}

function onSearchInput(): void {
  if (form.keyword.trim().length > 0) {
    stopPlaceholderRotation();
    placeholderVisible.value = false;
  }
}
const sortOptions: { label: string; value: ItemFilter['sortBy'] }[] = [
  { label: '最新发布', value: 'latest' },
  { label: '价格从低到高', value: 'price_asc' },
  { label: '价格从高到低', value: 'price_desc' },
];
const filterDraft = reactive<FilterDraft>({
  category: '',
  condition: '',
  minPrice: '',
  maxPrice: '',
  sortBy: 'latest',
  tradeLocations: [],
});

const activeFilterCount = computed(() => {
  let count = 0;
  if (store.itemFilter.category.length > 0) count += 1;
  if (store.itemFilter.condition.length > 0) count += 1;
  if (store.itemFilter.minPrice !== null || store.itemFilter.maxPrice !== null) count += 1;
  if (store.itemFilter.sortBy !== 'latest') count += 1;
  if (store.itemFilter.tradeLocations.length > 0) count += 1;
  return count;
});
const leftColumnItems = computed(() => feedItems.value.filter((_, index) => index % 2 === 0));
const rightColumnItems = computed(() => feedItems.value.filter((_, index) => index % 2 === 1));

const parsePrice = (value: string): number | null => {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
};

const fetchBaseItems = async (): Promise<void> => {
  isImageSearchMode.value = false;
  loading.value = true;
  try {
    const isRecommendMode = submittedKeyword.value.length === 0 && !isImageSearchMode.value;
    const response = await itemApi.getItems(store.itemFilter, {
      pageSize: isRecommendMode ? RECOMMEND_POOL_SIZE : SEARCH_PAGE_SIZE,
      feed: isRecommendMode ? 'recommend' : 'plain',
    });
    baseItems.value = response.data.list;
    searchTotal.value = response.data.pagination.total;
    searchPage.value = 1;
    hasMoreSearch.value = response.data.pagination.page < response.data.pagination.total_pages;
    feedItems.value = [];
    currentPage.value = 0;

    if (submittedKeyword.value.length > 0) {
      // 搜索模式：直接展示第一页，不循环
      feedItems.value = baseItems.value.map((item, i) => ({
        ...item,
        render_id: `${item.item_id}_search_1_${i}`,
      }));
    } else {
      // 自由探索模式：保留原始无限列表
      appendNextScreen();
    }
  } catch (error) {
    baseItems.value = [];
    feedItems.value = [];
    searchTotal.value = 0;
    hasMoreSearch.value = false;
    showToast(resolveErrorMessage(error, { default: '商品加载失败，请稍后重试' }), 'warning');
  } finally {
    loading.value = false;
  }
};

const loadMoreSearchResults = async (): Promise<void> => {
  if (submittedKeyword.value.length === 0 || !hasMoreSearch.value || loading.value) return;
  loading.value = true;
  try {
    store.itemFilter.page = searchPage.value + 1;
    const response = await itemApi.getItems(store.itemFilter, {
      pageSize: SEARCH_PAGE_SIZE,
      feed: 'plain',
    });
    const newItems = response.data.list.map((item, i) => ({
      ...item,
      render_id: `${item.item_id}_search_${searchPage.value + 1}_${i}`,
    }));
    feedItems.value = [...feedItems.value, ...newItems];
    searchPage.value += 1;
    hasMoreSearch.value = response.data.pagination.page < response.data.pagination.total_pages;
  } catch (error) {
    showToast(resolveErrorMessage(error, { default: '加载更多失败' }), 'warning');
  } finally {
    loading.value = false;
  }
};

const clearSearch = (): void => {
  form.keyword = '';
  submittedKeyword.value = '';
  store.itemFilter.keyword = '';
  store.itemFilter.page = 1;
  searchTotal.value = 0;
  hasMoreSearch.value = false;
  isSearchLoading.value = false;
  searchPlaceholder.value = '搜索商品、描述、卖家';
  placeholderVisible.value = true;
  startPlaceholderRotation();
  fetchBaseItems();
};

const renderSingleScreenItems = (items: ItemSummary[]): void => {
  baseItems.value = items;
  feedItems.value = items.map((item, index) => ({
    ...item,
    render_id: `${item.item_id}_image_search_${index}`,
  }));
  currentPage.value = 1;
};

const appendNextScreen = (): void => {
  if (submittedKeyword.value.length > 0) {
    // 搜索模式：有限分页，不循环
    if (!hasMoreSearch.value) return;
    void loadMoreSearchResults();
    return;
  }
  // 自由探索模式：无限循环（原始行为，不变）
  if (baseItems.value.length === 0) {
    feedItems.value = [];
    return;
  }
  const nextPage = currentPage.value + 1;
  const nextItems = Array.from({ length: SCREEN_PAGE_SIZE }, (_, index) => {
    const sourceIndex = (currentPage.value * SCREEN_PAGE_SIZE + index) % baseItems.value.length;
    const source = baseItems.value[sourceIndex] ?? baseItems.value[0];
    return {
      ...source,
      render_id: `${source.item_id}_${nextPage}_${index}`,
    };
  });
  feedItems.value = [...feedItems.value, ...nextItems];
  currentPage.value = nextPage;
};

const applyFilter = async (): Promise<void> => {
  const kw = form.keyword.trim();
  store.itemFilter.keyword = kw;
  store.itemFilter.page = 1;
  stopPlaceholderRotation();

  if (kw.length === 0) {
    submittedKeyword.value = '';
    searchPlaceholder.value = '搜索商品、描述、卖家';
    placeholderVisible.value = true;
    startPlaceholderRotation();
    await fetchBaseItems();
    return;
  }

  // 用户提交搜索：清空列表、显示加载、标记搜索状态
  submittedKeyword.value = kw;
  feedItems.value = [];
  isSearchLoading.value = true;
  await fetchBaseItems();
  isSearchLoading.value = false;
};

const startImageSearch = (): void => {
  if (!store.user || !store.token) {
    showToast('请先登录后再使用识图搜索', 'warning');
    navigate('/pages/auth/login');
    return;
  }
  isAltchaPanelOpen.value = true;
  setCustomTabBarHidden(true);
};

const closeAltchaPanel = (): void => {
  isAltchaPanelOpen.value = false;
  setCustomTabBarHidden(false);
};

const onImageSearchVerificationFailed = (): void => {
  showToast('安全验证失败，请重试', 'warning');
};

const onImageSearchVerified = (data: AltchaVerifyResponse): void => {
  closeAltchaPanel();
  void runImageSearchWithProof(data.proof_token);
};

const cancelImageSearch = (): void => {
  imageSearchCancelled.value = true;
  imageSearchLoading.value = false;
  loading.value = false;
};

const runImageSearchWithProof = async (proofToken: string): Promise<void> => {
  imageSearchCancelled.value = false;
  // 选图复用公共 media.chooseImages(相机/相册二选一),统一取消/权限语义。
  const [chooseError, paths] = await chooseImages(['camera', 'album'], 1);
  if (imageSearchCancelled.value) return;
  if (chooseError) {
    // 用户取消静默返回;权限等真实错误才提示。
    if (chooseError.message !== '已取消选择图片') {
      showToast(chooseError.message, 'warning');
    }
    return;
  }
  const localPath = paths[0];
  if (localPath === undefined) return;

  imageSearchLoading.value = true;
  loading.value = true;
  try {
    const uploaded = await imageApi.uploadImage(localPath, { purpose: 'image_search' });
    if (imageSearchCancelled.value) return;
    const response = await itemApi.imageSearch(Number(uploaded.data.image_id), proofToken);
    if (imageSearchCancelled.value) return;
    isImageSearchMode.value = true;
    renderSingleScreenItems(response.data.list);
    if (response.data.list.length === 0) {
      showToast('没有找到相似商品', 'warning');
    } else {
      showToast('已找到相似商品');
    }
  } catch (error) {
    if (!imageSearchCancelled.value) {
      showToast(resolveErrorMessage(error, { default: '识图搜索失败，请稍后重试' }), 'warning');
    }
  } finally {
    imageSearchLoading.value = false;
    loading.value = false;
  }
};

const clearImageSearchResults = async (): Promise<void> => {
  isImageSearchMode.value = false;
  await fetchBaseItems();
};

const toggleTradeLocation = async (value: TradeLocation): Promise<void> => {
  store.itemFilter.tradeLocations = store.itemFilter.tradeLocations.includes(value)
    ? store.itemFilter.tradeLocations.filter((location) => location !== value)
    : [...store.itemFilter.tradeLocations, value];
  await fetchBaseItems();
};

const clearTradeLocations = async (): Promise<void> => {
  if (store.itemFilter.tradeLocations.length === 0) {
    return;
  }
  store.itemFilter.tradeLocations = [];
  await fetchBaseItems();
};

const openFilterSheet = (): void => {
  filterDraft.category = store.itemFilter.category;
  filterDraft.condition = store.itemFilter.condition;
  filterDraft.minPrice =
    store.itemFilter.minPrice === null ? '' : String(store.itemFilter.minPrice);
  filterDraft.maxPrice =
    store.itemFilter.maxPrice === null ? '' : String(store.itemFilter.maxPrice);
  filterDraft.sortBy = store.itemFilter.sortBy;
  filterDraft.tradeLocations = [...store.itemFilter.tradeLocations];
  isFilterSheetOpen.value = true;
  setCustomTabBarHidden(true);
};

const closeFilterSheet = (): void => {
  isFilterSheetOpen.value = false;
  setCustomTabBarHidden(false);
};

const toggleDraftTradeLocation = (value: TradeLocation): void => {
  filterDraft.tradeLocations = filterDraft.tradeLocations.includes(value)
    ? filterDraft.tradeLocations.filter((location) => location !== value)
    : [...filterDraft.tradeLocations, value];
};

const resetFilterDraft = (): void => {
  filterDraft.category = '';
  filterDraft.condition = '';
  filterDraft.minPrice = '';
  filterDraft.maxPrice = '';
  filterDraft.sortBy = 'latest';
  filterDraft.tradeLocations = [];
};

const applyFilterSheet = async (): Promise<void> => {
  store.itemFilter.category = filterDraft.category;
  store.itemFilter.condition = filterDraft.condition;
  store.itemFilter.minPrice = parsePrice(filterDraft.minPrice);
  store.itemFilter.maxPrice = parsePrice(filterDraft.maxPrice);
  store.itemFilter.sortBy = filterDraft.sortBy;
  store.itemFilter.tradeLocations = [...filterDraft.tradeLocations];
  store.itemFilter.page = 1;
  closeFilterSheet();
  await fetchBaseItems();
};

const goAiChat = (): void => {
  navigate(ROUTES.aiChat);
};

const goTo = (url: string): void => {
  navigate(url);
};

const refreshBaseItems = async (): Promise<void> => {
  try {
    store.itemFilter.page = 1;
    if (isImageSearchMode.value) {
      clearImageSearchResults();
      return;
    }
    feedItems.value = [];
    currentPage.value = 0;
    await fetchBaseItems();
  } finally {
    uni.stopPullDownRefresh();
  }
};

onPullDownRefresh(() => {
  void refreshBaseItems();
});

onShow(() => {
  setCustomTabBarSelected(0);
  if (form.keyword.trim().length === 0) {
    startPlaceholderRotation();
  }
});

onReachBottom(() => {
  if (loading.value || isImageSearchMode.value) {
    return;
  }
  loading.value = true;
  setTimeout(() => {
    appendNextScreen();
    loading.value = false;
  }, 260);
});

onMounted(() => {
  store.itemFilter = { ...defaultItemFilter, ...store.itemFilter };
  form.keyword = ''; // 清除旧会话残留，避免未搜索即进入搜索状态
  startPlaceholderRotation();
  void fetchBaseItems();
});
</script>

<style scoped lang="scss">
.home-page {
  min-height: 100vh;
  padding-bottom: 190rpx;
  margin-top: -6rpx;
  background: #f3f1e8;
}

.tab-fade {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 5;
  height: calc(160rpx + env(safe-area-inset-bottom));
  pointer-events: none;
  background: linear-gradient(
    to bottom,
    transparent,
    rgba(243, 241, 232, 0.82) 42%,
    rgba(243, 241, 232, 0.96) 72%,
    #f3f1e8
  );
}

.ui-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  line-height: normal;
}

.ui-button::after {
  border: 0;
}

.home-top {
  position: sticky;
  top: 0;
  z-index: 10;
  padding: 36rpx 30rpx 22rpx;
  background: #f3f1e8;
  transform: translateY(-6rpx);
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
  line-height: 32rpx;
  color: #00873c;
}

.home-heading__title {
  margin-top: 4rpx;
  font-size: 48rpx;
  font-weight: 800;
  line-height: 58rpx;
  color: #1c1c1c;
}

.home-heading__subtitle {
  margin-top: 6rpx;
  font-size: 24rpx;
  line-height: 34rpx;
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
  border-radius: 12rpx;
  box-shadow: 0 10rpx 22rpx rgba(120, 113, 108, 0.1);
}

.search-bar {
  display: flex;
  align-items: center;
  min-height: 82rpx;
  padding: 0 10rpx 0 20rpx;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 10rpx;
}

.search-bar__icon {
  width: 42rpx;
  font-size: 32rpx;
  line-height: 42rpx;
  color: #00873c;
}

.search-bar__input {
  flex: 1;
  height: 82rpx;
  padding: 0 16rpx;
  font-size: 28rpx;
  color: #1c1c1c;
}

.search-bar__button {
  width: 112rpx;
  height: 58rpx;
  font-size: 25rpx;
  font-weight: 700;
  color: #ffffff;
  background: #00873c;
  border: 0;
  border-radius: 8rpx;
}

.search-bar__camera {
  width: 92rpx;
  height: 58rpx;
  margin-right: 10rpx;
  font-size: 24rpx;
  font-weight: 700;
  color: #00873c;
  background: #e8f3ec;
  border: 2rpx solid #c8dcca;
  border-radius: 8rpx;
}

.search-bar__camera[disabled] {
  color: #8aa995;
  background: #eef4ef;
}

.control-card--search {
  border-color: #00873c;
  background: #f6faf0;
}

.search-bar--searching {
  border-color: #00873c;
}

.search-bar__input-wrap {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.search-banner__clear {
  padding: 6rpx 20rpx;
  font-size: 22rpx;
  color: #8b7355;
  background: transparent;
  border: 1px solid #c4b99a;
  border-radius: 6rpx;
}

.placeholder-overlay {
  position: absolute;
  top: 0;
  left: 16rpx;
  right: 0;
  height: 82rpx;
  display: flex;
  align-items: center;
  pointer-events: none;
  transition: opacity 200ms ease-out, transform 200ms ease-out;
  opacity: 1;
  transform: translateY(0);
}

.placeholder-overlay--hidden {
  opacity: 0;
  transform: translateY(-40rpx);
}

.placeholder-overlay__text {
  font-size: 28rpx;
  color: #aca89b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.search-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10rpx 16rpx;
  margin-top: 12rpx;
  background: #e8f3ec;
  border-radius: 8rpx;
}

.search-banner__left {
  display: flex;
  align-items: baseline;
  gap: 10rpx;
  flex: 1;
  min-width: 0;
}

.search-banner__text {
  font-size: 25rpx;
  color: #00873c;
  font-weight: 500;
}

.search-banner__count {
  font-size: 22rpx;
  color: #8aa995;
}

.image-search-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 62rpx;
  padding: 0 16rpx 0 20rpx;
  margin-top: 14rpx;
  background: #e8f3ec;
  border: 2rpx solid #c8dcca;
  border-radius: 10rpx;
}

.image-search-banner__text {
  font-size: 24rpx;
  font-weight: 700;
  line-height: 34rpx;
  color: #00873c;
}

.image-search-banner__clear {
  height: 46rpx;
  padding: 0 14rpx;
  font-size: 22rpx;
  color: #3b352e;
  background: #ffffff;
  border: 2rpx solid #d8d2c7;
  border-radius: 999rpx;
}

.control-row {
  display: flex;
  align-items: center;
  margin-top: 18rpx;
}

.feed-switch {
  display: flex;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  border: 2rpx solid #e5e0d6;
  border-radius: 10rpx;
}

.feed-switch__item {
  flex: 1;
  height: 68rpx;
  font-size: 27rpx;
  color: #3b352e;
  background: #ffffff;
  border: 0;
  border-radius: 0;
}

.feed-switch__item + .feed-switch__item {
  border-left: 2rpx solid #e5e0d6;
}

.feed-switch__item--active {
  font-weight: 700;
  color: #00873c;
  background: #e8f3ec;
}

.filter-entry {
  position: relative;
  width: 138rpx;
  height: 68rpx;
  margin-left: 14rpx;
  font-size: 26rpx;
  font-weight: 700;
  color: #1c1c1c;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 10rpx;
}

.filter-entry__count {
  position: absolute;
  top: 8rpx;
  right: 14rpx;
  min-width: 28rpx;
  height: 28rpx;
  padding: 0 6rpx;
  font-size: 18rpx;
  line-height: 28rpx;
  color: #ffffff;
  text-align: center;
  background: #00873c;
  border-radius: 999rpx;
}

.location-bar {
  display: flex;
  flex-wrap: wrap;
  margin-top: 18rpx;
  margin-right: -10rpx;
  margin-bottom: -10rpx;
}

.location-chip {
  height: 56rpx;
  padding: 0 18rpx;
  margin: 0 10rpx 10rpx 0;
  font-size: 24rpx;
  color: #736b61;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 999rpx;
}

.location-chip--active {
  font-weight: 700;
  color: #00873c;
  background: #e8f3ec;
  border-color: #c8dcca;
}

.location-chip--more {
  color: #3b352e;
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

.post-card--pressed {
  background: #f7f3ea;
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
  line-height: 38rpx;
  color: #1c1c1c;
}

.post-card__meta,
.post-card__seller {
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 32rpx;
  color: #736b61;
}

.post-card__locations {
  display: flex;
  flex-wrap: wrap;
  margin-top: 8rpx;
  margin-right: -6rpx;
  margin-bottom: -6rpx;
}

.post-card__locations text {
  padding: 4rpx 10rpx;
  margin: 0 6rpx 6rpx 0;
  font-size: 20rpx;
  line-height: 28rpx;
  color: #00873c;
  background: #e8f3ec;
  border-radius: 6rpx;
}

/* 发布时间标签 */
.time-tag {
  display: inline-block;
  align-self: flex-start;
  margin-top: 8rpx;
  padding: 4rpx 12rpx;
  font-size: 20rpx;
  line-height: 28rpx;
  border-radius: 6rpx;
}

.time-tag--just-now {
  color: #b3261e;
  background: #fce8e6;
}

.time-tag--half-hour {
  color: #c25e00;
  background: #fef0e0;
}

.time-tag--one-hour {
  color: #8a6d00;
  background: #fcf8e0;
}

.time-tag--five-hours {
  color: #4a7c3f;
  background: #e8f3e6;
}

.time-tag--one-day {
  color: #0f6b3f;
  background: #e0f0e8;
}

.time-tag--three-days {
  color: #1c4c7c;
  background: #e0eaf8;
}

.time-tag--one-week {
  color: #736b61;
  background: #f0ebe0;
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

.sheet-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 60;
  display: flex;
  align-items: flex-end;
  background: rgba(28, 28, 28, 0.26);
}

.filter-sheet {
  width: 100%;
  max-height: 82vh;
  padding: 16rpx 30rpx 44rpx;
  background: #fdfbf6;
  border-top-left-radius: 24rpx;
  border-top-right-radius: 24rpx;
}

.sheet-handle {
  width: 72rpx;
  height: 8rpx;
  margin: 0 auto 18rpx;
  background: #d8d2c7;
  border-radius: 999rpx;
}

.sheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sheet-title {
  font-size: 34rpx;
  font-weight: 800;
  line-height: 46rpx;
  color: #1c1c1c;
}

.sheet-close {
  height: 56rpx;
  padding: 0 18rpx;
  font-size: 24rpx;
  color: #736b61;
  background: transparent;
}

.sheet-section {
  margin-top: 28rpx;
}

.sheet-section__title {
  display: block;
  margin-bottom: 14rpx;
  font-size: 24rpx;
  line-height: 34rpx;
  color: #736b61;
}

.option-grid {
  display: flex;
  flex-wrap: wrap;
  margin-right: -12rpx;
  margin-bottom: -12rpx;
}

.option-chip {
  height: 60rpx;
  padding: 0 20rpx;
  margin: 0 12rpx 12rpx 0;
  font-size: 25rpx;
  color: #3b352e;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 999rpx;
}

.option-chip--wide {
  min-width: 188rpx;
}

.option-chip--active {
  font-weight: 700;
  color: #00873c;
  background: #e8f3ec;
  border-color: #c8dcca;
}

.price-row {
  display: flex;
  align-items: center;
}

.price-input {
  flex: 1;
  height: 76rpx;
  padding: 0 22rpx;
  font-size: 26rpx;
  color: #1c1c1c;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 10rpx;
}

.price-row__dash {
  width: 52rpx;
  font-size: 26rpx;
  color: #736b61;
  text-align: center;
}

.sheet-actions {
  display: flex;
  margin-top: 34rpx;
}

.sheet-action {
  flex: 1;
  height: 84rpx;
  font-size: 29rpx;
  font-weight: 700;
  border-radius: 12rpx;
}

.sheet-action + .sheet-action {
  margin-left: 16rpx;
}

.sheet-action--secondary {
  color: #3b352e;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
}

.sheet-action--primary {
  color: #ffffff;
  background: #00873c;
}

.altcha-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 70;
  display: flex;
  align-items: flex-end;
  background: rgba(28, 28, 28, 0.26);
}

.altcha-panel {
  width: 100%;
  padding: 16rpx 30rpx calc(44rpx + env(safe-area-inset-bottom));
  background: #fdfbf6;
  border-top-left-radius: 24rpx;
  border-top-right-radius: 24rpx;
}

.altcha-panel__hint {
  display: block;
  margin: 18rpx 0 20rpx;
  font-size: 24rpx;
  line-height: 36rpx;
  color: #736b61;
}

/* 识图搜索 loading overlay */
.image-search-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.35);
}

.image-search-overlay__card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 28rpx;
  padding: 56rpx 64rpx;
  background: #fdfbf6;
  border-radius: 16rpx;
}

.image-search-overlay__spinner {
  width: 56rpx;
  height: 56rpx;
  border: 5rpx solid #e5e0d6;
  border-top-color: #00873c;
  border-radius: 50%;
  animation: overlay-spin 0.8s linear infinite;
}

@keyframes overlay-spin {
  to { transform: rotate(360deg); }
}

.image-search-overlay__text {
  font-size: 30rpx;
  color: #1c1c1c;
  font-weight: 500;
}

.image-search-overlay__cancel {
  margin-top: 12rpx;
  padding: 18rpx 48rpx;
  border: 2rpx solid #e5e0d6;
  border-radius: 10rpx;
  background: transparent;
  color: #736b61;
  font-size: 26rpx;
}
</style>
