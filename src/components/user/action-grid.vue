<template>
  <view class="action-grid">
    <view
      v-for="item in items"
      :key="item.key"
      class="action-grid__cell"
      :class="{
        'action-grid__cell--disabled': item.disabled,
        'action-grid__cell--warning': item.tone === 'warning',
        'action-grid__cell--danger': item.tone === 'danger',
      }"
      @click="handleClick(item)"
    >
      <image v-if="item.icon" class="action-grid__icon" :src="item.icon" mode="aspectFit" />
      <text class="action-grid__title">{{ item.title }}</text>
      <text
        class="action-grid__summary"
        :class="{
          'action-grid__summary--success': item.statusTone === 'success',
          'action-grid__summary--warning': item.statusTone === 'warning',
          'action-grid__summary--danger': item.statusTone === 'danger',
          'action-grid__summary--info': item.statusTone === 'info',
          'action-grid__summary--pending': item.statusTone === 'pending',
        }"
      >
        {{ item.summary }}
      </text>
    </view>
  </view>
</template>

<script setup lang="ts">
export interface ActionGridItem {
  key: string;
  icon?: string;
  title: string;
  summary: string;
  disabled?: boolean;
  tone?: 'warning' | 'danger';
  statusTone?: 'success' | 'warning' | 'danger' | 'info' | 'pending';
}

defineProps<{
  items: ActionGridItem[];
}>();

const emit = defineEmits<{
  select: [item: ActionGridItem];
}>();

const handleClick = (item: ActionGridItem): void => {
  if (item.disabled) return;
  emit('select', item);
};
</script>

<style scoped>
.action-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16rpx;
}

.action-grid__cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8rpx;
  padding: 28rpx 24rpx;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 8rpx;
  min-height: 160rpx;
  cursor: pointer;
}

.action-grid__cell--disabled {
  opacity: 0.55;
  cursor: default;
}

.action-grid__cell--warning {
  border-color: #e5d5c0;
}

.action-grid__cell--danger {
  border-color: #f5c6c0;
}

.action-grid__icon {
  width: 44rpx;
  height: 44rpx;
  margin-bottom: 4rpx;
}

.action-grid__title {
  font-size: 28rpx;
  font-weight: 600;
  color: #1c1c1c;
  line-height: 1.3;
}

.action-grid__summary {
  font-size: 24rpx;
  color: #736b61;
  line-height: 1.4;
}

.action-grid__summary--success {
  color: #00873c;
}

.action-grid__summary--warning {
  color: #a2622a;
}

.action-grid__summary--danger {
  color: #b3261e;
}

.action-grid__summary--info {
  color: #0f4c81;
}

.action-grid__summary--pending {
  color: #736b61;
  background: #f3f1e8;
  padding: 4rpx 12rpx;
  border-radius: 4rpx;
  font-size: 22rpx;
}
</style>
