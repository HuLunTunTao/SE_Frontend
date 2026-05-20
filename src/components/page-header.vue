<template>
  <view class="page-header">
    <button v-if="showBack" class="page-header__back" @click="goBack">&lt; 返回</button>
    <view class="page-header__text">
      <text class="page-header__title">{{ title }}</text>
      <text v-if="subtitle" class="page-header__subtitle">{{ subtitle }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  subtitle?: string;
  showBack?: boolean;
}>();

const goBack = (): void => {
  void uni.navigateBack();
};
</script>

<style scoped lang="scss">
.page-header {
  display: flex;
  gap: 16rpx;
  align-items: center;
  margin-bottom: 24rpx;
}

.page-header__back {
  min-width: 116rpx;
  height: 64rpx;
  padding: 0 20rpx;
  margin: 0;
  font-size: 24rpx;
  color: #0f172a;
  background: #ffffff;
  border: 2rpx solid #dbeafe;
  border-radius: 999rpx;
}

.page-header__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8rpx;
}

.page-header__title {
  font-size: 42rpx;
  font-weight: 700;
  color: #111827;
}

.page-header__subtitle {
  font-size: 24rpx;
  color: #6b7280;
}
</style>
