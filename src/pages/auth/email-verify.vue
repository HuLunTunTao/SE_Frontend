<template>
  <app-shell title="邮箱认证" subtitle="完成校内身份认证后即可发布和交易">
    <view class="card">
      <text class="section-title">农大邮箱</text>
      <input v-model="email" class="input" placeholder="请输入 @cau.edu.cn 邮箱" />
      <view class="sms-input">
        <input
          v-model="code"
          class="sms-input__control"
          maxlength="6"
          type="number"
          placeholder="请输入 6 位验证码"
        />
        <button class="sms-input__button" :disabled="isSending || countdown > 0" @click="sendCode">
          {{ sendButtonText }}
        </button>
      </view>
      <button
        class="button button--primary login-panel__button"
        :disabled="isVerifying"
        @click="verify"
      >
        {{ isVerifying ? '认证中...' : '完成认证' }}
      </button>
      <button v-if="showAppealButton" class="button" @click="goToAppeal">提交邮箱异常申诉</button>
      <text class="hint">认证成功后，账号将从游客升级为认证用户。</text>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
import { getRedirectParam } from '@/services/authGuard';
import { authApi } from '@/services/api';
import { setUserSession, showToast, useAppStore } from '@/store/app';

const CODE_PATTERN = /^\d{6}$/;

const store = useAppStore();
const email = ref('');
const code = ref('');
const isSending = ref(false);
const isVerifying = ref(false);
const showAppealButton = ref(false);
const countdown = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;

const sendButtonText = computed(() => {
  if (isSending.value) return '发送中';
  if (countdown.value > 0) return `${countdown.value}s`;
  return '发送验证码';
});

const startCountdown = (seconds: number): void => {
  countdown.value = seconds;
  if (timer) {
    clearInterval(timer);
  }
  timer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  }, 1000);
};

const validateEmail = (): boolean => {
  if (!isCauEmailDomain(email.value)) {
    showAppealButton.value = false;
    showToast('请输入农大邮箱', 'warning');
    return false;
  }
  return true;
};

const appealUrl = computed(() => {
  const redirect = encodeURIComponent(getRedirectParam());
  const appealEmail = encodeURIComponent(email.value.trim());
  return `/pages/appeals/create?email=${appealEmail}&redirect=${redirect}`;
});

const sendCode = async (): Promise<void> => {
  if (!validateEmail() || isSending.value || countdown.value > 0) {
    return;
  }
  isSending.value = true;
  showAppealButton.value = false;
  try {
    const response = await authApi.sendEmailCode(email.value);
    startCountdown(response.data.cooldown_seconds || 60);
    showToast('验证码已发送');
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'invalid_params' && isCauEmailDomain(email.value)) {
      showAppealButton.value = true;
      showToast('邮箱格式暂不能自动验证，可提交申诉', 'warning');
      return;
    }
    showToast(
      message === 'conflict' ? '该邮箱已被绑定或请求过于频繁' : '验证码发送失败',
      'warning',
    );
  } finally {
    isSending.value = false;
  }
};

const goToAppeal = (): void => {
  void uni.navigateTo({ url: appealUrl.value });
};

const isCauEmailDomain = (value: string): boolean => {
  const normalized = value.trim().toLowerCase();
  const atIndex = normalized.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === normalized.length - 1) {
    return false;
  }
  return normalized.slice(atIndex + 1) === 'cau.edu.cn';
};

const verify = async (): Promise<void> => {
  if (!validateEmail()) {
    return;
  }
  if (!CODE_PATTERN.test(code.value)) {
    showToast('请输入 6 位验证码', 'warning');
    return;
  }
  if (!store.user) {
    void uni.redirectTo({ url: '/pages/auth/login' });
    return;
  }
  isVerifying.value = true;
  try {
    const response = await authApi.verifyEmailCode(email.value, code.value);
    setUserSession({
      user: { ...store.user, auth_role: 'user' },
      token: response.data.jwt,
    });
    showToast('邮箱认证成功');
    void uni.redirectTo({ url: getRedirectParam() });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    showToast(
      message === 'not_found' || message === 'conflict' ? '验证码错误或已过期' : '认证失败',
      'warning',
    );
  } finally {
    isVerifying.value = false;
  }
};

onMounted(() => {
  if (!store.user || !store.token) {
    void uni.redirectTo({
      url: `/pages/auth/login?redirect=${encodeURIComponent(getRedirectParam())}`,
    });
    return;
  }
  if (store.user.auth_role !== 'guest') {
    void uni.redirectTo({ url: getRedirectParam() });
  }
});

onUnmounted(() => {
  if (timer) {
    clearInterval(timer);
  }
});
</script>
