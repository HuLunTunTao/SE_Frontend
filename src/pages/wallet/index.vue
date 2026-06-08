<template>
  <app-shell title="模拟钱包" subtitle="余额与流水占位">
    <view class="card">
      <text class="section-title">账户余额（模拟）</text>
      <text v-if="wallet" class="detail__price">{{ wallet.available_balance }} 元</text>
      <text v-else class="hint">加载中...</text>
      <text class="hint">冻结余额：{{ wallet?.frozen_balance ?? 0 }} 元</text>
      <text class="hint">状态：{{ wallet?.status === 'active' ? '正常' : '冻结' }}</text>
    </view>
    <view class="card">
      <text class="section-title">最近流水（占位）</text>
      <empty-state title="暂无流水" description="MVP 阶段仅展示余额，流水后续完善。" />
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
import EmptyState from '@/components/empty-state.vue';
import { ensureVerifiedUser } from '@/services/authGuard';
import { orderApi } from '@/services/mockApi';

const wallet = ref<{ available_balance: number; frozen_balance: number; status: string } | null>(
  null,
);

const fetchWallet = async (): Promise<void> => {
  const [error, response] = await orderApi.getWallet();
  if (error) {
    return;
  }
  wallet.value = response.data;
};

onMounted(() => {
  if (!ensureVerifiedUser(undefined, { replace: true })) return;
  void fetchWallet();
});
</script>
