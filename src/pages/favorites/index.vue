<template>
  <page-shell title="我的收藏" subtitle="保存感兴趣的商品，及时查看状态变化">
    <template #header-right>
      <button class="paper-btn paper-btn--sm" @click="toggleManage">
        {{ isManaging ? '取消' : '管理' }}
      </button>
    </template>

    <status-filter v-model="activeFilter" :options="filterOptions" />

    <empty-state
      v-if="favorites.length === 0"
      :title="activeFilter === 'all' ? '还没有收藏商品' : '没有符合条件的收藏'"
      :description="
        activeFilter === 'all' ? '在商品详情中点击收藏，方便以后查看。' : '尝试切换其他状态。'
      "
    />

    <view v-else class="favorites-list">
      <view
        v-for="item in favorites"
        :key="item.item_id"
        class="paper-panel favorite-row"
        :class="{ 'favorite-row--inactive': item.status !== 'on_sale' }"
        @click="handleRowClick(item)"
      >
        <view
          v-if="isManaging"
          class="favorite-row__check"
          :class="{ 'favorite-row__check--selected': selectedIds.has(item.item_id) }"
        >
          <text v-if="selectedIds.has(item.item_id)" class="favorite-row__check-mark">✓</text>
        </view>
        <image
          class="favorite-row__cover"
          :src="item.cover_image || DEFAULT_COVER"
          mode="aspectFill"
        />
        <view class="favorite-row__body">
          <view class="favorite-row__title-line">
            <text class="favorite-row__name">{{ item.name }}</text>
            <status-tag
              :label="itemStatusLabelMap[item.status]"
              :tone="itemStatusTone(item.status)"
            />
          </view>
          <text class="favorite-row__seller">{{ item.seller_nickname }}</text>
          <text class="favorite-row__price">{{ formatPrice(item.price) }}</text>
          <text class="favorite-row__time">收藏于 {{ formatFavoriteTime(item.favorited_at) }}</text>
        </view>
      </view>
    </view>

    <template v-if="isManaging" #action-bar>
      <view class="manage-bar">
        <button class="paper-btn paper-btn--sm" @click="toggleSelectAll">
          {{ allSelected ? '取消全选' : '全选当前' }}
        </button>
        <text class="manage-bar__count">已选择 {{ selectedIds.size }} 件</text>
        <button
          class="paper-btn paper-btn--sm paper-btn--danger"
          :disabled="selectedIds.size === 0"
          @click="showRemoveSheet = true"
        >
          删除收藏
        </button>
      </view>
    </template>

    <confirm-sheet
      :visible="showRemoveSheet"
      title="移除收藏"
      :message="`确认从收藏中移除已选择的 ${selectedIds.size} 件商品？`"
      confirm-text="确认移除"
      @confirm="handleBatchRemove"
      @update:visible="showRemoveSheet = $event"
    />
  </page-shell>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { usePullDownRefresh } from '@/utils/usePullDownRefresh';
import ConfirmSheet from '@/components/user/confirm-sheet.vue';
import PageShell from '@/components/user/page-shell.vue';
import StatusFilter, { type StatusFilterOption } from '@/components/user/status-filter.vue';
import StatusTag from '@/components/status-tag.vue';
import EmptyState from '@/components/empty-state.vue';
import { itemStatusLabelMap } from '@/constants/options';
import { ensureLoggedIn } from '@/services/authGuard';
import { favoriteApi } from '@/services/api';
import { navigate } from '@/services/router';
import { showToast } from '@/store/app';
import type { FavoriteItem, FavoriteStatusFilter, ItemId, ItemStatus } from '@/types/models';
import { formatPrice } from '@/utils/format';

const DEFAULT_COVER = '/static/default-avatar.png';

const filterOptions: StatusFilterOption[] = [
  { label: '全部', value: 'all' },
  { label: '在售', value: 'on_sale' },
  { label: '交易中', value: 'trading' },
  { label: '已售出', value: 'sold' },
  { label: '已下架', value: 'off_shelf' },
];

const favorites = ref<FavoriteItem[]>([]);
const activeFilter = ref<FavoriteStatusFilter>('all');
const isManaging = ref(false);
const selectedIds = ref(new Set<ItemId>());
const showRemoveSheet = ref(false);

const allSelected = computed(
  () =>
    favorites.value.length > 0 &&
    favorites.value.every((favorite) => selectedIds.value.has(favorite.item_id)),
);

watch(activeFilter, () => {
  selectedIds.value = new Set<ItemId>();
  void fetchFavorites();
});

const fetchFavorites = async (): Promise<void> => {
  const response = await favoriteApi.list(activeFilter.value);
  favorites.value = response.data.list;
};

const toggleManage = (): void => {
  isManaging.value = !isManaging.value;
  selectedIds.value = new Set<ItemId>();
};

const handleRowClick = (item: FavoriteItem): void => {
  if (!isManaging.value) {
    if (
      item.status === 'off_shelf' ||
      item.status === 'rejected' ||
      item.status === 'pending_review'
    ) {
      showToast(`商品${itemStatusLabelMap[item.status]}，暂无法查看详情`, 'warning');
      return;
    }
    navigate(`/pages/items/detail?id=${encodeURIComponent(item.item_id)}`);
    return;
  }
  const next = new Set(selectedIds.value);
  if (next.has(item.item_id)) next.delete(item.item_id);
  else next.add(item.item_id);
  selectedIds.value = next;
};

const toggleSelectAll = (): void => {
  selectedIds.value = allSelected.value
    ? new Set<ItemId>()
    : new Set(favorites.value.map((favorite) => favorite.item_id));
};

const handleBatchRemove = async (): Promise<void> => {
  const itemIds = [...selectedIds.value];
  if (itemIds.length === 0) return;
  const response = await favoriteApi.batchRemove(itemIds);
  showRemoveSheet.value = false;
  selectedIds.value = new Set<ItemId>();
  showToast(`已移除 ${response.data.removed_count} 件收藏`);
  await fetchFavorites();
};

const itemStatusTone = (status: ItemStatus): 'default' | 'warning' | 'success' | 'danger' => {
  if (status === 'on_sale') return 'success';
  if (status === 'reserved' || status === 'trading' || status === 'pending_review')
    return 'warning';
  if (status === 'sold' || status === 'off_shelf' || status === 'rejected') return 'danger';
  return 'default';
};

const formatFavoriteTime = (timestamp: number): string => {
  const elapsedSeconds = Math.max(0, Math.floor(Date.now() / 1000) - timestamp);
  if (elapsedSeconds < 3600) return '刚刚';
  if (elapsedSeconds < 86400) return `${Math.floor(elapsedSeconds / 3600)} 小时前`;
  if (elapsedSeconds < 86400 * 30) return `${Math.floor(elapsedSeconds / 86400)} 天前`;
  return `${Math.floor(elapsedSeconds / (86400 * 30))} 个月前`;
};

usePullDownRefresh(() => fetchFavorites());

onShow(() => {
  if (!ensureLoggedIn(undefined, { replace: true })) return;
  void fetchFavorites();
});
</script>

<style scoped>
.favorites-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  padding-bottom: 24rpx;
}

.favorite-row {
  display: flex;
  align-items: center;
  gap: 18rpx;
  cursor: pointer;
}

.favorite-row--inactive .favorite-row__cover {
  opacity: 0.62;
}

.favorite-row__check {
  width: 42rpx;
  height: 42rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 2rpx solid #d5cfc4;
  border-radius: 4rpx;
  background: #ffffff;
}

.favorite-row__check--selected {
  background: #00873c;
  border-color: #00873c;
}

.favorite-row__check-mark {
  color: #ffffff;
  font-size: 24rpx;
  font-weight: 700;
}

.favorite-row__cover {
  width: 170rpx;
  height: 170rpx;
  flex-shrink: 0;
  border-radius: 6rpx;
  background: #f3f1e8;
}

.favorite-row__body {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.favorite-row__title-line {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12rpx;
}

.favorite-row__name {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  color: #1c1c1c;
  font-size: 28rpx;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.favorite-row__seller,
.favorite-row__time {
  color: #736b61;
  font-size: 22rpx;
}

.favorite-row__price {
  color: #b3261e;
  font-size: 30rpx;
  font-weight: 700;
}

.manage-bar {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.manage-bar__count {
  flex: 1;
  color: #736b61;
  font-size: 24rpx;
  text-align: center;
}
</style>
