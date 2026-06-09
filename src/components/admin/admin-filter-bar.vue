<template>
  <view class="admin-filter-bar">
    <view v-if="(segments?.length ?? 0) > 0" class="admin-filter-bar__segments">
      <view
        v-for="seg in segments"
        :key="seg.value"
        class="admin-filter-bar__seg"
        :class="{ 'admin-filter-bar__seg--active': modelValue === seg.value }"
        @click="$emit('update:modelValue', seg.value)"
      >
        <text class="admin-filter-bar__seg-label">{{ seg.label }}</text>
      </view>
    </view>
    <view v-if="showSearch" class="admin-filter-bar__search">
      <input
        :value="keyword"
        class="admin-filter-bar__input"
        :placeholder="searchPlaceholder"
        @input="onKeywordInput"
      />
    </view>
    <slot />
  </view>
</template>

<script setup lang="ts">
defineProps<{
  modelValue?: string;
  segments?: { label: string; value: string }[];
  showSearch?: boolean;
  keyword?: string;
  searchPlaceholder?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'update:keyword': [value: string];
}>();

const onKeywordInput = (e: unknown): void => {
  const detail = (e as { detail?: { value?: string } } | undefined)?.detail;
  const value = detail?.value ?? '';
  emit('update:keyword', value);
};
</script>

<style scoped>
.admin-filter-bar {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.admin-filter-bar__segments {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.admin-filter-bar__seg {
  padding: 5px 12px;
  background: #fdfbf6;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
}

.admin-filter-bar__seg--active {
  background: #e8f3ec;
  border-color: #00873c;
}

.admin-filter-bar__seg-label {
  font-size: 12px;
  color: #3b352e;
}

.admin-filter-bar__seg--active .admin-filter-bar__seg-label {
  color: #00873c;
  font-weight: 600;
}

.admin-filter-bar__search {
  display: flex;
}

.admin-filter-bar__input {
  flex: 1;
  height: 36px;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 0 10px;
  font-size: 13px;
  color: #1c1c1c;
  background: #fff;
}
</style>
