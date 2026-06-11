<template>
  <view v-if="visible" class="confirm-sheet__overlay" @click="handleCancel">
    <view class="confirm-sheet" @click.stop>
      <view class="confirm-sheet__header">
        <text class="confirm-sheet__title">{{ title }}</text>
        <text v-if="message" class="confirm-sheet__message">{{ message }}</text>
      </view>
      <view class="confirm-sheet__actions">
        <button class="confirm-sheet__btn confirm-sheet__btn--cancel" plain @click="handleCancel">
          {{ cancelText }}
        </button>
        <button
          class="confirm-sheet__btn confirm-sheet__btn--danger"
          :class="{
            'confirm-sheet__btn--primary': !danger,
            'confirm-sheet__btn--disabled': submitting,
          }"
          :disabled="submitting"
          plain
          @click="handleConfirm"
        >
          {{ submitting ? '处理中...' : confirmText }}
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    visible: boolean;
    title: string;
    message?: string;
    confirmText?: string;
    cancelText?: string;
    danger?: boolean;
  }>(),
  {
    message: '',
    confirmText: '确认',
    cancelText: '取消',
    danger: true,
  },
);

const emit = defineEmits<{
  confirm: [];
  cancel: [];
  'update:visible': [value: boolean];
}>();

const submitting = ref(false);

watch(
  () => props.visible,
  (val) => {
    if (!val) submitting.value = false;
  },
);

const handleConfirm = (): void => {
  if (submitting.value) return;
  emit('confirm');
};

const handleCancel = (): void => {
  if (submitting.value) return;
  emit('cancel');
  emit('update:visible', false);
};

defineExpose({ setSubmitting: (val: boolean) => (submitting.value = val) });
</script>

<style scoped>
.confirm-sheet__overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(28, 28, 28, 0.45);
}

.confirm-sheet {
  width: 100%;
  max-width: 540rpx;
  margin: 0 30rpx 60rpx;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 8rpx;
  overflow: hidden;
}

.confirm-sheet__header {
  padding: 36rpx 32rpx 28rpx;
  text-align: center;
}

.confirm-sheet__title {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  color: #1c1c1c;
  margin-bottom: 12rpx;
}

.confirm-sheet__message {
  display: block;
  font-size: 26rpx;
  color: #736b61;
  line-height: 1.5;
}

.confirm-sheet__actions {
  display: flex;
  border-top: 1rpx solid #e5e0d6;
}

.confirm-sheet__btn {
  flex: 1;
  height: 96rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
  font-weight: 600;
  border: none;
  border-radius: 0;
  background: #fdfbf6;
  color: #3b352e;
  padding: 0;
  margin: 0;
}

.confirm-sheet__btn--cancel {
  border-right: 1rpx solid #e5e0d6;
}

.confirm-sheet__btn--danger {
  color: #b3261e;
}

.confirm-sheet__btn--primary {
  color: #00873c;
}

.confirm-sheet__btn--disabled {
  opacity: 0.5;
}
</style>
