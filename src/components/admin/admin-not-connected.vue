<template>
  <view class="admin-not-connected" :class="`admin-not-connected--${mode}`">
    <text class="admin-not-connected__title">{{ title }}</text>
    <text v-if="description" class="admin-not-connected__desc">{{ description }}</text>
    <slot />
  </view>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    mode?: 'inline' | 'block' | 'action';
  }>(),
  {
    title: '当前功能未接入',
    description: '',
    mode: 'block',
  },
);
</script>

<style scoped>
.admin-not-connected {
  background: #f6ebdd;
  border: 1px solid #d4b896;
  border-radius: 4px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.admin-not-connected--inline {
  padding: 6px 10px;
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
}

.admin-not-connected--action {
  padding: 8px 12px;
}

.admin-not-connected__title {
  font-size: 14px;
  font-weight: 600;
  color: #a2622a;
}

.admin-not-connected--inline .admin-not-connected__title {
  font-size: 12px;
}

.admin-not-connected__desc {
  font-size: 12px;
  color: #736b61;
  line-height: 1.5;
}
</style>
