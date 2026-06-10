<template>
  <view class="status-tag" :class="`status-tag--${tone}`">
    <text class="status-tag__label">{{ label }}</text>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  label: string;
  tone: 'default' | 'warning' | 'success' | 'danger' | 'info';
}>();
</script>

<style scoped>
.status-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6rpx 16rpx;
  border-radius: 4rpx;
  flex-shrink: 0;
}

.status-tag__label {
  font-size: 22rpx;
  font-weight: 500;
  line-height: 1.4;
}

.status-tag--default {
  background: #f3f1e8;
  border: 1rpx solid #e5e0d6;
}

.status-tag--default .status-tag__label {
  color: #3b352e;
}

.status-tag--success {
  background: #e8f3ec;
  border: 1rpx solid #b8d8c4;
}

.status-tag--success .status-tag__label {
  color: #00873c;
}

.status-tag--warning {
  background: #f6ebdd;
  border: 1rpx solid #e5d5c0;
}

.status-tag--warning .status-tag__label {
  color: #a2622a;
}

.status-tag--danger {
  background: #fbedeb;
  border: 1rpx solid #f5c6c0;
}

.status-tag--danger .status-tag__label {
  color: #b3261e;
}

.status-tag--info {
  background: #e8f0f8;
  border: 1rpx solid #c8d8e8;
}

.status-tag--info .status-tag__label {
  color: #0f4c81;
}
</style>
