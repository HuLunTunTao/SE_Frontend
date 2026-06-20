<template>
  <page-shell title="我的商品" subtitle="发布、编辑与管理">
    <!-- 顶部操作行 -->
    <view class="items-toolbar">
      <button class="paper-btn paper-btn--primary" @click="goToPublish">发布商品</button>
      <button class="paper-btn" @click="goToSellerOrders">交易请求</button>
    </view>

    <!-- 状态筛选 -->
    <status-filter
      v-model="activeFilter"
      :options="filterOptions"
      @update:model-value="activeFilter = $event"
    />

    <!-- 空状态 -->
    <empty-state
      v-if="filteredItems.length === 0"
      :title="emptyTitle"
      :description="emptyDescription"
    />

    <!-- 商品列表 -->
    <view v-else class="items-list">
      <view
        v-for="item in filteredItems"
        :key="item.item_id"
        class="paper-panel item-row"
        @click="goToDetail(item.item_id)"
      >
        <view class="item-row__main">
          <image class="item-row__cover" :src="item.cover" mode="aspectFill" />
          <view class="item-row__body">
            <text class="item-row__name">{{ item.name }}</text>
            <view class="item-row__meta">
              <status-tag
                :label="itemStatusLabelMap[item.status]"
                :tone="itemStatusTone(item.status)"
              />
              <text class="item-row__review">{{ reviewStatusLabelMap[item.review_status] }}</text>
            </view>
            <text class="item-row__price">{{ formatPrice(item.price) }}</text>
          </view>
        </view>
        <!-- 操作行 -->
        <view class="item-row__actions" @click.stop>
          <button
            v-if="canEdit(item.status)"
            class="paper-btn paper-btn--sm"
            @click="confirmEdit(item)"
          >
            编辑
          </button>
          <button
            v-if="item.status === 'on_sale'"
            class="paper-btn paper-btn--sm paper-btn--danger"
            @click="confirmOffShelf(item)"
          >
            下架
          </button>
          <button
            v-if="item.status === 'off_shelf'"
            class="paper-btn paper-btn--sm"
            @click="confirmEdit(item)"
          >
            重新上架
          </button>
        </view>
      </view>
    </view>

    <!-- 下架确认 -->
    <confirm-sheet
      :visible="showOffShelfSheet"
      title="下架商品"
      :message="offShelfMessage"
      confirm-text="确认下架"
      @confirm="handleOffShelf"
      @update:visible="showOffShelfSheet = $event"
    />

    <!-- 编辑在售商品警告 -->
    <confirm-sheet
      :visible="showEditWarningSheet"
      title="编辑在售商品"
      :message="editWarningMessage"
      confirm-text="继续编辑"
      @confirm="handleConfirmEdit"
      @update:visible="showEditWarningSheet = $event"
    />
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { usePullDownRefresh } from '@/utils/usePullDownRefresh';
import PageShell from '@/components/user/page-shell.vue';
import StatusTag from '@/components/status-tag.vue';
import EmptyState from '@/components/empty-state.vue';
import StatusFilter, { type StatusFilterOption } from '@/components/user/status-filter.vue';
import ConfirmSheet from '@/components/user/confirm-sheet.vue';
import { itemStatusLabelMap } from '@/constants/options';
import { ensureVerifiedUser } from '@/services/authGuard';
import { itemApi } from '@/services/api';
import { navigate } from '@/services/router';
import { showToast, useAppStore } from '@/store/app';
import type { ItemId, ItemStatus, ItemSummary } from '@/types/models';
import { formatPrice } from '@/utils/format';

const reviewStatusLabelMap: Record<string, string> = {
  pending_review: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
};

const filterOptions: StatusFilterOption[] = [
  { label: '全部', value: 'all' },
  { label: '在售', value: 'on_sale' },
  { label: '已下架', value: 'off_shelf' },
  { label: '待审核', value: 'pending_review' },
  { label: '已售出', value: 'sold' },
];

const store = useAppStore();
const items = ref<ItemSummary[]>([]);
const activeFilter = ref('all');
const showOffShelfSheet = ref(false);
const pendingOffShelfId = ref<ItemId | null>(null);
const pendingOffShelfName = ref('');

const filteredItems = computed(() => {
  if (activeFilter.value === 'all') return items.value;
  return items.value.filter((i) => i.status === activeFilter.value);
});

const emptyTitle = computed(() => {
  if (activeFilter.value === 'all') return '还没有发布商品';
  return '没有符合条件的商品';
});

const emptyDescription = computed(() => {
  if (activeFilter.value === 'all') return '先发布一件闲置物品吧。';
  return '尝试切换其他筛选条件。';
});

const offShelfMessage = computed(
  () => `确认下架「${pendingOffShelfName.value}」？下架后仍可重新上架。`,
);

const itemStatusTone = (status: ItemStatus) => {
  if (status === 'on_sale') return 'success';
  if (status === 'reserved' || status === 'trading') return 'warning';
  if (status === 'rejected' || status === 'off_shelf') return 'danger';
  return 'default';
};

const canEdit = (status: ItemStatus): boolean =>
  status === 'on_sale' || status === 'rejected' || status === 'off_shelf';

const fetchItems = async (): Promise<void> => {
  const response = await itemApi.getSellerItems();
  items.value = response.data.list;
};

const goToPublish = (): void => {
  navigate('/pages/seller/edit');
};

const goToSellerOrders = (): void => {
  store.orderRoleIntent = 'seller';
  navigate('/pages/orders/list', { mode: 'tab' });
};

const goToDetail = (id: ItemId): void => {
  navigate(`/pages/items/detail?id=${encodeURIComponent(id)}`);
};

const pendingEditId = ref<ItemId | null>(null);
const pendingEditName = ref('');
const showEditWarningSheet = ref(false);

const confirmEdit = (item: ItemSummary): void => {
  // on_sale items: show warning before editing
  if (item.status === 'on_sale') {
    pendingEditId.value = item.item_id;
    pendingEditName.value = item.name;
    showEditWarningSheet.value = true;
    return;
  }
  goToEdit(item.item_id);
};

const editWarningMessage = computed(
  () => `编辑「${pendingEditName.value}」后，商品将重新进入审核，期间不会在首页展示。`,
);

const handleConfirmEdit = (): void => {
  if (pendingEditId.value === null) return;
  goToEdit(pendingEditId.value);
};

const goToEdit = (id: ItemId): void => {
  navigate(`/pages/seller/edit-detail?id=${encodeURIComponent(id)}`);
};

const confirmOffShelf = (item: ItemSummary): void => {
  pendingOffShelfId.value = item.item_id;
  pendingOffShelfName.value = item.name;
  showOffShelfSheet.value = true;
};

const handleOffShelf = async (): Promise<void> => {
  if (!pendingOffShelfId.value) return;
  showOffShelfSheet.value = false;
  await itemApi.offShelf(pendingOffShelfId.value);
  showToast('商品已下架');
  pendingOffShelfId.value = null;
  await fetchItems();
};

usePullDownRefresh(() => fetchItems());

onMounted(() => {
  if (!ensureVerifiedUser(undefined, { replace: true })) return;
  void fetchItems();
});
</script>

<style scoped>
.items-toolbar {
  display: flex;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.items-toolbar .paper-btn {
  flex: 1;
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.item-row {
  cursor: pointer;
}

.item-row__main {
  display: flex;
  gap: 20rpx;
}

.item-row__cover {
  width: 160rpx;
  height: 160rpx;
  border-radius: 6rpx;
  background: #f3f1e8;
  flex-shrink: 0;
}

.item-row__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8rpx;
  min-width: 0;
}

.item-row__name {
  font-size: 30rpx;
  font-weight: 600;
  color: #1c1c1c;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-row__meta {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.item-row__review {
  font-size: 22rpx;
  color: #736b61;
}

.item-row__price {
  font-size: 30rpx;
  font-weight: 700;
  color: #b3261e;
}

.item-row__actions {
  display: flex;
  gap: 12rpx;
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #e5e0d6;
}
</style>
