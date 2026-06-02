<template>
  <app-shell title="登录" subtitle="登录后即可发布和管理你的闲置商品">
    <view class="login-hero">
      <view class="login-hero__badge">Campus Market</view>
      <text class="login-hero__title">把闲置交给同校同学</text>
      <text class="login-hero__description">
        支持手机号密码登录与验证码登录，发布商品和交易前先确认你的身份。
      </text>
    </view>

    <view class="card login-panel">
      <view class="login-tabs">
        <button
          class="login-tabs__item"
          :class="{ 'login-tabs__item--active': loginMode === 'password' }"
          @click="loginMode = 'password'"
        >
          密码登录
        </button>
        <button
          class="login-tabs__item"
          :class="{ 'login-tabs__item--active': loginMode === 'sms' }"
          @click="loginMode = 'sms'"
        >
          验证码登录
        </button>
      </view>

      <view class="field">
        <text class="field__label">手机号</text>
        <view class="phone-input">
          <text class="phone-input__prefix">+86</text>
          <input
            v-model="phone"
            class="phone-input__control"
            maxlength="11"
            type="number"
            placeholder="请输入手机号"
          />
        </view>
        <text v-if="phoneError" class="field__error">{{ phoneError }}</text>
      </view>

      <view v-if="loginMode === 'password'" class="field">
        <view class="field__header">
          <text class="field__label">密码</text>
          <button class="link-button" @click="handleForgotPassword">忘记密码</button>
        </view>
        <view class="password-input">
          <input
            v-model="password"
            class="password-input__control"
            maxlength="16"
            :password="!isPasswordVisible"
            placeholder="8-16位，大小写字母/数字至少两类"
          />
          <button class="link-button" @click="togglePasswordVisible">
            {{ isPasswordVisible ? '隐藏' : '明码' }}
          </button>
        </view>
        <text v-if="passwordError" class="field__error">
          {{ passwordError }}
        </text>
      </view>

      <view v-else class="field">
        <text class="field__label">验证码</text>
        <view class="sms-input">
          <input
            v-model="smsCode"
            class="sms-input__control"
            maxlength="6"
            type="number"
            placeholder="请输入验证码"
          />
          <button
            class="sms-input__button"
            :disabled="smsCountdown > 0 || isSendingSms || isLoginLocked"
            @click="handleSendSmsCode"
          >
            {{ smsButtonText }}
          </button>
        </view>
        <text v-if="smsError" class="field__error">{{ smsError }}</text>
      </view>

      <view class="field">
        <text class="field__label">图形验证码</text>
        <view class="captcha-input">
          <input
            v-model="captchaInput"
            class="captcha-input__control"
            maxlength="4"
            placeholder="请输入右侧验证码"
          />
          <button class="captcha-card" @click="refreshCaptcha">
            <text class="captcha-card__code">{{ captchaCode }}</text>
            <text class="captcha-card__hint">换一张</text>
          </button>
        </view>
        <text v-if="captchaError" class="field__error">
          {{ captchaError }}
        </text>
      </view>

      <button class="agreement" @click="isAgreementChecked = !isAgreementChecked">
        <text
          class="agreement__checkbox"
          :class="{ 'agreement__checkbox--checked': isAgreementChecked }"
        >
          {{ isAgreementChecked ? '✓' : '' }}
        </text>
        <text class="agreement__text"> 我已阅读并同意《用户协议》和《隐私政策》 </text>
      </button>

      <button
        class="button button--primary login-panel__button"
        :disabled="isSubmitting || isLoginLocked"
        @click="handleSubmit"
      >
        {{ loginButtonText }}
      </button>
      <text v-if="failedAttempts > 0 && !isLoginLocked" class="security-hint">
        已连续错误 {{ failedAttempts }} 次，达到 5 次将临时锁定登录。
      </text>

      <text v-if="user" class="hint"> 当前已登录：{{ user.nickname }}（{{ user.contact }}） </text>
    </view>

    <view class="other-login">
      <view class="other-login__divider" />
      <text class="other-login__title">其他登录方式</text>
      <view class="other-login__divider" />
    </view>
    <view class="quick-links quick-links--compact other-login__actions">
      <button class="button" :disabled="isLoginLocked" @click="handleWechatLogin">
        微信一键登录
      </button>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
import { api } from '@/services/apiProvider';
import { setUserSession, showToast, useAppStore } from '@/store/app';
import type { AuthSession } from '@/types/models';

type LoginMode = 'password' | 'sms';

const PHONE_PATTERN = /^1[3-9]\d{9}$/;
const PASSWORD_PATTERN = /^[A-Za-z0-9@#$%^&*]{8,16}$/;
const SMS_CODE_PATTERN = /^\d{6}$/;
const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_SECONDS = 60;

const store = useAppStore();
const user = computed(() => store.user);
const loginMode = ref<LoginMode>('password');
const phone = ref('');
const password = ref('');
const smsCode = ref('');
const captchaInput = ref('');
const captchaCode = ref('');
const isPasswordVisible = ref(false);
const isAgreementChecked = ref(false);
const isSubmitting = ref(false);
const isSendingSms = ref(false);
const smsCountdown = ref(0);
const failedAttempts = ref(0);
const lockCountdown = ref(0);
let smsTimer: ReturnType<typeof setInterval> | null = null;
let lockTimer: ReturnType<typeof setInterval> | null = null;

const normalizedPhone = computed(() => `+86|${phone.value}`);
const isLoginLocked = computed(() => lockCountdown.value > 0);
const smsButtonText = computed(() => {
  if (isSendingSms.value) {
    return '发送中';
  }
  if (smsCountdown.value > 0) {
    return `${smsCountdown.value}s`;
  }
  return '获取验证码';
});
const loginButtonText = computed(() => {
  if (isLoginLocked.value) {
    return `已锁定 ${lockCountdown.value}s`;
  }
  if (isSubmitting.value) {
    return '登录中...';
  }
  return '登录';
});

const phoneError = computed(() => {
  if (phone.value.length === 0) {
    return '';
  }
  return PHONE_PATTERN.test(phone.value) ? '' : '手机号需为 +86|<11位手机号> 格式';
});

const passwordError = computed(() => {
  if (password.value.length === 0) {
    return '';
  }
  if (!PASSWORD_PATTERN.test(password.value)) {
    return '密码需为8-16位，仅支持字母、数字和 @#$%^&*';
  }
  const complexityCount = [
    /[A-Z]/.test(password.value),
    /[a-z]/.test(password.value),
    /\d/.test(password.value),
  ].filter(Boolean).length;
  return complexityCount >= 2 ? '' : '密码需在大写字母、小写字母、数字中至少包含两类';
});

const smsError = computed(() => {
  if (smsCode.value.length === 0) {
    return '';
  }
  return SMS_CODE_PATTERN.test(smsCode.value) ? '' : '验证码需为6位数字';
});

const captchaError = computed(() => {
  if (captchaInput.value.length === 0) {
    return '';
  }
  return captchaInput.value.toUpperCase() === captchaCode.value ? '' : '图形验证码不正确';
});

const buildCaptchaCode = (): string =>
  Array.from({ length: 4 }, () => {
    const index = Math.floor(Math.random() * CAPTCHA_CHARS.length);
    return CAPTCHA_CHARS[index] ?? 'A';
  }).join('');

const finishLogin = (session: AuthSession): void => {
  failedAttempts.value = 0;
  setUserSession({
    user: session.user,
    token: session.jwt,
  });
  showToast('登录成功');
  void uni.navigateBack();
};

const handleWechatLogin = async (): Promise<void> => {
  if (isSubmitting.value || isLoginLocked.value) {
    return;
  }
  isSubmitting.value = true;
  try {
    const loginResult = await new Promise<{ code: string }>(
      (resolve, reject) => {
        uni.login({
          success: (res) => resolve(res),
          fail: (err) => reject(new Error(err.errMsg ?? '微信登录失败')),
        });
      },
    );
    const response = await api.user.login(loginResult.code);
    setUserSession({
      token: response.jwt,
      user_id: response.user_id,
      role: response.role,
    });
    showToast('登录成功');
    if (response.role === 'guest') {
      void uni.navigateTo({ url: '/pages/auth/verify-email' });
    } else {
      void uni.navigateBack();
    }
  } catch {
    recordLoginFailure('微信登录失败，请稍后重试');
  } finally {
    isSubmitting.value = false;
  }
};

const refreshCaptcha = (): void => {
  captchaCode.value = buildCaptchaCode();
  captchaInput.value = '';
};

const startLockCountdown = (): void => {
  lockCountdown.value = LOCK_SECONDS;
  if (lockTimer) {
    clearInterval(lockTimer);
  }
  lockTimer = setInterval(() => {
    lockCountdown.value -= 1;
    if (lockCountdown.value <= 0 && lockTimer) {
      clearInterval(lockTimer);
      lockTimer = null;
      failedAttempts.value = 0;
      refreshCaptcha();
    }
  }, 1000);
};

const recordLoginFailure = (message: string): void => {
  failedAttempts.value += 1;
  refreshCaptcha();
  if (failedAttempts.value >= MAX_FAILED_ATTEMPTS) {
    startLockCountdown();
    showToast('连续错误 5 次，登录已临时锁定', 'warning');
    return;
  }
  showToast(message, 'warning');
};

const validatePhone = (): boolean => {
  if (!PHONE_PATTERN.test(phone.value)) {
    recordLoginFailure('请输入 +86|<手机号> 格式的有效手机号');
    return false;
  }
  return true;
};

const validateAgreement = (): boolean => {
  if (!isAgreementChecked.value) {
    recordLoginFailure('请先勾选协议声明');
    return false;
  }
  return true;
};

const validateCaptcha = (): boolean => {
  if (captchaInput.value.toUpperCase() !== captchaCode.value) {
    recordLoginFailure('请输入正确的图形验证码');
    return false;
  }
  return true;
};

const validatePasswordLogin = (): boolean => {
  if (!validatePhone()) {
    return false;
  }
  if (passwordError.value || password.value.length === 0) {
    recordLoginFailure(passwordError.value || '请输入密码');
    return false;
  }
  return validateCaptcha() && validateAgreement();
};

const validateSmsLogin = (): boolean => {
  if (!validatePhone()) {
    return false;
  }
  if (!SMS_CODE_PATTERN.test(smsCode.value)) {
    recordLoginFailure('请输入6位短信验证码');
    return false;
  }
  return validateCaptcha() && validateAgreement();
};

const togglePasswordVisible = (): void => {
  isPasswordVisible.value = !isPasswordVisible.value;
};

const handleForgotPassword = (): void => {
  showToast('忘记密码流程待接入', 'warning');
};

const startSmsCountdown = (seconds: number): void => {
  smsCountdown.value = seconds;
  if (smsTimer) {
    clearInterval(smsTimer);
  }
  smsTimer = setInterval(() => {
    smsCountdown.value -= 1;
    if (smsCountdown.value <= 0 && smsTimer) {
      clearInterval(smsTimer);
      smsTimer = null;
    }
  }, 1000);
};

const handleSendSmsCode = async (): Promise<void> => {
  if (
    !validatePhone() ||
    !validateCaptcha() ||
    smsCountdown.value > 0 ||
    isSendingSms.value ||
    isLoginLocked.value
  ) {
    return;
  }
  isSendingSms.value = true;
  try {
    const response = await api.mockExtensions!.sendSmsCode(normalizedPhone.value);
    startSmsCountdown(response.expires_in);
    showToast('验证码已发送');
  } catch {
    showToast('验证码发送失败，请稍后重试', 'warning');
  } finally {
    isSendingSms.value = false;
  }
};

const handleSubmit = async (): Promise<void> => {
  if (isSubmitting.value || isLoginLocked.value) {
    return;
  }
  const isValid = loginMode.value === 'password' ? validatePasswordLogin() : validateSmsLogin();
  if (!isValid) {
    return;
  }
  isSubmitting.value = true;
  try {
    const response =
      loginMode.value === 'password'
        ? await api.mockExtensions!.loginWithPassword({
            phone: normalizedPhone.value,
            password: password.value,
          })
        : await api.mockExtensions!.loginWithSms({
            phone: normalizedPhone.value,
            code: smsCode.value,
          });
    finishLogin(response);
  } catch {
    recordLoginFailure('登录失败，请稍后重试');
  } finally {
    isSubmitting.value = false;
  }
};

refreshCaptcha();

onUnmounted(() => {
  if (smsTimer) {
    clearInterval(smsTimer);
  }
  if (lockTimer) {
    clearInterval(lockTimer);
  }
});
</script>

<style scoped lang="scss">
.login-hero {
  position: relative;
  overflow: hidden;
  min-height: 340rpx;
  padding: 44rpx;
  margin-bottom: 24rpx;
  color: #ffffff;
  background:
    radial-gradient(circle at 85% 8%, rgba(255, 255, 255, 0.42), transparent 30%),
    linear-gradient(135deg, #0f766e 0%, #2563eb 100%);
  border-radius: 36rpx;
}

.login-hero::after {
  position: absolute;
  right: -90rpx;
  bottom: -110rpx;
  width: 280rpx;
  height: 280rpx;
  content: '';
  border: 36rpx solid rgba(255, 255, 255, 0.16);
  border-radius: 50%;
}

.login-hero__badge {
  display: inline-flex;
  padding: 10rpx 18rpx;
  margin-bottom: 42rpx;
  font-size: 22rpx;
  font-weight: 700;
  color: #ecfeff;
  border: 2rpx solid rgba(255, 255, 255, 0.32);
  border-radius: 999rpx;
}

.login-hero__title {
  position: relative;
  z-index: 1;
  display: block;
  max-width: 520rpx;
  font-size: 52rpx;
  font-weight: 800;
  line-height: 1.15;
}

.login-hero__description {
  position: relative;
  z-index: 1;
  display: block;
  max-width: 560rpx;
  margin-top: 22rpx;
  font-size: 26rpx;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.82);
}

.login-panel {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.login-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12rpx;
  padding: 8rpx;
  background: #f1f5f9;
  border-radius: 999rpx;
}

.login-tabs__item {
  height: 72rpx;
  margin: 0;
  font-size: 26rpx;
  color: #64748b;
  background: transparent;
  border: 0;
  border-radius: 999rpx;
}

.login-tabs__item--active {
  font-weight: 700;
  color: #0f766e;
  background: #ffffff;
  box-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.08);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.field__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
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

.phone-input,
.password-input,
.sms-input,
.captcha-input {
  display: flex;
  align-items: center;
  min-height: 88rpx;
  overflow: hidden;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 18rpx;
}

.phone-input__prefix {
  flex-shrink: 0;
  padding: 0 22rpx;
  font-size: 28rpx;
  font-weight: 700;
  color: #0f766e;
  border-right: 2rpx solid #e2e8f0;
}

.phone-input__control,
.password-input__control,
.sms-input__control,
.captcha-input__control {
  flex: 1;
  height: 88rpx;
  padding: 0 22rpx;
  font-size: 28rpx;
}

.link-button {
  padding: 0;
  margin: 0;
  font-size: 24rpx;
  line-height: 1;
  color: #2563eb;
  background: transparent;
  border: 0;
}

.sms-input__button {
  flex-shrink: 0;
  min-width: 180rpx;
  height: 68rpx;
  margin-right: 10rpx;
  font-size: 24rpx;
  line-height: 68rpx;
  color: #ffffff;
  background: #0f766e;
  border: 0;
  border-radius: 999rpx;
}

.captcha-card {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 190rpx;
  height: 76rpx;
  margin-right: 8rpx;
  background:
    linear-gradient(135deg, rgba(15, 118, 110, 0.12), rgba(37, 99, 235, 0.12)),
    repeating-linear-gradient(
      -18deg,
      transparent 0,
      transparent 10rpx,
      rgba(15, 23, 42, 0.08) 12rpx
    );
  border: 2rpx solid #99f6e4;
  border-radius: 18rpx;
}

.captcha-card__code {
  font-size: 34rpx;
  font-weight: 800;
  line-height: 1;
  color: #0f766e;
  letter-spacing: 8rpx;
}

.captcha-card__hint {
  margin-top: 6rpx;
  font-size: 20rpx;
  color: #64748b;
}

.agreement {
  display: flex;
  gap: 14rpx;
  align-items: center;
  padding: 0;
  margin: 0;
  text-align: left;
  background: transparent;
  border: 0;
}

.agreement__checkbox {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 34rpx;
  height: 34rpx;
  font-size: 24rpx;
  font-weight: 700;
  color: #ffffff;
  border: 2rpx solid #94a3b8;
  border-radius: 8rpx;
}

.agreement__checkbox--checked {
  background: #0f766e;
  border-color: #0f766e;
}

.agreement__text {
  font-size: 24rpx;
  color: #64748b;
}

.login-panel__button {
  width: 100%;
  height: 92rpx;
  line-height: 92rpx;
}

.security-hint {
  font-size: 24rpx;
  color: #b45309;
  text-align: center;
}

.other-login {
  display: flex;
  gap: 18rpx;
  align-items: center;
  margin: 34rpx 0 20rpx;
}

.other-login__divider {
  flex: 1;
  height: 2rpx;
  background: #e2e8f0;
}

.other-login__title {
  font-size: 24rpx;
  color: #94a3b8;
}

.other-login__actions {
  justify-content: center;
}
</style>
