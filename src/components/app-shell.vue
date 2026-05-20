<template>
  <view class="shell">
    <page-header :title="title" :subtitle="subtitle" :show-back="showBack" />
    <slot />
  </view>
</template>

<script setup lang="ts">
import PageHeader from '@/components/page-header.vue';

defineProps<{
  title: string;
  subtitle?: string;
  showBack?: boolean;
}>();
</script>
