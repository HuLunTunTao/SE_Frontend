<template>
  <view class="star-rating" :class="{ 'star-rating--interactive': mode === 'input' }">
    <text
      v-for="index in max"
      :key="index"
      class="star-rating__star"
      :class="starClass(index)"
      :style="{ fontSize: size }"
      @tap="mode === 'input' ? handleSelect(index) : undefined"
    >
      {{ starChar(index) }}
    </text>
    <text v-if="showNumeric && mode === 'display'" class="star-rating__numeric">
      {{ displayValue.toFixed(1) }}
    </text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue?: number;
    max?: number;
    mode?: 'input' | 'display';
    size?: string;
    showNumeric?: boolean;
  }>(),
  {
    modelValue: 0,
    max: 5,
    mode: 'display',
    size: '32rpx',
    showNumeric: true,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number];
}>();

const displayValue = computed(() => props.modelValue);

function starClass(index: number): string {
  const v = props.modelValue;
  if (index <= Math.floor(v)) return 'star-rating__star--full';
  if (index === Math.floor(v) + 1 && v % 1 >= 0.25) return 'star-rating__star--half';
  return 'star-rating__star--empty';
}

function starChar(index: number): string {
  const v = props.modelValue;
  if (index <= Math.floor(v)) return '★'; // ★
  if (index === Math.floor(v) + 1 && v % 1 >= 0.25) return '★'; // ★ (half via opacity)
  return '★'; // all same char, differentiated by CSS color/opacity
}

function handleSelect(index: number): void {
  emit('update:modelValue', index);
}
</script>

<style scoped>
.star-rating {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
}

.star-rating--interactive .star-rating__star {
  cursor: pointer;
}

.star-rating__star {
  line-height: 1;
  user-select: none;
}

.star-rating__star--full {
  color: #e8a838;
}

.star-rating__star--half {
  color: #e8a838;
  opacity: 0.45;
}

.star-rating__star--empty {
  color: #d5cfc4;
}

.star-rating__numeric {
  margin-left: 8rpx;
  font-size: 24rpx;
  color: #736b61;
  font-weight: 600;
}
</style>