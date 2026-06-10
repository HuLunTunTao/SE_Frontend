<template>
  <view class="admin-stat-card">
    <text class="admin-stat-card__value">{{ value }}</text>
    <text class="admin-stat-card__label">{{ label }}</text>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  value: string | number;
  label: string;
}>();
</script>

<style scoped>
.admin-stat-card {
  background: #fdfbf6;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.admin-stat-card__value {
  font-size: 22px;
  font-weight: 700;
  color: #1c1c1c;
  font-family:
    Songti SC,
    STSong,
    serif;
}

.admin-stat-card__label {
  font-size: 12px;
  color: #736b61;
}
</style>
