<template>
  <app-shell title="消息设置" subtitle="通知开关预留页" show-back>
    <view class="card">
      <text class="section-title">通知设置</text>
      <view class="settings-line">
        <text>订单通知</text>
        <text class="hint">默认开启</text>
      </view>
      <view class="settings-line">
        <text>系统通知</text>
        <text class="hint">默认开启</text>
      </view>
      <text class="hint">本期仅提供设置入口与展示，不做持久化保存。</text>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import AppShell from '@/components/app-shell.vue';
</script>

<style scoped lang="scss">
.settings-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 0;
  border-bottom: 2rpx solid #f1f5f9;
}
</style>
