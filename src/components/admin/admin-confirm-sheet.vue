<template>
  <view v-if="visible" class="admin-confirm-overlay" @click="handleCancel">
    <view class="admin-confirm-sheet" @click.stop>
      <text class="admin-confirm-sheet__title">{{ title }}</text>
      <text v-if="message" class="admin-confirm-sheet__message">{{ message }}</text>
      <view class="admin-confirm-sheet__actions">
        <button
          class="admin-confirm-sheet__btn admin-confirm-sheet__btn--cancel"
          @click="handleCancel"
        >
          {{ cancelLabel }}
        </button>
        <button
          class="admin-confirm-sheet__btn"
          :class="danger ? 'admin-confirm-sheet__btn--danger' : 'admin-confirm-sheet__btn--confirm'"
          @click="handleConfirm"
        >
          {{ confirmLabel }}
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    visible: boolean;
    title?: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
  }>(),
  {
    title: '确认操作',
    message: '',
    confirmLabel: '确认',
    cancelLabel: '取消',
    danger: false,
  },
);

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();

const handleConfirm = (): void => {
  emit('confirm');
};

const handleCancel = (): void => {
  emit('cancel');
};
</script>

<style scoped>
.admin-confirm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(28, 28, 28, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 20px;
}

.admin-confirm-sheet {
  background: #fdfbf6;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 24px 20px 16px;
  width: 100%;
  max-width: 320px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.admin-confirm-sheet__title {
  font-size: 16px;
  font-weight: 600;
  color: #1c1c1c;
  text-align: center;
}

.admin-confirm-sheet__message {
  font-size: 13px;
  color: #736b61;
  text-align: center;
  line-height: 1.5;
}

.admin-confirm-sheet__actions {
  display: flex;
  gap: 10px;
  margin-top: 4px;
}

.admin-confirm-sheet__btn {
  flex: 1;
  height: 40px;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 500;
  border: 1px solid #e5e0d6;
  background: #fdfbf6;
  color: #3b352e;
}

.admin-confirm-sheet__btn--confirm {
  background: #00873c;
  color: #fff;
  border-color: #00873c;
}

.admin-confirm-sheet__btn--danger {
  background: #b3261e;
  color: #fff;
  border-color: #b3261e;
}
</style>
