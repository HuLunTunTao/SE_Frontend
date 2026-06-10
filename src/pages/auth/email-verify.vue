<template>
  <app-shell title="邮箱认证" subtitle="完成校内身份认证后即可发布和交易">
    <view class="card">
      <text class="section-title">农大邮箱</text>
      <text class="hint verification-notice">
        仅支持“学工号@cau.edu.cn”，不能使用姓名、昵称等别名邮箱。
      </text>
      <input v-model="email" class="input" placeholder="请输入学工号@cau.edu.cn" />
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
      <view class="appeal-actions">
        <button class="button" @click="goToAppeal">提交邮箱异常申诉</button>
        <button class="button" @click="goToAppealProgress">查看申诉进度</button>
      </view>
      <text v-if="latestAppealStatus" class="hint">最近申诉：{{ latestAppealStatus }}</text>
      <text class="hint">认证成功后，账号将从游客升级为认证用户。</text>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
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

const appealUrl = computed(() => {
  const redirect = encodeURIComponent(getRedirectParam());
  const appealEmail = encodeURIComponent(email.value.trim());
  return `/pages/appeals/create?email=${appealEmail}&redirect=${redirect}`;
});

const latestAppealStatus = computed(() => {
  if (latestAppeal.value?.status === 'pending') return '待审核';
  if (latestAppeal.value?.status === 'approved') return '已通过';
  if (latestAppeal.value?.status === 'rejected') return '已驳回';
  return '';
});

const sendCode = async (): Promise<void> => {
  if (isSending.value || countdown.value > 0) {
    return;
  }
  isSending.value = true;
  try {
    const response = await authApi.sendEmailCode(email.value);
    startCountdown(response.data.cooldown_seconds || 60);
    showToast('验证码已发送');
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    showToast(resolveEmailErrorMessage(message, '验证码发送失败'), 'warning');
  } finally {
    isSending.value = false;
  }
};

const goToAppeal = (): void => {
  navigate(appealUrl.value);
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
  if (timer) {
    clearInterval(timer);
  }
});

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
  };
  return messages[message] ?? fallback;
};
</script>

<style scoped>
.verification-notice {
  display: block;
  margin-bottom: 16rpx;
}

.appeal-actions {
  margin-top: 16rpx;
}
</style>
