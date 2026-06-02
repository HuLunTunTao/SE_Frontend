<template>
  <app-shell title="邮箱验证" subtitle="验证校园邮箱以完成身份认证">
    <view class="card verify-card">
      <view class="verify-hero">
        <text class="verify-hero__icon">✉</text>
        <text class="verify-hero__title">验证你的校园邮箱</text>
        <text class="verify-hero__desc">
          请使用 @cau.edu.cn 邮箱完成验证，验证后即可发布商品、下单交易。
        </text>
      </view>

      <view v-if="!codeSent" class="field">
        <text class="field__label">校园邮箱</text>
        <view class="email-input">
          <input
            v-model="email"
            class="email-input__control"
            placeholder="alice@cau.edu.cn"
          />
          <text class="email-input__suffix">@cau.edu.cn</text>
        </view>
        <text v-if="emailError" class="field__error">{{ emailError }}</text>
        <button
          class="button button--primary"
          :disabled="isSending || cooldown > 0"
          @click="handleSendCode"
        >
          {{ sendButtonText }}
        </button>
      </view>

      <view v-else class="field">
        <text class="field__label">
          验证码已发送至 {{ sentEmail }}
        </text>
        <text class="hint">{{ cooldown > 0 ? `${cooldown}s 后可重新发送` : '' }}</text>

        <view class="code-input">
          <input
            v-model="verifyCode"
            class="code-input__control"
            maxlength="6"
            type="number"
            placeholder="请输入 6 位验证码"
          />
        </view>
        <text v-if="verifyError" class="field__error">{{ verifyError }}</text>

        <button
          class="button button--primary"
          :disabled="isVerifying || verifyCode.length !== 6"
          @click="handleVerify"
        >
          {{ isVerifying ? '验证中...' : '验证' }}
        </button>

        <button class="link-button" :disabled="cooldown > 0" @click="handleResendCode">
          重新发送验证码
        </button>
      </view>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
import { api } from '@/services/apiProvider';
import { setUserSession, showToast } from '@/store/app';

const EMAIL_SUFFIX = '@cau.edu.cn';

const email = ref('');
const verifyCode = ref('');
const codeSent = ref(false);
const sentEmail = ref('');
const isSending = ref(false);
const isVerifying = ref(false);
const cooldown = ref(0);
const emailError = ref('');
const verifyError = ref('');

let cooldownTimer: ReturnType<typeof setInterval> | null = null;

const sendButtonText = ref('发送验证码');

const startCooldown = (seconds: number): void => {
  cooldown.value = seconds;
  if (cooldownTimer) {
    clearInterval(cooldownTimer);
  }
  cooldownTimer = setInterval(() => {
    cooldown.value -= 1;
    if (cooldown.value <= 0) {
      if (cooldownTimer) {
        clearInterval(cooldownTimer);
        cooldownTimer = null;
      }
    }
  }, 1000);
};

const validateEmail = (): boolean => {
  const trimmed = email.value.trim();
  if (!trimmed) {
    emailError.value = '请输入邮箱地址';
    return false;
  }
  const fullEmail = trimmed.includes('@') ? trimmed : `${trimmed}${EMAIL_SUFFIX}`;
  if (!fullEmail.endsWith(EMAIL_SUFFIX)) {
    emailError.value = '仅支持 @cau.edu.cn 校园邮箱';
    return false;
  }
  emailError.value = '';
  return true;
};

const handleSendCode = async (): Promise<void> => {
  if (!validateEmail() || isSending.value) return;

  const fullEmail = email.value.trim().includes('@')
    ? email.value.trim()
    : `${email.value.trim()}${EMAIL_SUFFIX}`;

  isSending.value = true;
  try {
    const result = await api.user.sendEmailCode(fullEmail);
    codeSent.value = true;
    sentEmail.value = result.email;
    startCooldown(result.cooldown_seconds);
    showToast('验证码已发送');
  } catch (error) {
    emailError.value = (error as Error).message || '发送失败';
  } finally {
    isSending.value = false;
  }
};

const handleResendCode = async (): Promise<void> => {
  if (cooldown.value > 0) return;
  emailError.value = '';
  isSending.value = true;
  try {
    const result = await api.user.sendEmailCode(sentEmail.value);
    startCooldown(result.cooldown_seconds);
    showToast('验证码已重新发送');
  } catch (error) {
    emailError.value = (error as Error).message || '发送失败';
  } finally {
    isSending.value = false;
  }
};

const handleVerify = async (): Promise<void> => {
  if (verifyCode.value.length !== 6 || isVerifying.value) return;
  verifyError.value = '';
  isVerifying.value = true;
  try {
    const result = await api.user.verifyEmail(sentEmail.value, verifyCode.value);
    setUserSession({
      token: result.jwt,
      user_id: result.user_id,
      role: result.role,
    });
    showToast('邮箱已验证，身份已升级');
    void uni.navigateBack();
  } catch (error) {
    verifyError.value = (error as Error).message || '验证失败';
  } finally {
    isVerifying.value = false;
  }
};

onUnmounted(() => {
  if (cooldownTimer) {
    clearInterval(cooldownTimer);
  }
});
</script>

<style scoped lang="scss">
.verify-card {
  display: flex;
  flex-direction: column;
  gap: 28rpx;
}

.verify-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  padding: 32rpx 0 8rpx;
  text-align: center;
}

.verify-hero__icon {
  font-size: 64rpx;
}

.verify-hero__title {
  font-size: 36rpx;
  font-weight: 800;
  color: #0f172a;
}

.verify-hero__desc {
  font-size: 24rpx;
  color: #64748b;
  line-height: 1.6;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.field__label {
  font-size: 26rpx;
  font-weight: 700;
  color: #0f172a;
}

.field__error {
  font-size: 22rpx;
  color: #dc2626;
}

.email-input {
  display: flex;
  align-items: center;
  min-height: 88rpx;
  overflow: hidden;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 18rpx;
}

.email-input__control {
  flex: 1;
  height: 88rpx;
  padding: 0 22rpx;
  font-size: 28rpx;
}

.email-input__suffix {
  flex-shrink: 0;
  padding: 0 22rpx;
  font-size: 26rpx;
  color: #0f766e;
  font-weight: 700;
}

.code-input {
  display: flex;
  align-items: center;
  min-height: 88rpx;
  overflow: hidden;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 18rpx;
}

.code-input__control {
  flex: 1;
  height: 88rpx;
  padding: 0 22rpx;
  font-size: 32rpx;
  letter-spacing: 12rpx;
}

.link-button {
  padding: 0;
  margin: 0;
  font-size: 24rpx;
  color: #2563eb;
  background: transparent;
  border: 0;
  text-align: center;
}
</style>
