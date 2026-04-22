<template>
  <text class="status-tag" :class="`status-tag--${tone}`">{{ label }}</text>
</template>

<script setup lang="ts">
defineProps<{
  label: string;
  tone: "default" | "warning" | "success" | "danger";
}>();
</script>
