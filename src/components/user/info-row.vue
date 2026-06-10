<template>
  <view class="info-row" :class="{ 'info-row--link': clickable }" @click="handleClick">
    <text class="info-row__label">{{ label }}</text>
    <view class="info-row__value">
      <text v-if="value" class="info-row__text">{{ value }}</text>
      <slot v-else name="value" />
      <text v-if="clickable" class="info-row__arrow">›</text>
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  label: string;
  value?: string;
  clickable?: boolean;
}>();

const emit = defineEmits<{
  click: [];
}>();

const handleClick = (): void => {
  emit('click');
};
</script>

<style scoped>
.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 80rpx;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #e5e0d6;
}

.info-row:last-child {
  border-bottom: none;
}

.info-row--link {
  cursor: pointer;
}

.info-row__label {
  flex-shrink: 0;
  font-size: 28rpx;
  color: #736b61;
  min-width: 140rpx;
}

.info-row__value {
  display: flex;
  align-items: center;
  gap: 8rpx;
  flex: 1;
  justify-content: flex-end;
}

.info-row__text {
  font-size: 28rpx;
  color: #1c1c1c;
  text-align: right;
  word-break: break-all;
}

.info-row__arrow {
  font-size: 32rpx;
  color: #c4bfb2;
  line-height: 1;
}
</style>
