<template>
  <app-shell title="微信登录" subtitle="登录后可继续访问校园二手交易功能">
    <view class="login-hero">
      <view class="login-hero__badge">Campus Market</view>
      <text class="login-hero__title">使用微信身份进入校园二手交易</text>
      <text class="login-hero__description">
        登录成功后，如账号尚未完成农大邮箱认证，将继续进入邮箱认证页。
      </text>
    </view>

    <view v-if="step === 'login'" class="card login-panel">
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
        :disabled="isSubmitting"
        @click="handleWechatLogin"
      >
        {{ isSubmitting ? '微信登录中...' : '微信登录' }}
      </button>

      <text v-if="lastError" class="error-text">{{ lastError }}</text>
      <text v-if="user" class="hint"> 当前已登录：{{ user.nickname || '未设置昵称' }} </text>

      <view v-if="APP_CONFIG.showDevLogin" class="dev-login-section">
        <view class="dev-login__toggle" @click="showDevSection = !showDevSection">
          <text class="dev-login__toggle-text">🔧 开发测试身份入口</text>
          <text class="dev-login__toggle-arrow">{{ showDevSection ? '▾' : '▸' }}</text>
        </view>
        <view v-if="showDevSection" class="dev-login__panel">
          <text class="dev-login__hint">
            仅供开发测试使用，输入已存在的用户 ID 即可切换身份登录。生产环境不可用。
          </text>
          <view class="dev-login__row">
            <input
              v-model="devUserId"
              class="dev-login__input"
              type="number"
              placeholder="输入 userId"
            />
            <button
              class="button button--small dev-login__button"
              :disabled="isSubmitting || devUserId.length === 0"
              @click="handleDevLogin"
            >
              {{ isSubmitting ? '登录中...' : '以该身份登录' }}
            </button>
          </view>
        </view>
      </view>
    </view>

    <view v-else class="card login-panel">
      <text class="section-title">完善头像和昵称</text>
      <text class="hint">使用微信提供的头像昵称能力完善账号资料。</text>

      <button class="avatar-picker" open-type="chooseAvatar" @chooseavatar="handleChooseAvatar">
        <image
          v-if="selectedAvatarUrl"
          class="avatar-picker__image"
          :src="selectedAvatarUrl"
          mode="aspectFill"
        />
        <text v-else class="avatar-picker__placeholder">选择微信头像</text>
      </button>

      <view class="profile-field">
        <text class="profile-field__label">微信昵称</text>
        <input
          v-model="nicknameInput"
          class="profile-field__input"
          type="nickname"
          placeholder="点击选择或填写微信昵称"
        />
        <text class="profile-field__hint">若键盘上方出现微信昵称，点击后会自动填入。</text>
      </view>

      <button
        class="button button--primary login-panel__button"
        :disabled="isSubmitting"
        @click="handleProfileSubmit"
      >
        {{ isSubmitting ? '保存中...' : '保存并继续' }}
      </button>
      <text v-if="lastError" class="error-text">{{ lastError }}</text>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
import { APP_CONFIG } from '@/config/app';
import { getRedirectParam } from '@/services/authGuard';
import { authApi, imageApi } from '@/services/api';
import { replace } from '@/services/router';
import { setUserSession, showToast, useAppStore } from '@/store/app';
import type { AuthSession, ImageId } from '@/types/models';

const DEFAULT_WECHAT_NICKNAMES = new Set(['微信用户', '微信用户1', '微信用户2']);

const store = useAppStore();
const user = computed(() => store.user);
const step = ref<'login' | 'profile'>('login');
const nicknameInput = ref('');
const selectedAvatarUrl = ref('');
const pendingSession = ref<AuthSession | null>(null);
const pendingLoginMethod = ref<'wechat' | 'dev'>('wechat');
const isAgreementChecked = ref(false);
const isSubmitting = ref(false);
const lastError = ref('');
const showDevSection = ref(false);
const devUserId = ref('');

const normalizeNickname = (value: string): string => value.trim();

const isUsableNickname = (value: string): boolean => {
  const nickname = normalizeNickname(value);
  return nickname.length > 0 && !DEFAULT_WECHAT_NICKNAMES.has(nickname);
};

const shouldUploadImagePath = (value: string): boolean =>
  value.length > 0 && !/^https?:\/\//i.test(value);

const getWechatLoginCode = async (): Promise<string> => {
  const loginResult = await uni.login({ provider: 'weixin' });
  const code = loginResult.code;
  if (typeof code !== 'string' || code.length === 0) {
    throw new Error('wechat_login_failed');
  }
  return code;
};

const handleChooseAvatar = (event: { detail?: { avatarUrl?: string } }): void => {
  selectedAvatarUrl.value = event.detail?.avatarUrl ?? '';
};

const shouldCompleteProfile = (session: AuthSession): boolean =>
  session.is_new_user === true || !isUsableNickname(session.user.nickname);

const buildSessionWithProfileInput = (session: AuthSession, nickname: string): AuthSession => {
  return {
    ...session,
    user: {
      ...session.user,
      nickname: normalizeNickname(nickname),
      avatar: selectedAvatarUrl.value || session.user.avatar,
    },
  };
};

const syncProfileInput = async (session: AuthSession, nickname: string): Promise<AuthSession> => {
  setUserSession({
    user: session.user,
    token: session.jwt,
    expiresIn: session.expires_in,
  });
  const updatePayload: { nickname: string; avatar_image_id?: ImageId; contact: string } = {
    nickname: normalizeNickname(nickname),
    contact: session.user.contact,
  };
  if (session.user.auth_role !== 'guest' && shouldUploadImagePath(selectedAvatarUrl.value)) {
    const avatarResponse = await imageApi.uploadImage(selectedAvatarUrl.value);
    updatePayload.avatar_image_id = avatarResponse.data.image_id;
  }
  const response = await authApi.updateProfile(updatePayload);
  return {
    ...session,
    user: {
      ...response.data,
      avatar: response.data.avatar || selectedAvatarUrl.value || session.user.avatar,
      auth_role: session.user.auth_role,
      roles: session.user.roles,
    },
  };
};

const finishLogin = (session: AuthSession, loginMethod: 'wechat' | 'dev' = 'wechat'): void => {
  setUserSession({
    user: session.user,
    token: session.jwt,
    expiresIn: session.expires_in,
  });
  const prefix = loginMethod === 'dev' ? '开发测试登录成功' : '微信登录成功';
  showToast(session.role === 'guest' ? `${prefix}，请完成农大邮箱认证` : prefix);
  const redirect = getRedirectParam();
  if (session.role === 'guest') {
    replace(`/pages/auth/email-verify?redirect=${encodeURIComponent(redirect)}`);
    return;
  }
  replace(redirect);
};

const handleDevLogin = async (): Promise<void> => {
  if (isSubmitting.value) {
    return;
  }
  // Intentionally skip the agreement checkbox check — this is a dev-only
  // tool, not a real user login flow. Production builds exclude this code
  // entirely via APP_CONFIG.showDevLogin tree-shaking.
  lastError.value = '';
  const userId = Number(devUserId.value);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    lastError.value = '请输入有效的用户 ID';
    showToast(lastError.value, 'warning');
    return;
  }
  isSubmitting.value = true;
  try {
    const response = await authApi.loginWithDevIdentity(userId);
    if (shouldCompleteProfile(response.data)) {
      pendingSession.value = response.data;
      pendingLoginMethod.value = 'dev';
      nicknameInput.value = isUsableNickname(response.data.user.nickname)
        ? response.data.user.nickname
        : '';
      selectedAvatarUrl.value = response.data.user.avatar;
      step.value = 'profile';
      showToast('开发测试登录成功，请完善资料');
      return;
    }
    setUserSession({
      user: response.data.user,
      token: response.data.jwt,
      expiresIn: response.data.expires_in,
    });
    finishLogin(response.data, 'dev');
  } catch (error) {
    const code = error instanceof Error ? error.message : 'network_error';
    if (code === 'not_found') {
      lastError.value = '用户不存在';
    } else if (code === 'forbidden') {
      lastError.value = '该用户已被封禁或不可用';
    } else if (code === 'network_error') {
      lastError.value = '网络异常，请稍后重试';
    } else {
      lastError.value = '开发测试登录失败，请确认环境配置';
    }
    showToast(lastError.value, 'warning');
  } finally {
    isSubmitting.value = false;
  }
};

const handleWechatLogin = async (): Promise<void> => {
  if (isSubmitting.value) {
    return;
  }
  lastError.value = '';
  if (!isAgreementChecked.value) {
    lastError.value = '请先勾选协议声明';
    showToast(lastError.value, 'warning');
    return;
  }
  isSubmitting.value = true;
  try {
    const code = await getWechatLoginCode();
    const response = await authApi.loginWithWechat(code);
    if (shouldCompleteProfile(response.data)) {
      pendingSession.value = response.data;
      pendingLoginMethod.value = 'wechat';
      nicknameInput.value = isUsableNickname(response.data.user.nickname)
        ? response.data.user.nickname
        : '';
      selectedAvatarUrl.value = response.data.user.avatar;
      step.value = 'profile';
      showToast('微信登录成功，请完善资料');
      return;
    }
    setUserSession({
      user: response.data.user,
      token: response.data.jwt,
      expiresIn: response.data.expires_in,
    });
    finishLogin(response.data);
  } catch (error) {
    const code = error instanceof Error ? error.message : 'network_error';
    if (code === 'forbidden') {
      lastError.value = '账号被封禁或不可用';
    } else if (code === 'unauthorized' || code === 'wechat_exchange_failed') {
      lastError.value = '微信登录失败，请重试';
    } else if (code === 'network_error') {
      lastError.value = '网络异常，请稍后重试';
    } else {
      lastError.value = '微信登录失败，请重试';
    }
    showToast(lastError.value, 'warning');
  } finally {
    isSubmitting.value = false;
  }
};

const handleProfileSubmit = async (): Promise<void> => {
  if (isSubmitting.value || !pendingSession.value) {
    return;
  }
  lastError.value = '';
  if (!isUsableNickname(nicknameInput.value)) {
    lastError.value = '请先选择或填写微信昵称';
    showToast(lastError.value, 'warning');
    return;
  }
  isSubmitting.value = true;
  try {
    const sessionWithProfile = buildSessionWithProfileInput(
      pendingSession.value,
      nicknameInput.value,
    );
    const finalSession = await syncProfileInput(sessionWithProfile, nicknameInput.value);
    pendingSession.value = null;
    finishLogin(finalSession, pendingLoginMethod.value);
  } catch {
    lastError.value = '资料保存失败，请稍后重试';
    showToast(lastError.value, 'warning');
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<style scoped lang="scss">
.login-hero {
  position: relative;
  min-height: 340rpx;
  padding: 44rpx;
  margin-bottom: 24rpx;
  overflow: hidden;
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
  max-width: 560rpx;
  font-size: 48rpx;
  font-weight: 800;
  line-height: 1.18;
}

.login-hero__description {
  position: relative;
  z-index: 1;
  display: block;
  max-width: 580rpx;
  margin-top: 22rpx;
  font-size: 26rpx;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.82);
}

.login-panel {
  display: flex;
  flex-direction: column;
  gap: 28rpx;
}

.avatar-picker {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 144rpx;
  height: 144rpx;
  padding: 0;
  margin: 0 auto;
  overflow: hidden;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 50%;
}

.avatar-picker__image {
  width: 144rpx;
  height: 144rpx;
}

.avatar-picker__placeholder {
  width: 96rpx;
  font-size: 22rpx;
  line-height: 1.35;
  color: #64748b;
  text-align: center;
}

.profile-field {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.profile-field__label {
  font-size: 26rpx;
  font-weight: 700;
  color: #0f172a;
}

.profile-field__input {
  height: 88rpx;
  padding: 0 22rpx;
  font-size: 28rpx;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 18rpx;
}

.profile-field__hint {
  font-size: 22rpx;
  line-height: 1.5;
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

.error-text {
  font-size: 24rpx;
  color: #dc2626;
  text-align: center;
}

.dev-login-section {
  margin-top: 28rpx;
  border-top: 2rpx solid #e2e8f0;
}

.dev-login__toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;
}

.dev-login__toggle-text {
  font-size: 24rpx;
  color: #64748b;
}

.dev-login__toggle-arrow {
  font-size: 28rpx;
  color: #94a3b8;
}

.dev-login__panel {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding-bottom: 20rpx;
}

.dev-login__hint {
  font-size: 22rpx;
  line-height: 1.6;
  color: #94a3b8;
}

.dev-login__row {
  display: flex;
  gap: 16rpx;
  align-items: center;
}

.dev-login__input {
  flex: 1;
  height: 72rpx;
  padding: 0 18rpx;
  font-size: 26rpx;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 12rpx;
}

.dev-login__button {
  flex-shrink: 0;
  height: 72rpx;
  padding: 0 24rpx;
  font-size: 24rpx;
  line-height: 72rpx;
}
</style>
