<template>
  <view class="shell">
    <view class="shell__header">
      <text class="shell__title">{{ title }}</text>
      <text v-if="subtitle" class="shell__subtitle">{{ subtitle }}</text>
    </view>
    <slot />
  </view>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  subtitle?: string;
}>();
</script>
