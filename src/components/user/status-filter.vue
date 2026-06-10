<template>
  <scroll-view scroll-x class="status-filter" :show-scrollbar="false">
    <view class="status-filter__list">
      <view
        v-for="option in options"
        :key="option.value"
        class="status-filter__item"
        :class="{ 'status-filter__item--active': modelValue === option.value }"
        @click="select(option.value)"
      >
        <text class="status-filter__text">{{ option.label }}</text>
      </view>
    </view>
  </scroll-view>
</template>

<script setup lang="ts">
export interface StatusFilterOption {
  label: string;
  value: string;
}

const props = defineProps<{
  options: StatusFilterOption[];
  modelValue: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const select = (value: string): void => {
  if (value === props.modelValue) return;
  emit('update:modelValue', value);
};
</script>

<style scoped>
.status-filter {
  width: 100%;
  margin-bottom: 20rpx;
}

.status-filter__list {
  display: flex;
  gap: 12rpx;
  padding: 4rpx 0;
}

.status-filter__item {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60rpx;
  padding: 0 24rpx;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  cursor: pointer;
}

.status-filter__item--active {
  background: #e8f3ec;
  border-color: #00873c;
}

.status-filter__text {
  font-size: 24rpx;
  color: #3b352e;
  white-space: nowrap;
}

.status-filter__item--active .status-filter__text {
  color: #00873c;
  font-weight: 600;
}
</style>
