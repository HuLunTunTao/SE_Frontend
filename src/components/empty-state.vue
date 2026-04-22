<template>
  <view class="empty-state">
    <text class="empty-state__emoji">📦</text>
    <text class="empty-state__title">{{ title }}</text>
    <text v-if="description" class="empty-state__description">
      {{ description }}
    </text>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
}>();
</script>
