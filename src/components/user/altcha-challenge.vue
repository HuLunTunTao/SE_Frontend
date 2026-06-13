<template>
  <view class="altcha" :data-state="widgetState" :data-visible="true">
    <view class="altcha-main">
      <!-- ── Checkbox row ────────────────────────────────────────── -->
      <view class="altcha-checkbox-wrap">
        <view class="altcha-checkbox" :data-loading="phase !== 'idle' && phase !== 'verified' && phase !== 'error'">
          <!-- Spinner during active phases -->
          <view
            v-if="phase !== 'idle' && phase !== 'verified' && phase !== 'error'"
            class="altcha-spinner"
          />
          <!-- Checkmark when verified -->
          <text
            v-else-if="phase === 'verified'"
            class="altcha-checkmark"
            @click="resetAndStart"
          >✓</text>
          <!-- Empty checkbox when idle / error -->
          <view v-else class="altcha-checkbox-box" @click="start" />

          <input
            class="altcha-checkbox-native"
            type="checkbox"
            :checked="phase === 'verified'"
            :disabled="phase === 'solving' || phase === 'verifying'"
          />
        </view>

        <text
          class="altcha-label"
          :class="{ 'altcha-label--clickable': phase === 'idle' || phase === 'error' || phase === 'verified' }"
          @click="onLabelClick"
        >
          {{ labelText }}
        </text>
      </view>

      <!-- ── Progress bar ────────────────────────────────────────── -->
      <view v-if="phase === 'solving'" class="altcha-progress-wrap">
        <view class="altcha-progress-track">
          <view class="altcha-progress-fill" :style="{ width: solvingPercent + '%' }" />
        </view>
      </view>

      <!-- ── Error ────────────────────────────────────────────────── -->
      <view v-if="phase === 'error'" class="altcha-error">
        <text class="altcha-error-text">{{ errorMessage }}</text>
      </view>

      <!-- ── Footer ───────────────────────────────────────────────── -->
      <view v-if="!hideFooter" class="altcha-footer">
        <text class="altcha-footer-text">由 ALTCHA PoW 保护</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { request } from '@/services/request';
import { altchaApi } from '@/services/api';
import { solveChallenge, encodeAltchaPayload, setSolverImpl } from '@/utils/altchaPow';
import type { Challenge } from '@/utils/altchaPow';
import type { AltchaVerifyResponse } from '@/services/real/altcha';
import { getWasmSolver } from '@/utils/sha256Wasm';

// ── Props & emits ──────────────────────────────────────────────────

const props = withDefaults(
  defineProps<{
    purpose?: string;
    autoStart?: boolean;
    hideFooter?: boolean;
  }>(),
  {
    purpose: 'interactive_test',
    autoStart: false,
    hideFooter: false,
  },
);

const emit = defineEmits<{
  verified: [data: AltchaVerifyResponse];
  failed: [error: { error: string; message: string }];
  expired: [];
}>();

// ── State ───────────────────────────────────────────────────────────

type Phase = 'idle' | 'preparing' | 'solving' | 'verifying' | 'verified' | 'error';

const phase = ref<Phase>('idle');
const errorMessage = ref('');
const solvingCounter = ref(0);
const solvedCounter = ref(0);
const elapsed = ref(0);
const totalElapsed = ref(0);

/** Absolute timestamp (ms) when the current proof expires. 0 when idle. */
const proofExpiresAt = ref(0);
/** Seconds remaining; updated every 1s by the countdown interval. */
const remainingSeconds = ref(0);

let expireTimeout: ReturnType<typeof setTimeout> | null = null;
let countdownInterval: ReturnType<typeof setInterval> | null = null;

// ── Computed ────────────────────────────────────────────────────────

const isVerified = computed(() => phase.value === 'verified');

const widgetState = computed(() => {
  switch (phase.value) {
    case 'preparing':
    case 'solving':
    case 'verifying':
      return 'verifying';
    case 'verified':
      return 'verified';
    case 'error':
      return 'error';
    default:
      return 'unverified';
  }
});

const labelText = computed(() => {
  switch (phase.value) {
    case 'preparing':
      return '正在准备验证…';
    case 'solving':
      if (solvingCounter.value > 0) {
        const rate = solvingCounter.value > 1 && elapsed.value > 0
          ? `，${(elapsed.value / solvingCounter.value).toFixed(0)} ms/次`
          : '';
        return `正在进行安全计算（已尝试 ${solvingCounter.value} 次${rate}）…`;
      }
      return '正在进行安全计算…';
    case 'verifying':
      return '正在校验结果…';
    case 'verified': {
      const mins = Math.floor(remainingSeconds.value / 60);
      const secs = remainingSeconds.value % 60;
      return `验证通过（剩余 ${mins}:${String(secs).padStart(2, '0')}）`;
    }
    case 'error':
      return '验证失败，点击重试';
    default:
      return '点击左侧按钮开始安全验证';
  }
});

const solvingPercent = computed(() =>
  Math.min(95, 5 + Math.floor(Math.log2(solvingCounter.value + 1) * 12)),
);

// ── Timer management ────────────────────────────────────────────────

function startProofTimers(expiresInSec: number): void {
  proofExpiresAt.value = Date.now() + expiresInSec * 1000;
  remainingSeconds.value = expiresInSec;

  // Exact expiry
  expireTimeout = setTimeout(() => {
    reset();
  }, expiresInSec * 1000);

  // Countdown display
  countdownInterval = setInterval(() => {
    const left = Math.max(0, Math.ceil((proofExpiresAt.value - Date.now()) / 1000));
    remainingSeconds.value = left;
    if (left <= 0) reset();
  }, 1000);
}

function clearAllTimers(): void {
  if (expireTimeout) { clearTimeout(expireTimeout); expireTimeout = null; }
  if (countdownInterval) { clearInterval(countdownInterval); countdownInterval = null; }
}

/** Reset component to idle — callable from parent or internally. */
function reset(): void {
  clearAllTimers();
  phase.value = 'idle';
  errorMessage.value = '';
  solvingCounter.value = 0;
  elapsed.value = 0;
  proofExpiresAt.value = 0;
  remainingSeconds.value = 0;
}

// ── Helpers ────────────────────────────────────────────────────────

function parseFragment(url: string): { sessionId: string; ticket: string } | null {
  const hashIdx = url.indexOf('#');
  if (hashIdx === -1) return null;
  const fragment = url.slice(hashIdx + 1);
  if (fragment.length === 0) return null;
  let sessionId: string | null = null;
  let ticket: string | null = null;
  for (const pair of fragment.split('&')) {
    const eqIdx = pair.indexOf('=');
    if (eqIdx === -1) continue;
    const key = pair.slice(0, eqIdx);
    const value = pair.slice(eqIdx + 1);
    if (key === 'session_id') sessionId = value;
    else if (key === 'ticket') ticket = value;
  }
  if (sessionId === null || ticket === null) return null;
  return { sessionId, ticket };
}

function setError(msg: string): void {
  errorMessage.value = msg;
  phase.value = 'error';
  emit('failed', { error: 'altcha_failed', message: msg });
}

// ── Interaction ─────────────────────────────────────────────────────

function onLabelClick(): void {
  if (phase.value === 'idle' || phase.value === 'error') {
    void start();
  } else if (phase.value === 'verified') {
    resetAndStart();
  }
}

function resetAndStart(): void {
  reset();
  void start();
}

// ── Main flow ──────────────────────────────────────────────────────

async function start(): Promise<void> {
  const totalStart = Date.now();
  clearAllTimers();
  phase.value = 'preparing';
  errorMessage.value = '';
  solvingCounter.value = 0;
  proofExpiresAt.value = 0;
  remainingSeconds.value = 0;

  // 1. Create session + fetch challenge
  let sessionId: string;
  let ticket: string;
  let challenge: Challenge;
  try {
    const sessionResp = await altchaApi.createSession(props.purpose);
    const parsed = parseFragment(sessionResp.data.webview_url);
    if (parsed === null) { setError('验证会话格式无效'); return; }
    sessionId = parsed.sessionId;
    ticket = parsed.ticket;

    const challengeResp = await request<Challenge>({
      url: '/altcha/challenges',
      method: 'POST',
      data: { session_id: sessionId, ticket },
    });
    challenge = challengeResp.data;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('altcha_rate_limited') || msg.includes('429')) {
      setError('操作过于频繁，请稍后再试');
    } else {
      setError('网络连接失败，请检查网络后重试');
    }
    return;
  }

  // 2. Solve
  phase.value = 'solving';
  try {
    const solution = await solveChallenge(challenge, {
      counterMode: 'uint32',
      onProgress: (state) => {
        solvingCounter.value = state.counter;
        elapsed.value = state.elapsed;
      },
    });
    if (solution === null) { setError('验证超时，请重试'); return; }

    solvedCounter.value = solution.counter;
    solvingCounter.value = solution.counter;

    // 3. Verify
    phase.value = 'verifying';
    const payload = encodeAltchaPayload(challenge, solution);
    const verifyResp = await altchaApi.verify(sessionId, payload);

    totalElapsed.value = Math.floor((Date.now() - totalStart) * 10) / 10;
    startProofTimers(verifyResp.data.proof_expires_in);
    phase.value = 'verified';
    emit('verified', verifyResp.data);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('altcha_replayed')) setError('验证结果已被使用，请重新验证');
    else if (msg.includes('altcha_expired')) setError('验证会话已过期，请重新验证');
    else if (msg.includes('altcha_invalid')) setError('验证结果无效，请重试');
    else if (msg.includes('forbidden')) setError('验证会话不属于当前用户');
    else setError('验证失败，请重试');
  }
}

// ── Lifecycle ──────────────────────────────────────────────────────

onMounted(async () => {
  const wasmSolve = await getWasmSolver();
  if (wasmSolve) setSolverImpl(wasmSolve);
  if (props.autoStart) void start();
});

onShow(() => {
  // If we were in background and proof expired, auto-reset
  if (phase.value === 'verified' && proofExpiresAt.value > 0 && Date.now() >= proofExpiresAt.value) {
    reset();
    emit('expired');
  }
});

onUnmounted(() => {
  clearAllTimers();
});

// ── Expose ─────────────────────────────────────────────────────────

defineExpose({ start, reset, solvedCounter, totalElapsed, isVerified });
</script>

<style scoped>
.altcha {
  --altcha-color-base: #fdfbf6;
  --altcha-color-base-content: #1c1c1c;
  --altcha-color-muted: #736b61;
  --altcha-color-success: #00873c;
  --altcha-color-error: #b3261e;
  --altcha-border-color: #e5e0d6;
  --altcha-border-radius: 12rpx;
  --altcha-border-width: 2rpx;
  --altcha-checkbox-size: 48rpx;
  --altcha-spinner-color: #00873c;
  --altcha-transition: 0.3s ease;
}

.altcha[data-visible='true'] { display: block; }

.altcha-main {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  padding: 28rpx 32rpx;
  background: var(--altcha-color-base);
  border: var(--altcha-border-width) solid var(--altcha-border-color);
  border-radius: var(--altcha-border-radius);
  max-width: 100%;
}

.altcha-checkbox-wrap {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.altcha-checkbox {
  position: relative;
  width: var(--altcha-checkbox-size);
  height: var(--altcha-checkbox-size);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.altcha-checkbox-box {
  width: 100%;
  height: 100%;
  border: var(--altcha-border-width) solid var(--altcha-color-muted);
  border-radius: 8rpx;
  background: transparent;
  transition: all var(--altcha-transition);
}

.altcha-checkbox[data-loading='true'] .altcha-checkbox-box {
  border-color: var(--altcha-spinner-color);
}

.altcha-checkmark {
  font-size: 36rpx;
  color: var(--altcha-color-success);
  font-weight: 700;
  line-height: 1;
  animation: altcha-checkmark-pop 0.3s ease;
}

@keyframes altcha-checkmark-pop {
  0% { transform: scale(0); }
  60% { transform: scale(1.3); }
  100% { transform: scale(1); }
}

.altcha-spinner {
  width: 32rpx;
  height: 32rpx;
  border: 4rpx solid var(--altcha-border-color);
  border-top-color: var(--altcha-spinner-color);
  border-radius: 50%;
  animation: altcha-spin 0.8s linear infinite;
}

@keyframes altcha-spin { to { transform: rotate(360deg); } }

.altcha-checkbox-native {
  position: absolute;
  opacity: 0;
  pointer-events: none;
  width: 0;
  height: 0;
}

.altcha-label {
  font-size: 28rpx;
  color: var(--altcha-color-base-content);
  line-height: 1.5;
  user-select: none;
  flex: 1;
  min-width: 0;
}

.altcha-label--clickable {
  cursor: pointer;
}

.altcha-progress-wrap { padding: 0 0 0 68rpx; }

.altcha-progress-track {
  width: 100%;
  height: 6rpx;
  background: var(--altcha-border-color);
  border-radius: 3rpx;
  overflow: hidden;
}

.altcha-progress-fill {
  height: 100%;
  background: var(--altcha-spinner-color);
  border-radius: 3rpx;
  transition: width 0.4s ease;
}

.altcha-error { padding: 0 0 0 68rpx; }

.altcha-error-text {
  font-size: 24rpx;
  color: var(--altcha-color-error);
  line-height: 1.5;
}

.altcha-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 8rpx;
}

.altcha-footer-text {
  font-size: 20rpx;
  color: var(--altcha-color-muted);
  opacity: 0.7;
}
</style>
