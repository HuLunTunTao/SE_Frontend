<template>
  <page-shell title="邮箱认证" subtitle="完成校内身份认证后即可发布和交易">
    <!-- 流程提示 -->
    <view class="verify-flow">
      <text class="verify-flow__text">微信登录完成 → 校内邮箱认证 → 可发布与交易</text>
    </view>

    <!-- 认证表单 -->
    <view class="paper-panel">
      <text class="paper-label">农大邮箱</text>
      <text class="paper-hint" style="display: block; margin-bottom: 12rpx">
        仅支持「学工号@cau.edu.cn」，不能使用姓名、昵称等别名邮箱。
      </text>
      <input
        v-model="email"
        class="paper-input"
        placeholder="请输入学工号@cau.edu.cn"
        type="text"
      />

      <!-- ALTCHA proof-of-work — must pass before sending code -->
      <altcha-challenge
        ref="altchaRef"
        class="email-altcha"
        purpose="email_verification"
        @verified="onAltchaVerified"
        @failed="onAltchaFailed"
      />

      <text class="paper-label">验证码</text>
      <view class="verify-code-row">
        <input
          v-model="code"
          class="verify-code-row__input"
          maxlength="6"
          type="number"
          placeholder="请输入 6 位验证码"
        />
        <button
          class="paper-btn paper-btn--sm verify-code-row__send"
          :disabled="isSending || countdown > 0 || !altchaReady"
          @click="sendCode"
        >
          {{ sendButtonText }}
        </button>
      </view>

      <button
        class="paper-btn paper-btn--primary"
        style="width: 100%; margin-top: 24rpx"
        :disabled="isVerifying"
        @click="verify"
      >
        {{ isVerifying ? '认证中...' : '完成认证' }}
      </button>
    </view>

    <!-- 申诉帮助区 -->
    <view class="paper-panel">
      <text class="paper-section-title">需要帮助？</text>
      <text class="paper-hint" style="display: block; margin-bottom: 20rpx">
        如邮箱无法自动验证，可提交申诉由管理员人工审核。
      </text>

      <!-- 最近申诉状态 -->
      <view v-if="latestAppeal" class="appeal-status">
        <view class="appeal-status__row">
          <text class="appeal-status__label">最近申诉</text>
          <text
            class="appeal-status__value"
            :class="`appeal-status__value--${latestAppeal.status}`"
          >
            {{ appealStatusText }}
          </text>
        </view>
        <button
          class="paper-btn paper-btn--sm"
          style="margin-top: 12rpx"
          @click="goToAppealProgress"
        >
          查看申诉进度
        </button>
      </view>
      <view v-else class="appeal-help-links">
        <button class="paper-btn paper-btn--sm" @click="goToAppeal">提交邮箱异常申诉</button>
        <button
          class="paper-btn paper-btn--sm"
          style="margin-top: 10rpx"
          @click="goToAppealProgress"
        >
          查看申诉进度
        </button>
      </view>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import AltchaChallenge from '@/components/user/altcha-challenge.vue';
import { getRedirectParam } from '@/services/authGuard';
import { appealApi, authApi } from '@/services/api';
import { navigate, replace } from '@/services/router';
import { setUserSession, showToast, useAppStore } from '@/store/app';
import type { VerificationAppeal } from '@/types/models';

const CODE_PATTERN = /^\d{6}$/;

const store = useAppStore();
const email = ref('');
const code = ref('');
const isSending = ref(false);
const isVerifying = ref(false);
const latestAppeal = ref<VerificationAppeal | null>(null);
const countdown = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;

import type { AltchaVerifyResponse } from '@/services/real/altcha';

// ALTCHA state
const altchaRef = ref<InstanceType<typeof AltchaChallenge> | null>(null);
const altchaReady = ref(false);
const proofToken = ref('');

const sendButtonText = computed(() => {
  if (isSending.value) return '发送中';
  if (countdown.value > 0) return `${countdown.value}s`;
  if (!altchaReady.value) return '请先完成安全验证';
  return '发送验证码';
});

const appealStatusText = computed(() => {
  if (latestAppeal.value?.status === 'pending') return '待审核';
  if (latestAppeal.value?.status === 'approved') return '已通过';
  if (latestAppeal.value?.status === 'rejected') return '已驳回';
  return '';
});

const startCountdown = (seconds: number): void => {
  countdown.value = seconds;
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  }, 1000);
};

function onAltchaVerified(data: AltchaVerifyResponse): void {
  altchaReady.value = true;
  proofToken.value = data.proof_token;
}

function onAltchaFailed(): void {
  altchaReady.value = false;
}

const sendCode = async (): Promise<void> => {
  if (isSending.value || countdown.value > 0) return;
  isSending.value = true;
  try {
    const response = await authApi.sendEmailCode(email.value, proofToken.value);
    startCountdown(response.data.cooldown_seconds || 60);
    showToast('验证码已发送');
    // Proof consumed — reset ALTCHA state so user can re-verify if needed
    altchaReady.value = false;
    proofToken.value = '';
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (isAltchaError(message)) {
      // Proof rejected — force re-verification
      altchaReady.value = false;
      proofToken.value = '';
    }
    showToast(resolveEmailErrorMessage(message, '验证码发送失败'), 'warning');
  } finally {
    isSending.value = false;
  }
};

const goToAppeal = (): void => {
  const redirect = encodeURIComponent(getRedirectParam());
  const appealEmail = encodeURIComponent(email.value.trim());
  navigate(`/pages/appeals/create?email=${appealEmail}&redirect=${redirect}`);
};

const fetchLatestAppeal = async (): Promise<boolean> => {
  try {
    const response = await appealApi.getLatestAppeal();
    latestAppeal.value = response.data;
    return true;
  } catch {
    latestAppeal.value = null;
    return false;
  }
};

const goToAppealProgress = async (): Promise<void> => {
  const loaded = await fetchLatestAppeal();
  if (!loaded) {
    showToast('申诉进度加载失败，请稍后重试', 'warning');
    return;
  }
  if (!latestAppeal.value) {
    showToast('暂无邮箱申诉记录', 'warning');
    return;
  }
  navigate(
    `/pages/appeals/detail?appeal_id=${encodeURIComponent(
      String(latestAppeal.value.appeal_id),
    )}&redirect=${encodeURIComponent(getRedirectParam())}`,
  );
};

const verify = async (): Promise<void> => {
  if (!CODE_PATTERN.test(code.value)) {
    showToast('请输入 6 位验证码', 'warning');
    return;
  }
  if (!store.user) {
    replace('/pages/auth/login');
    return;
  }
  isVerifying.value = true;
  try {
    const response = await authApi.verifyEmailCode(email.value, code.value);
    setUserSession({
      user: { ...store.user, auth_role: 'user' },
      token: response.data.jwt,
      expiresIn: response.data.expires_in,
    });
    showToast('邮箱认证成功');
    replace(getRedirectParam());
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    showToast(resolveEmailErrorMessage(message, '认证失败'), 'warning');
  } finally {
    isVerifying.value = false;
  }
};

onMounted(() => {
  if (!store.user || !store.token) {
    replace(`/pages/auth/login?redirect=${encodeURIComponent(getRedirectParam())}`);
    return;
  }
  if (store.user.auth_role !== 'guest') {
    replace(getRedirectParam());
    return;
  }
  void fetchLatestAppeal();
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
});

const isAltchaError = (message: string): boolean => {
  return message.startsWith('altcha_');
};

const resolveEmailErrorMessage = (message: string, fallback: string): string => {
  const messages: Record<string, string> = {
    invalid_params: '邮箱格式不符合认证要求，如确为本人农大邮箱可提交申诉',
    email_required: '请输入学工号邮箱',
    email_domain_not_allowed: '仅支持学工号@cau.edu.cn，不能使用其他邮箱',
    email_identity_format_not_allowed: '该邮箱不符合学工号规则，如确为本人邮箱可提交申诉',
    email_already_verified: '当前账号已完成邮箱认证',
    email_already_bound: '该邮箱已被其他账号绑定',
    email_rate_limited: '发送过于频繁，请稍后再试',
    email_send_failed: '邮件服务发送失败，请稍后重试',
    not_found: '请先发送验证码',
    conflict: '验证码错误或已过期',
    internal_error: '服务暂时异常，请稍后重试',
    network_error: '网络连接失败，请稍后重试',
    altcha_expired: '安全验证已过期，请重新完成验证',
    altcha_invalid: '安全验证无效，请重新完成验证',
    altcha_replayed: '安全验证已被使用，请重新完成验证',
    altcha_rate_limited: '操作过于频繁，请稍后再试',
    altcha_disabled: '安全验证服务暂不可用',
    forbidden: '安全验证不属于当前用户',
  };
  return messages[message] ?? fallback;
};
</script>

<style scoped>
.verify-flow {
  background: #e8f3ec;
  border: 1rpx solid #b8d8c4;
  border-radius: 6rpx;
  padding: 16rpx 24rpx;
  margin-bottom: 24rpx;
}

.verify-flow__text {
  font-size: 24rpx;
  color: #00873c;
  line-height: 1.6;
}

.email-altcha {
  margin: 24rpx 0;
}

.verify-code-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
}

.verify-code-row__input {
  flex: 1;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  height: 88rpx;
  padding: 0 22rpx;
  font-size: 28rpx;
  color: #1c1c1c;
}

.verify-code-row__send {
  flex-shrink: 0;
  min-width: 160rpx;
}

.appeal-status {
  padding: 16rpx 20rpx;
  background: #f3f1e8;
  border-radius: 6rpx;
}

.appeal-status__row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.appeal-status__label {
  font-size: 24rpx;
  color: #736b61;
}

.appeal-status__value {
  font-size: 24rpx;
  font-weight: 600;
}

.appeal-status__value--pending {
  color: #a2622a;
}

.appeal-status__value--approved {
  color: #00873c;
}

.appeal-status__value--rejected {
  color: #b3261e;
}

.appeal-help-links {
  display: flex;
  flex-direction: column;
}
</style>
