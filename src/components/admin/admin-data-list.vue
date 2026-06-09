<template>
  <view class="admin-data-list">
    <view v-if="loading" class="admin-data-list__status">
      <text class="admin-data-list__status-text">加载中...</text>
    </view>

    <view v-else-if="error" class="admin-data-list__status admin-data-list__status--error">
      <text class="admin-data-list__status-text">{{ error }}</text>
      <button class="button" size="mini" @click="$emit('retry')">重试</button>
    </view>

    <admin-empty-state
      v-else-if="items.length === 0"
      :message="emptyMessage ?? '暂无数据'"
      :action-label="emptyActionLabel"
      @action="$emit('empty-action')"
    />

    <view v-else>
      <slot name="items" :items="items" />
      <view v-if="hasMore" class="admin-data-list__more">
        <button
          class="button"
          size="mini"
          :disabled="loadingMore"
          @click="$emit('load-more')"
        >
          {{ loadingMore ? '加载中...' : '加载更多' }}
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import AdminEmptyState from './admin-empty-state.vue';

defineProps<{
  items: unknown[];
  loading?: boolean;
  loadingMore?: boolean;
  error?: string;
  hasMore?: boolean;
  emptyMessage?: string;
  emptyActionLabel?: string;
}>();

defineEmits<{
  retry: [];
  'load-more': [];
  'empty-action': [];
}>();
</script>

<style scoped>
.admin-data-list__status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 16px;
}

.admin-data-list__status--error {
  gap: 10px;
}

.admin-data-list__status-text {
  font-size: 14px;
  color: #736b61;
}

.admin-data-list__status--error .admin-data-list__status-text {
  color: #b3261e;
}

.admin-data-list__more {
  display: flex;
  justify-content: center;
  padding: 12px 0;
}
</style>
