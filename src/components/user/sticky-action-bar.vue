<template>
  <view class="sticky-action-bar" :class="{ 'sticky-action-bar--tab': isTabPage }">
    <view class="sticky-action-bar__inner">
      <slot name="left" />
      <button
        v-if="primaryLabel"
        class="sticky-action-bar__primary"
        :class="{
          'sticky-action-bar__primary--danger': primaryDanger,
          'sticky-action-bar__primary--disabled': primaryDisabled,
        }"
        :disabled="primaryDisabled"
        plain
        @click="handlePrimary"
      >
        {{ primaryLabel }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    primaryLabel?: string;
    primaryDisabled?: boolean;
    primaryDanger?: boolean;
    isTabPage?: boolean;
  }>(),
  {
    primaryLabel: '',
    primaryDisabled: false,
    primaryDanger: false,
    isTabPage: false,
  },
);

const emit = defineEmits<{
  primary: [];
}>();

const handlePrimary = (): void => {
  if (props.primaryDisabled) return;
  emit('primary');
};
</script>

<style scoped>
.sticky-action-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 900;
  background: #fdfbf6;
  border-top: 2rpx solid #e5e0d6;
  padding: 16rpx 30rpx;
  padding-bottom: 16rpx;
}

.sticky-action-bar--tab {
  padding-bottom: calc(172rpx + env(safe-area-inset-bottom));
}

.sticky-action-bar__inner {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.sticky-action-bar__primary {
  flex: 1;
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #00873c;
  color: #ffffff;
  border: none;
  border-radius: 6rpx;
  font-size: 30rpx;
  font-weight: 600;
  padding: 0;
  margin: 0;
}

.sticky-action-bar__primary--danger {
  background: #b3261e;
}

.sticky-action-bar__primary--disabled {
  background: #b8d8c4;
  color: rgba(255, 255, 255, 0.7);
}
</style>
