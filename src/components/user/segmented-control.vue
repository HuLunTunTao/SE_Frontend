<template>
  <view class="segmented-control">
    <view
      v-for="option in options"
      :key="option.value"
      class="segmented-control__item"
      :class="{ 'segmented-control__item--active': modelValue === option.value }"
      @click="select(option.value)"
    >
      <text class="segmented-control__text">{{ option.label }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
export interface SegmentedOption {
  label: string;
  value: string;
}

const props = defineProps<{
  options: SegmentedOption[];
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
.segmented-control {
  display: flex;
  background: #f3f1e8;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  padding: 4rpx;
  gap: 4rpx;
}

.segmented-control__item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 68rpx;
  border-radius: 4rpx;
  cursor: pointer;
}

.segmented-control__item--active {
  background: #fdfbf6;
  box-shadow: 0 1rpx 3rpx rgba(0, 0, 0, 0.06);
}

.segmented-control__text {
  font-size: 26rpx;
  color: #736b61;
}

.segmented-control__item--active .segmented-control__text {
  color: #00873c;
  font-weight: 600;
}
</style>
