<template>
  <page-shell title="模拟钱包" subtitle="课程演示用模拟余额">
    <!-- 模拟声明 -->
    <view class="wallet-notice">
      <text class="wallet-notice__text">
        模拟钱包仅用于课程演示，不支持真实充值、提现、托管和清结算。
      </text>
    </view>

    <!-- 余额区 -->
    <view class="paper-panel">
      <text class="paper-section-title">账户余额</text>
      <view v-if="wallet" class="wallet-balance">
        <text class="wallet-balance__available">
          {{ formatPrice(wallet.available_balance) }}
        </text>
        <text class="wallet-balance__label">可用余额（模拟）</text>
      </view>
      <view v-else class="wallet-balance">
        <text class="wallet-balance__available wallet-balance__available--loading">--</text>
      </view>
      <view class="wallet-meta">
        <info-row label="冻结余额" :value="formatPrice(wallet?.frozen_balance ?? '0.00')" />
        <info-row
          label="账户状态"
          :value="wallet?.status === 'active' ? '正常' : '冻结'"
        />
      </view>
    </view>

    <!-- 流水区 -->
    <view class="paper-panel">
      <text class="paper-section-title">交易流水</text>
      <empty-state title="暂无可展示流水" description="交易记录将在后续版本中显示。" />
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import InfoRow from '@/components/user/info-row.vue';
import EmptyState from '@/components/empty-state.vue';
import { ensureVerifiedUser } from '@/services/authGuard';
import { orderApi } from '@/services/mockApi';
import { formatPrice } from '@/utils/format';

const wallet = ref<{ available_balance: string; frozen_balance: string; status: string } | null>(null);

const fetchWallet = async (): Promise<void> => {
  const [error, response] = await orderApi.getWallet();
  if (error) return;
  wallet.value = response.data;
};

onMounted(() => {
  if (!ensureVerifiedUser(undefined, { replace: true })) return;
  void fetchWallet();
});
</script>

<style scoped>
.wallet-notice {
  background: #e8f0f8;
  border: 1rpx solid #c8d8e8;
  border-radius: 6rpx;
  padding: 18rpx 24rpx;
  margin-bottom: 24rpx;
}

.wallet-notice__text {
  font-size: 24rpx;
  color: #0f4c81;
  line-height: 1.6;
}

.wallet-balance {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 32rpx 0;
  margin-bottom: 8rpx;
}

.wallet-balance__available {
  font-size: 56rpx;
  font-weight: 700;
  color: #1c1c1c;
  font-family: 'Songti SC', STSong, serif;
}

.wallet-balance__available--loading {
  color: #736b61;
}

.wallet-balance__label {
  font-size: 24rpx;
  color: #736b61;
  margin-top: 8rpx;
}

.wallet-meta {
  border-top: 1rpx solid #e5e0d6;
  padding-top: 4rpx;
}
</style>
