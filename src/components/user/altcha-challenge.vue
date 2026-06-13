<template>
  <!--
    altcha-challenge — inline PoW verification component.

    Visual design matches the original ALTCHA widget (checkbox + label +
    spinner + checkmark) while using the project's paper-style design tokens.

    Usage:
      <altcha-challenge @verified="onVerified" @failed="onFailed" />
  -->
  <view class="altcha" :data-state="widgetState" :data-visible="true">
    <view class="altcha-main">
      <!-- ── Checkbox row ────────────────────────────────────────── -->
      <view class="altcha-checkbox-wrap">
        <!-- Checkbox area: unchecked / spinner / checkmark -->
        <view class="altcha-checkbox" :data-loading="phase !== 'idle' && phase !== 'verified' && phase !== 'error'">
          <!-- Spinner during preparing / solving / verifying -->
          <view
            v-if="phase !== 'idle' && phase !== 'verified' && phase !== 'error'"
            class="altcha-spinner"
          />
          <!-- Checkmark when verified -->
          <text
            v-else-if="phase === 'verified'"
            class="altcha-checkmark"
          >✓</text>
          <!-- Empty checkbox when idle -->
          <view v-else class="altcha-checkbox-box" @click="start" />

          <!-- Hidden native checkbox (for accessibility) -->
          <input
            class="altcha-checkbox-native"
            type="checkbox"
            :checked="phase === 'verified'"
            :disabled="phase === 'solving' || phase === 'verifying'"
          />
        </view>

        <!-- Label -->
        <text class="altcha-label" @click="phase === 'idle' || phase === 'error' ? start() : undefined">
          {{ labelText }}
        </text>
      </view>

      <!-- ── Progress bar (only during solving) ──────────────────── -->
      <view v-if="phase === 'solving'" class="altcha-progress-wrap">
        <view class="altcha-progress-track">
          <view class="altcha-progress-fill" :style="{ width: solvingPercent + '%' }" />
        </view>
      </view>

      <!-- ── Error popover ───────────────────────────────────────── -->
      <view v-if="phase === 'error'" class="altcha-error">
        <text class="altcha-error-text">{{ errorMessage }}</text>
      </view>

      <!-- ── Footer ──────────────────────────────────────────────── -->
      <view v-if="!hideFooter" class="altcha-footer">
        <text class="altcha-footer-text">由 ALTCHA PoW 保护</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { request } from '@/services/request';
import { altchaApi } from '@/services/api';
import { solveChallenge, encodeAltchaPayload, setSolverImpl } from '@/utils/altchaPow';
import type { Challenge } from '@/utils/altchaPow';
import type { AltchaVerifyResponse } from '@/services/real/altcha';
import { getWasmSolver } from '@/utils/sha256Wasm';

// ── Props & emits ────────────────────────────────────────────────────

const props = withDefaults(
  defineProps<{
    /** Altcha purpose. Backend maps this to proof consumption. */
    purpose?: string;
    /** Whether to auto-start verification on mount. */
    autoStart?: boolean;
    /** Hide the "Protected by ALTCHA" footer. */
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
}>();

// ── State ─────────────────────────────────────────────────────────────

type Phase = 'idle' | 'preparing' | 'solving' | 'verifying' | 'verified' | 'error';

const phase = ref<Phase>('idle');
const errorMessage = ref('');
const solvingCounter = ref(0);
const solvedCounter = ref(0); // final counter from solution
const elapsed = ref(0);
const totalElapsed = ref(0); // from click to verified (includes network)

/** Maps phase → original widget's data-state attribute */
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
    case 'verified':
      return '验证通过';
    case 'error':
      return '验证失败，点击重试';
    default:
      return '点击左侧按钮开始安全验证';
  }
});

const solvingPercent = computed(() => {
  // The target counter is unknown, so use a heuristic progress
  // Starts at 5%, asymptotically approaches 95%
  return Math.min(95, 5 + Math.floor(Math.log2(solvingCounter.value + 1) * 12));
});

// ── Helpers ──────────────────────────────────────────────────────────

/**
 * Parse session_id and ticket from a webview URL fragment.
 *
 * Avoids URLSearchParams which may not be available in all mini-program
 * JS runtimes. Uses manual string parsing instead.
 *
 * URL format: https://host/path/#session_id=xxx&ticket=yyy
 */
function parseFragment(url: string): { sessionId: string; ticket: string } | null {
  // Normalize: find the first '#' regardless of encoding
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

// ── Main flow ────────────────────────────────────────────────────────

async function start(): Promise<void> {
  const totalStart = Date.now();
  phase.value = 'preparing';
  errorMessage.value = '';
  solvingCounter.value = 0;

  // 1. Create session + fetch challenge (merged into one visual step)
  let sessionId: string;
  let ticket: string;
  let challenge: Challenge;
  try {
    const sessionResp = await altchaApi.createSession(props.purpose);
    const parsed = parseFragment(sessionResp.data.webview_url);
    if (parsed === null) {
      setError('验证会话格式无效');
      return;
    }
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

  // 3. Solve locally
  phase.value = 'solving';
  try {
    const solution = await solveChallenge(challenge, {
      counterMode: 'uint32',
      onProgress: (state) => {
        solvingCounter.value = state.counter;
        elapsed.value = state.elapsed;
      },
    });

    if (solution === null) {
      setError('验证超时，请重试');
      return;
    }

    solvedCounter.value = solution.counter;
    solvingCounter.value = solution.counter;

    // 4. Encode and verify
    phase.value = 'verifying';
    const payload = encodeAltchaPayload(challenge, solution);

    const verifyResp = await altchaApi.verify(sessionId, payload);

    totalElapsed.value = Math.floor((Date.now() - totalStart) * 10) / 10;
    phase.value = 'verified';
    emit('verified', verifyResp.data);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('altcha_replayed')) {
      setError('验证结果已被使用，请重新验证');
    } else if (msg.includes('altcha_expired')) {
      setError('验证会话已过期，请重新验证');
    } else if (msg.includes('altcha_invalid')) {
      setError('验证结果无效，请重试');
    } else if (msg.includes('forbidden')) {
      setError('验证会话不属于当前用户');
    } else {
      setError('验证失败，请重试');
    }
  }
}

// ── Lifecycle ────────────────────────────────────────────────────────

onMounted(async () => {
  // Try WASM solver (entire brute-force loop in WASM — one call total).
  const wasmSolve = await getWasmSolver();
  if (wasmSolve) setSolverImpl(wasmSolve);

  if (props.autoStart) {
    void start();
  }
});

// ── Expose ───────────────────────────────────────────────────────────

defineExpose({ start, solvedCounter, totalElapsed });
</script>

<style scoped>
/* ═════════════════════════════════════════════════════════════════════
   Design tokens — project paper style adapted from original ALTCHA
   ═════════════════════════════════════════════════════════════════════ */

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

.altcha[data-visible='true'] {
  display: block;
}

/* ── Main card ──────────────────────────────────────────────────── */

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

/* ── Checkbox + Label row ───────────────────────────────────────── */

.altcha-checkbox-wrap {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

/* ── Checkbox ───────────────────────────────────────────────────── */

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

/* Checkmark */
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

/* Spinner */
.altcha-spinner {
  width: 32rpx;
  height: 32rpx;
  border: 4rpx solid var(--altcha-border-color);
  border-top-color: var(--altcha-spinner-color);
  border-radius: 50%;
  animation: altcha-spin 0.8s linear infinite;
}

@keyframes altcha-spin {
  to { transform: rotate(360deg); }
}

/* Hidden native checkbox */
.altcha-checkbox-native {
  position: absolute;
  opacity: 0;
  pointer-events: none;
  width: 0;
  height: 0;
}

/* ── Label ──────────────────────────────────────────────────────── */

.altcha-label {
  font-size: 28rpx;
  color: var(--altcha-color-base-content);
  line-height: 1.5;
  user-select: none;
  flex: 1;
  min-width: 0;
}

/* ── Progress bar ───────────────────────────────────────────────── */

.altcha-progress-wrap {
  padding: 0 0 0 68rpx; /* align with label, not checkbox */
}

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

/* ── Error ──────────────────────────────────────────────────────── */

.altcha-error {
  padding: 0 0 0 68rpx;
}

.altcha-error-text {
  font-size: 24rpx;
  color: var(--altcha-color-error);
  line-height: 1.5;
}

/* ── Footer ─────────────────────────────────────────────────────── */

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
