<template>
  <view class="paper-section">
    <view v-if="title || $slots.header" class="paper-section__header">
      <view class="paper-section__title-row">
        <text v-if="title" class="paper-section__title">{{ title }}</text>
        <text v-if="subtitle" class="paper-section__subtitle">{{ subtitle }}</text>
      </view>
      <slot v-if="$slots.header" name="header" />
      <view v-else-if="$slots.right" class="paper-section__right">
        <slot name="right" />
      </view>
    </view>
    <view class="paper-section__body">
      <slot />
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  title?: string;
  subtitle?: string;
}>();
</script>

<style scoped>
.paper-section {
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 8rpx;
  padding: 24rpx 28rpx;
  margin-bottom: 24rpx;
}

.paper-section__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 20rpx;
}

.paper-section__title-row {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.paper-section__title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1c1c1c;
}

.paper-section__subtitle {
  font-size: 24rpx;
  color: #736b61;
  line-height: 1.5;
}

.paper-section__right {
  flex-shrink: 0;
}

.paper-section__body {
  display: flex;
  flex-direction: column;
}
</style>
