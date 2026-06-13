<template>
  <view class="page-shell" :class="{ 'page-shell--tab': isTabPage }">
    <view class="page-shell__header">
      <view class="page-shell__title-row">
        <text class="page-shell__title">{{ title }}</text>
        <text v-if="subtitle" class="page-shell__subtitle">{{ subtitle }}</text>
      </view>
      <slot name="header-right" />
    </view>
    <view class="page-shell__body">
      <slot />
    </view>
    <view
      v-if="$slots['action-bar']"
      class="page-shell__action"
      :class="{ 'page-shell__action--tab': isTabPage }"
    >
      <slot name="action-bar" />
    </view>
    <view v-if="isTabPage" class="tab-fade"></view>
    <!-- #ifdef H5 -->
    <tab-bar v-if="isTabPage" />
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
// #ifdef H5
import TabBar from '@/components/tab-bar.vue';
// #endif

defineProps<{
  title: string;
  subtitle?: string;
  isTabPage?: boolean;
}>();
</script>

<style scoped>
.page-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f3f1e8;
  padding: 24rpx 30rpx;
  padding-bottom: 40rpx;
}

.page-shell--tab {
  padding-bottom: calc(280rpx + env(safe-area-inset-bottom));
}

.page-shell__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 28rpx;
  padding: 0 2rpx;
  flex-shrink: 0;
}

.page-shell__title-row {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.page-shell__title {
  display: block;
  font-size: 40rpx;
  font-weight: 700;
  color: #1c1c1c;
  font-family: 'Songti SC', STSong, serif;
  line-height: 1.3;
}

.page-shell__subtitle {
  display: block;
  font-size: 24rpx;
  color: #736b61;
  line-height: 1.5;
}

.page-shell__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.page-shell__action {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 900;
  padding: 16rpx 30rpx;
  padding-bottom: 16rpx;
  background: #fdfbf6;
  border-top: 2rpx solid #e5e0d6;
}

.page-shell__action--tab {
  padding-bottom: calc(172rpx + env(safe-area-inset-bottom));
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
</style>
