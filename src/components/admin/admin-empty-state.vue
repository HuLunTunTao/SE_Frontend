<template>
  <view class="admin-empty-state">
    <text class="admin-empty-state__icon">📭</text>
    <text class="admin-empty-state__text">{{ message }}</text>
    <text v-if="actionLabel" class="admin-empty-state__action" @click="$emit('action')">
      {{ actionLabel }}
    </text>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  message: string;
  actionLabel?: string;
}>();

defineEmits<{
  action: [];
}>();
</script>

<style scoped>
.admin-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 16px;
  gap: 8px;
}

.admin-empty-state__icon {
  font-size: 28px;
  opacity: 0.6;
}

.admin-empty-state__text {
  font-size: 14px;
  color: #736b61;
  text-align: center;
}

.admin-empty-state__action {
  font-size: 13px;
  color: #00873c;
  margin-top: 4px;
}
</style>
