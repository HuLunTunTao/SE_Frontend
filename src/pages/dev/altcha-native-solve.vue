<template>
  <view class="page">
    <view class="card">
      <text class="eyebrow">禾易遗安全验证</text>
      <text class="title">正在确认本次操作</text>

      <text class="status">{{ statusText }}</text>

      <!-- Progress indicator during solving -->
      <view v-if="phase === 'solving'" class="progress-bar">
        <view class="progress-fill" :style="{ width: progressPercent + '%' }" />
      </view>

      <!-- Timing display -->
      <text v-if="phase === 'done' || phase === 'error'" class="timing">
        {{ timingText }}
      </text>

      <!-- Error with retry -->
      <button
        v-if="phase === 'error'"
        class="retry-btn"
        @click="startSolve"
      >
        重试
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { setPendingAltchaResult } from '@/services/altchaBridge';
import { request } from '@/services/request';
import { solveChallenge, encodeAltchaPayload } from '@hltt/altcha-pow-client/core';
import type { Challenge } from '@hltt/altcha-pow-client/core';

type Phase = 'loading' | 'solving' | 'done' | 'error';

const phase = ref<Phase>('loading');
const errorMessage = ref('');
const solveTimeMs = ref<number | null>(null);
const currentCounter = ref(0);

const statusText = computed(() => {
  switch (phase.value) {
    case 'loading':
      return '正在获取验证挑战...';
    case 'solving':
      return '正在进行本地安全计算，请稍候...';
    case 'done':
      return '验证完成，正在返回...';
    case 'error':
      return errorMessage.value || '验证失败';
    default:
      return '';
  }
});

const timingText = computed(() => {
  if (solveTimeMs.value === null) return '';
  return `求解耗时 ${solveTimeMs.value.toFixed(1)} ms`;
});

const progressPercent = computed(() => {
  // Show indeterminate progress that moves quickly at first then slows
  // Just a visual placebo since we don't know the target counter
  return Math.min(95, currentCounter.value * 2);
});

// Parse URL fragment to extract session_id and ticket
function parseFragment(url: string): { sessionId: string; ticket: string } | null {
  try {
    const hashIndex = url.indexOf('#');
    if (hashIndex === -1) return null;
    const fragment = url.slice(hashIndex + 1);
    const params = new URLSearchParams(fragment);
    const sessionId = params.get('session_id');
    const ticket = params.get('ticket');
    if (sessionId === null || ticket === null) return null;
    return { sessionId, ticket };
  } catch {
    return null;
  }
}

async function startSolve(): Promise<void> {
  phase.value = 'loading';
  errorMessage.value = '';
  solveTimeMs.value = null;
  currentCounter.value = 0;

  // Get the stored URL from the app global
  const app = getApp();
  const webviewUrl = (app?.globalData as Record<string, unknown> | undefined)
    ?.altchaWebviewUrl as string | undefined;
  if (typeof webviewUrl !== 'string' || webviewUrl.length === 0) {
    errorMessage.value = '验证会话信息丢失，请返回重试';
    phase.value = 'error';
    return;
  }

  const parsed = parseFragment(webviewUrl);
  if (parsed === null) {
    errorMessage.value = '验证链接无效，请返回重试';
    phase.value = 'error';
    return;
  }

  const { sessionId, ticket } = parsed;

  // Step 1: Fetch the challenge
  let challenge: Challenge;
  try {
    const response = await request<Challenge>({
      url: '/altcha/challenges',
      method: 'POST',
      data: { session_id: sessionId, ticket },
    });
    challenge = response.data;
  } catch {
    errorMessage.value = '获取验证挑战失败，请检查网络连接';
    phase.value = 'error';
    return;
  }

  // Step 2: Solve the challenge
  phase.value = 'solving';
  const start = Date.now();
  try {
    const solution = await solveChallenge(challenge, {
      counterMode: 'uint32',
      timeout: 90_000,
      onProgress: (state) => {
        currentCounter.value = state.counter;
      },
    });

    if (solution === null) {
      errorMessage.value = '验证超时，请重试';
      phase.value = 'error';
      return;
    }

    solveTimeMs.value = Date.now() - start;

    // Step 3: Encode payload (matching altcha widget's base64 format) and send result back
    const payload = encodeAltchaPayload(challenge, solution);

    setPendingAltchaResult({
      type: 'altcha_verified',
      session_id: sessionId,
      payload,
      solve_time_ms: solution.time,
    });

    phase.value = 'done';

    // Navigate back shortly to let user see the success state
    setTimeout(() => {
      uni.navigateBack({ delta: 1 });
    }, 400);
  } catch {
    errorMessage.value = '验证计算失败';
    phase.value = 'error';
  }
}

onLoad((options) => {
  // Store the URL from query params
  const url = options?.url;
  if (typeof url === 'string' && url.length > 0) {
    const app = getApp();
    if (app && app.globalData) {
      (app.globalData as Record<string, unknown>).altchaWebviewUrl = decodeURIComponent(url);
    }
  }
});

onMounted(() => {
  startSolve();
});
</script>

<style scoped>
.page {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 48rpx;
  background: #f3f1e8;
}

.card {
  width: 100%;
  max-width: 640rpx;
  padding: 60rpx 48rpx;
  background: #fdfbf6;
  border: 1px solid #e5e0d6;
  border-radius: 16rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.eyebrow {
  color: #00873c;
  font-size: 26rpx;
  font-weight: 700;
  letter-spacing: 0.08em;
  margin-bottom: 16rpx;
}

.title {
  font-family: 'Songti SC', STSong, serif;
  font-size: 36rpx;
  color: #1c1c1c;
  margin-bottom: 40rpx;
  text-align: center;
}

.status {
  color: #736b61;
  font-size: 28rpx;
  line-height: 1.7;
  text-align: center;
  min-height: 60rpx;
}

.progress-bar {
  width: 100%;
  height: 8rpx;
  background: #e5e0d6;
  border-radius: 4rpx;
  margin-top: 32rpx;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #00873c;
  border-radius: 4rpx;
  transition: width 0.3s ease;
}

.timing {
  color: #736b61;
  font-size: 24rpx;
  margin-top: 20rpx;
}

.retry-btn {
  width: 100%;
  margin-top: 32rpx;
  padding: 24rpx 32rpx;
  border: 0;
  border-radius: 12rpx;
  background: #00873c;
  color: white;
  font-size: 30rpx;
  font-weight: 600;
  text-align: center;
}
</style>
