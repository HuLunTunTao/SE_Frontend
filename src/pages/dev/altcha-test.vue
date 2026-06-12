<template>
  <page-shell title="ALTCHA 验证测试" subtitle="验证纯 JS PoW 求解器与服务端闭环">
    <!-- Inline altcha challenge component -->
    <altcha-challenge
      ref="altchaRef"
      purpose="interactive_test"
      @verified="onVerified"
      @failed="onFailed"
    />

    <!-- Result display (only shown after successful verification) -->
    <view v-if="result" class="paper-panel result-panel">
      <text class="paper-section-title">验证结果</text>
      <view class="result-list">
        <view class="result-row">
          <text class="result-label">用途</text>
          <text class="result-value">{{ result.purpose }}</text>
        </view>
        <view class="result-row">
          <text class="result-label">尝试次数</text>
          <text class="result-value">{{ solveAttempts }} 次</text>
        </view>
        <view class="result-row">
          <text class="result-label">客户端求解</text>
          <text class="result-value">{{ formatDuration(result.client_solve_time_ms) }}</text>
        </view>
        <view class="result-row">
          <text class="result-label">总耗时（含网络）</text>
          <text class="result-value">{{ formatDuration(totalMs) }}</text>
        </view>
        <view class="result-row">
          <text class="result-label">服务端校验</text>
          <text class="result-value">{{ formatDuration(result.server_verify_time_ms) }}</text>
        </view>
        <view class="result-row">
          <text class="result-label">Proof 有效期</text>
          <text class="result-value">{{ result.proof_expires_in }} 秒</text>
        </view>
        <view class="result-row result-row--token">
          <text class="result-label">Proof</text>
          <text class="result-value result-token">{{ maskedProof }}</text>
        </view>
      </view>
    </view>

    <!-- Error display for failures outside the component -->
    <view v-if="externalError" class="paper-panel">
      <text class="paper-section-title">验证失败</text>
      <text class="paper-error">{{ externalError }}</text>
      <button class="paper-btn paper-btn--primary" style="width:100%;margin-top:20rpx" @click="retry">
        重新验证
      </button>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import AltchaChallenge from '@/components/user/altcha-challenge.vue';
import { ensureLoggedIn } from '@/services/authGuard';
import type { AltchaVerifyResponse } from '@/services/real/altcha';

const altchaRef = ref<InstanceType<typeof AltchaChallenge> | null>(null);
const result = ref<AltchaVerifyResponse | null>(null);
const externalError = ref('');
const solveAttempts = ref(0);
const totalMs = ref(0);

const maskedProof = computed(() => {
  const token = result.value?.proof_token ?? '';
  return token.length > 16 ? `${token.slice(0, 8)}...${token.slice(-8)}` : token;
});

function onVerified(data: AltchaVerifyResponse): void {
  result.value = data;
  externalError.value = '';
  solveAttempts.value = altchaRef.value?.solvedCounter ?? 0;
  totalMs.value = altchaRef.value?.totalElapsed ?? 0;
}

function onFailed(err: { error: string; message: string }): void {
  result.value = null;
  externalError.value = resolveError(err.message);
}

function retry(): void {
  result.value = null;
  externalError.value = '';
  altchaRef.value?.start();
}

function formatDuration(value: number | null): string {
  return value === null ? '未知' : `${value.toFixed(1)} ms`;
}

function resolveError(message: string): string {
  const messages: Record<string, string> = {
    altcha_disabled: 'ALTCHA 服务未启用',
    altcha_expired: '验证会话已过期，请重新验证',
    altcha_invalid: '验证结果无效',
    altcha_rate_limited: '创建验证过于频繁，请稍后再试',
    altcha_replayed: '该验证结果已使用',
    forbidden: '验证会话不属于当前用户',
    network_error: '网络连接失败',
  };
  return messages[message] ?? message;
}

onMounted(() => {
  ensureLoggedIn(undefined, { replace: true });
});
</script>

<style scoped>
.paper-panel {
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 12rpx;
  padding: 28rpx 28rpx;
  margin-bottom: 24rpx;
}

.paper-panel:first-of-type {
  margin-top: 0;
}

.result-panel {
  margin-top: 32rpx;
}

.paper-section-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #1c1c1c;
  margin-bottom: 20rpx;
}

.paper-error {
  display: block;
  color: #b3261e;
  font-size: 26rpx;
  line-height: 1.7;
  margin-top: 8rpx;
}

.result-list {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.result-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10rpx 0;
  border-bottom: 2rpx solid #f3f1e8;
}

.result-row:last-child {
  border-bottom: none;
}

.result-row--token {
  flex-direction: column;
  align-items: flex-start;
  gap: 6rpx;
}

.result-label {
  font-size: 26rpx;
  color: #736b61;
}

.result-value {
  font-size: 26rpx;
  color: #1c1c1c;
  font-weight: 500;
}

.result-token {
  font-family: 'Courier New', monospace;
  font-size: 22rpx;
  word-break: break-all;
  line-height: 1.5;
  color: #3b352e;
  background: #f3f1e8;
  padding: 12rpx 16rpx;
  border-radius: 6rpx;
}

.paper-btn {
  padding: 24rpx 0;
  border: 0;
  border-radius: 10rpx;
  font-size: 30rpx;
  font-weight: 600;
  text-align: center;
}

.paper-btn::after {
  border: none;
}

.paper-btn--primary {
  background: #00873c;
  color: #fff;
}
</style>
