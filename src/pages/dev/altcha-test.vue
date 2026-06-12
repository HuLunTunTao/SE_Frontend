<template>
  <page-shell title="ALTCHA 验证测试" subtitle="验证小程序 Web-view 与后端 PoW 闭环">
    <view class="paper-panel">
      <text class="paper-section-title">测试说明</text>
      <text class="paper-hint test-copy">
        点击开始后将打开全屏安全验证页。验证会自动计算并返回，本页面随后调用后端完成校验。
      </text>
      <button
        class="paper-btn paper-btn--primary"
        style="width: 100%; margin-top: 20rpx"
        :disabled="status === 'preparing' || status === 'verifying'"
        @click="startTest"
      >
        {{ actionText }}
      </button>
    </view>

    <view class="paper-panel">
      <text class="paper-section-title">验证状态</text>
      <text class="test-status" :class="`test-status--${status}`">{{ statusText }}</text>
      <text v-if="errorMessage" class="paper-error test-copy">{{ errorMessage }}</text>
      <view v-if="result" class="result-list">
        <text>用途：{{ result.purpose }}</text>
        <text>客户端求解：{{ formatDuration(result.client_solve_time_ms) }}</text>
        <text>服务端校验：{{ formatDuration(result.server_verify_time_ms) }}</text>
        <text>Proof 有效期：{{ result.proof_expires_in }} 秒</text>
        <text class="result-token">Proof：{{ maskedProof }}</text>
      </view>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import PageShell from '@/components/user/page-shell.vue';
import { consumePendingAltchaResult, subscribeToAltchaResult } from '@/services/altchaBridge';
import { altchaApi } from '@/services/api';
import { ensureLoggedIn } from '@/services/authGuard';
import { navigate } from '@/services/router';
import type { AltchaVerifyResponse } from '@/services/real/altcha';

type TestStatus = 'idle' | 'preparing' | 'waiting' | 'verifying' | 'success' | 'failed';

const status = ref<TestStatus>('idle');
const errorMessage = ref('');
const result = ref<AltchaVerifyResponse | null>(null);
const activeSessionId = ref('');

const actionText = computed(() => {
  if (status.value === 'preparing') return '正在准备';
  if (status.value === 'verifying') return '正在校验';
  return status.value === 'success' ? '重新验证' : '开始验证';
});

const statusText = computed(() => {
  const labels: Record<TestStatus, string> = {
    idle: '未开始',
    preparing: '正在创建验证会话',
    waiting: '等待全屏验证页返回',
    verifying: '正在由后端校验 ALTCHA payload',
    success: '验证成功，已签发一次性 Proof',
    failed: '验证失败',
  };
  return labels[status.value];
});

const maskedProof = computed(() => {
  const token = result.value?.proof_token ?? '';
  return token.length > 16 ? `${token.slice(0, 8)}...${token.slice(-8)}` : token;
});

const startTest = async (): Promise<void> => {
  if (!ensureLoggedIn()) return;
  consumePendingAltchaResult();
  status.value = 'preparing';
  errorMessage.value = '';
  result.value = null;
  activeSessionId.value = '';
  try {
    const response = await altchaApi.createInteractiveTestSession();
    activeSessionId.value = response.data.session_id;
    status.value = 'waiting';
    navigate(`/pages/dev/altcha-webview?url=${encodeURIComponent(response.data.webview_url)}`);
  } catch (error) {
    fail(error);
  }
};

const verifyReturnedPayload = async (): Promise<void> => {
  const returned = consumePendingAltchaResult();
  if (returned === null) return;
  if (returned.session_id !== activeSessionId.value) {
    fail(new Error('altcha_invalid'));
    return;
  }
  if (returned.type === 'altcha_failed') {
    fail(new Error(returned.error));
    return;
  }
  status.value = 'verifying';
  errorMessage.value = '';
  try {
    const response = await altchaApi.verifyInteractiveTest(returned.session_id, returned.payload);
    result.value = response.data;
    status.value = 'success';
  } catch (error) {
    fail(error);
  }
};

const fail = (error: unknown): void => {
  status.value = 'failed';
  errorMessage.value = error instanceof Error ? resolveError(error.message) : '验证失败';
};

onShow(() => {
  void verifyReturnedPayload();
});

onMounted(() => {
  ensureLoggedIn(undefined, { replace: true });
});

const unsubscribe = subscribeToAltchaResult(() => {
  void verifyReturnedPayload();
});

onUnmounted(() => {
  unsubscribe();
});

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

function formatDuration(value: number | null): string {
  return value === null ? '未知' : `${value.toFixed(1)} ms`;
}
</script>

<style scoped>
.test-copy {
  display: block;
  margin-top: 12rpx;
  line-height: 1.7;
}

.test-status {
  display: block;
  margin-top: 12rpx;
  font-size: 28rpx;
  font-weight: 600;
}

.test-status--idle,
.test-status--waiting {
  color: #736b61;
}

.test-status--preparing,
.test-status--verifying {
  color: #0f4c81;
}

.test-status--success {
  color: #00873c;
}

.test-status--failed {
  color: #b3261e;
}

.result-list {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-top: 18rpx;
  padding: 18rpx;
  background: #f3f1e8;
  color: #3b352e;
  font-size: 24rpx;
  line-height: 1.6;
}

.result-token {
  font-family: 'Courier New', monospace;
  word-break: break-all;
}
</style>
