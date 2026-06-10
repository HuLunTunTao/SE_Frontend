<template>
  <view class="empty-state">
    <view class="empty-state__mark">
      <view class="empty-state__mark-box" />
    </view>
    <text class="empty-state__title">{{ title }}</text>
    <text v-if="description" class="empty-state__description">
      {{ description }}
    </text>
    <slot />
  </view>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
}>();
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 32rpx;
}

.empty-state__mark {
  margin-bottom: 24rpx;
}

.empty-state__mark-box {
  width: 96rpx;
  height: 72rpx;
  border: 4rpx solid #e5e0d6;
  border-radius: 6rpx;
  background: #fdfbf6;
}

.empty-state__title {
  font-size: 30rpx;
  font-weight: 600;
  color: #3b352e;
  margin-bottom: 10rpx;
}

.empty-state__description {
  font-size: 24rpx;
  color: #736b61;
  text-align: center;
  line-height: 1.6;
  max-width: 480rpx;
}
</style>
