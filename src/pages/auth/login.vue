<template>
  <view class="login-page">
    <!-- 登录面板 -->
    <view v-if="step === 'login'" class="login-panel">
      <view class="login-panel__brand">
        <text class="login-panel__title">校园二手交易</text>
        <text class="login-panel__desc">
          使用微信身份登录，完成后可继续访问校园二手交易功能。
        </text>
      </view>

      <!-- 协议勾选 -->
      <view class="login-agreement" @click="isAgreementChecked = !isAgreementChecked">
        <view
          class="login-agreement__box"
          :class="{ 'login-agreement__box--checked': isAgreementChecked }"
        >
          <text v-if="isAgreementChecked" class="login-agreement__check">✓</text>
        </view>
        <text class="login-agreement__text">我已阅读并同意《用户协议》和《隐私政策》</text>
      </view>

      <!-- 微信登录 -->
      <button class="login-btn" :disabled="isSubmitting" @click="handleWechatLogin">
        {{ isSubmitting ? '微信登录中...' : '微信登录' }}
      </button>

      <text v-if="!isAgreementChecked && showAgreementHint" class="login-error">
        请先勾选协议声明
      </text>
      <text v-if="lastError" class="login-error">{{ lastError }}</text>
      <text v-if="user" class="login-logged-in">
        当前已登录：{{ user.nickname || '未设置昵称' }}
      </text>

      <!-- 开发测试入口（折叠） -->
      <view v-if="APP_CONFIG.showDevLogin" class="login-dev">
        <view class="login-dev__toggle" @click="showDevSection = !showDevSection">
          <text class="login-dev__toggle-text">开发测试身份入口</text>
          <text class="login-dev__toggle-arrow">{{ showDevSection ? '▾' : '▸' }}</text>
        </view>
        <view v-if="showDevSection" class="login-dev__panel">
          <text class="login-dev__hint">
            仅供开发测试使用，输入已存在的用户 ID 即可切换身份登录。生产环境不可用。
          </text>
          <view class="login-dev__row">
            <input
              v-model="devUserId"
              class="login-dev__input"
              type="number"
              placeholder="输入 userId"
            />
            <button
              class="paper-btn paper-btn--sm"
              :disabled="isSubmitting || devUserId.length === 0"
              @click="handleDevLogin"
            >
              {{ isSubmitting ? '登录中...' : '以该身份登录' }}
            </button>
          </view>
          <!-- 测试账号密码登录 -->
          <view class="login-dev__divider">
            <text class="login-dev__divider-text">或使用测试账号密码</text>
          </view>
          <view class="login-dev__row">
            <input
              v-model="devUsername"
              class="login-dev__input"
              type="text"
              placeholder="用户名"
            />
          </view>
          <view class="login-dev__row">
            <input
              v-model="devPassword"
              class="login-dev__input"
              type="password"
              placeholder="密码"
            />
            <button
              class="paper-btn paper-btn--sm"
              :disabled="isSubmitting || !devUsername || !devPassword"
              @click="handlePasswordLogin"
            >
              {{ isSubmitting ? '登录中...' : '登录' }}
            </button>
          </view>
        </view>
      </view>
    </view>

    <!-- 完善资料 -->
    <view v-else class="login-panel">
      <text class="paper-section-title">完善头像和昵称</text>
      <text class="paper-hint" style="display: block; margin-bottom: 24rpx">
        使用微信提供的头像昵称能力完善账号资料。
      </text>

      <view class="profile-avatar-area">
        <button
          class="profile-avatar-btn"
          open-type="chooseAvatar"
          @chooseavatar="handleChooseAvatar"
        >
          <image
            class="profile-avatar-img"
            :src="avatarPreview"
            mode="aspectFill"
            @error="handleAvatarLoadError"
          />
        </button>
      </view>
      <view class="profile-avatar-actions">
        <button class="paper-btn paper-btn--sm" @click="chooseAvatarFrom('album')">
          从相册选择
        </button>
        <button class="paper-btn paper-btn--sm" @click="chooseAvatarFrom('camera')">
          拍照上传
        </button>
      </view>

      <text class="paper-label">微信昵称</text>
      <input
        v-model="nicknameInput"
        class="paper-input"
        type="nickname"
        placeholder="点击选择或填写微信昵称"
      />
      <text class="paper-hint" style="display: block; margin-bottom: 24rpx">
        若键盘上方出现微信昵称，点击后会自动填入。
      </text>

      <button
        class="paper-btn paper-btn--primary"
        style="width: 100%"
        :disabled="isSubmitting"
        @click="handleProfileSubmit"
      >
        {{ isSubmitting ? '保存中...' : '保存并继续' }}
      </button>
      <text v-if="lastError" class="login-error" style="margin-top: 12rpx">{{ lastError }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { APP_CONFIG } from '@/config/app';
import { getRedirectParam } from '@/services/authGuard';
import { authApi, imageApi } from '@/services/api';
import { chooseImages, type ImageSource } from '@/services/media';
import { replace } from '@/services/router';
import { setUserSession, showToast, useAppStore } from '@/store/app';
import type { AuthSession, ImageId, PasswordLoginPayload } from '@/types/models';

const DEFAULT_WECHAT_NICKNAMES = new Set(['微信用户', '微信用户1', '微信用户2']);
const DEFAULT_AVATAR = '/static/default-avatar.png';

const store = useAppStore();
const user = computed(() => store.user);
const step = ref<'login' | 'profile'>('login');
const nicknameInput = ref('');
const selectedAvatarPath = ref('');
const avatarLoadFailed = ref(false);
const pendingSession = ref<AuthSession | null>(null);
const pendingLoginMethod = ref<'wechat' | 'dev'>('wechat');
const isAgreementChecked = ref(false);
const showAgreementHint = ref(false);
const isSubmitting = ref(false);
const lastError = ref('');
const showDevSection = ref(false);
const devUserId = ref('');
const devUsername = ref('');
const devPassword = ref('');

const normalizeNickname = (value: string): string => value.trim();

const isUsableNickname = (value: string): boolean => {
  const nickname = normalizeNickname(value);
  return nickname.length > 0 && !DEFAULT_WECHAT_NICKNAMES.has(nickname);
};

const avatarPreview = computed(() =>
  avatarLoadFailed.value
    ? DEFAULT_AVATAR
    : selectedAvatarPath.value || pendingSession.value?.user.avatar || DEFAULT_AVATAR,
);

const getWechatLoginCode = async (): Promise<string> => {
  const loginResult = await uni.login({ provider: 'weixin' });
  const code = loginResult.code;
  if (typeof code !== 'string' || code.length === 0) {
    throw new Error('wechat_login_failed');
  }
  return code;
};

const handleChooseAvatar = (event: { detail?: { avatarUrl?: string } }): void => {
  setSelectedAvatar(event.detail?.avatarUrl ?? '');
};

const setSelectedAvatar = (localPath: string): void => {
  selectedAvatarPath.value = localPath;
  avatarLoadFailed.value = false;
};

const chooseAvatarFrom = async (source: ImageSource): Promise<void> => {
  const [error, paths] = await chooseImages(source, 1);
  if (error) {
    if (error.message !== '已取消选择图片') showToast(error.message, 'warning');
    return;
  }
  setSelectedAvatar(paths[0] ?? '');
};

const handleAvatarLoadError = (): void => {
  avatarLoadFailed.value = true;
};

const shouldCompleteProfile = (session: AuthSession): boolean =>
  session.is_new_user === true || !isUsableNickname(session.user.nickname);

const buildSessionWithProfileInput = (session: AuthSession, nickname: string): AuthSession => ({
  ...session,
  user: {
    ...session.user,
    nickname: normalizeNickname(nickname),
  },
});

const syncProfileInput = async (session: AuthSession, nickname: string): Promise<AuthSession> => {
  setUserSession({ user: session.user, token: session.jwt, expiresIn: session.expires_in });
  const updatePayload: { nickname: string; avatar_image_id?: ImageId; contact: string } = {
    nickname: normalizeNickname(nickname),
    contact: session.user.contact,
  };
  if (selectedAvatarPath.value.length > 0) {
    const avatarResponse = await imageApi.uploadImage(selectedAvatarPath.value, {
      purpose: 'profile_avatar',
    });
    updatePayload.avatar_image_id = avatarResponse.data.image_id;
  }
  const response = await authApi.updateProfile(updatePayload);
  return {
    ...session,
    user: {
      ...response.data,
      avatar: response.data.avatar || session.user.avatar,
      auth_role: session.user.auth_role,
      roles: session.user.roles,
    },
  };
};

const finishLogin = (session: AuthSession, loginMethod: 'wechat' | 'dev' = 'wechat'): void => {
  setUserSession({ user: session.user, token: session.jwt, expiresIn: session.expires_in });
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
  if (isSubmitting.value) return;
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
      selectedAvatarPath.value = '';
      avatarLoadFailed.value = false;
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
    if (code === 'not_found') lastError.value = '用户不存在';
    else if (code === 'forbidden') lastError.value = '该用户已被封禁或不可用';
    else if (code === 'network_error') lastError.value = '网络异常，请稍后重试';
    else lastError.value = '开发测试登录失败，请确认环境配置';
    showToast(lastError.value, 'warning');
  } finally {
    isSubmitting.value = false;
  }
};

const handlePasswordLogin = async (): Promise<void> => {
  if (isSubmitting.value) return;
  lastError.value = '';
  if (!devUsername.value || !devPassword.value) {
    lastError.value = '请输入用户名和密码';
    return;
  }
  isSubmitting.value = true;
  try {
    const response = await authApi.loginWithPassword({
      username: devUsername.value,
      password: devPassword.value,
    } as PasswordLoginPayload);
    if (shouldCompleteProfile(response.data)) {
      pendingSession.value = response.data;
      pendingLoginMethod.value = 'dev';
      nicknameInput.value = isUsableNickname(response.data.user.nickname)
        ? response.data.user.nickname
        : '';
      selectedAvatarPath.value = '';
      avatarLoadFailed.value = false;
      step.value = 'profile';
      showToast('测试登录成功，请完善资料');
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
    if (code === 'unauthorized') lastError.value = '用户名或密码错误';
    else if (code === 'not_found') lastError.value = '用户不存在';
    else if (code === 'forbidden') lastError.value = '该用户已被封禁或不可用';
    else if (code === 'network_error') lastError.value = '网络异常，请稍后重试';
    else lastError.value = `登录失败（${code}）`;
    showToast(lastError.value, 'warning');
  } finally {
    isSubmitting.value = false;
  }
};

const handleWechatLogin = async (): Promise<void> => {
  if (isSubmitting.value) return;
  lastError.value = '';
  if (!isAgreementChecked.value) {
    showAgreementHint.value = true;
    lastError.value = '请先勾选协议声明';
    showToast(lastError.value, 'warning');
    return;
  }
  showAgreementHint.value = false;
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
      selectedAvatarPath.value = '';
      avatarLoadFailed.value = false;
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
    if (code === 'forbidden') lastError.value = '账号被封禁或不可用';
    else if (code === 'unauthorized' || code === 'wechat_exchange_failed')
      lastError.value = '微信登录失败，请重试';
    else if (code === 'network_error') lastError.value = '网络异常，请稍后重试';
    else lastError.value = '微信登录失败，请重试';
    showToast(lastError.value, 'warning');
  } finally {
    isSubmitting.value = false;
  }
};

const handleProfileSubmit = async (): Promise<void> => {
  if (isSubmitting.value || !pendingSession.value) return;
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
    selectedAvatarPath.value = '';
    avatarLoadFailed.value = false;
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

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f3f1e8;
  padding: 40rpx 30rpx;
}

.login-panel {
  width: 100%;
  max-width: 600rpx;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 8rpx;
  padding: 48rpx 36rpx 40rpx;
}

.login-panel__brand {
  text-align: center;
  margin-bottom: 40rpx;
}

.login-panel__title {
  display: block;
  font-size: 40rpx;
  font-weight: 700;
  color: #1c1c1c;
  font-family: 'Songti SC', STSong, serif;
  margin-bottom: 14rpx;
}

.login-panel__desc {
  display: block;
  font-size: 24rpx;
  color: #736b61;
  line-height: 1.6;
  max-width: 440rpx;
  margin: 0 auto;
}

.login-agreement {
  display: flex;
  gap: 14rpx;
  align-items: center;
  margin-bottom: 28rpx;
  padding: 0;
}

.login-agreement__box {
  width: 34rpx;
  height: 34rpx;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx solid #d5cfc4;
  border-radius: 4rpx;
  background: #ffffff;
}

.login-agreement__box--checked {
  background: #00873c;
  border-color: #00873c;
}

.login-agreement__check {
  color: #ffffff;
  font-size: 22rpx;
  font-weight: 700;
}

.login-agreement__text {
  font-size: 24rpx;
  color: #736b61;
  line-height: 1.4;
}

.login-btn {
  width: 100%;
  height: 92rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #00873c;
  color: #ffffff;
  border: none;
  border-radius: 6rpx;
  font-size: 30rpx;
  font-weight: 600;
  margin: 0;
  padding: 0;
}

.login-btn::after {
  border: none;
}

.login-btn[disabled] {
  background: #b8d8c4;
  color: rgba(255, 255, 255, 0.7);
}

.login-error {
  display: block;
  font-size: 24rpx;
  color: #b3261e;
  text-align: center;
  margin-top: 14rpx;
}

.login-logged-in {
  display: block;
  font-size: 24rpx;
  color: #736b61;
  text-align: center;
  margin-top: 14rpx;
}

.login-dev {
  margin-top: 36rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid #e5e0d6;
}

.login-dev__toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8rpx 0;
  cursor: pointer;
}

.login-dev__toggle-text {
  font-size: 24rpx;
  color: #a2622a;
}

.login-dev__toggle-arrow {
  font-size: 24rpx;
  color: #a2622a;
}

.login-dev__panel {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding-top: 14rpx;
}

.login-dev__hint {
  font-size: 22rpx;
  color: #736b61;
  line-height: 1.6;
}

.login-dev__row {
  display: flex;
  gap: 16rpx;
  align-items: center;
}

.login-dev__input {
  flex: 1;
  height: 72rpx;
  padding: 0 18rpx;
  font-size: 26rpx;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  color: #1c1c1c;
}

/* 头像 */
.profile-avatar-area {
  display: flex;
  justify-content: center;
  margin-bottom: 28rpx;
}

.profile-avatar-actions {
  display: flex;
  justify-content: center;
  gap: 16rpx;
  margin-bottom: 28rpx;
}

.profile-avatar-btn {
  width: 144rpx;
  height: 144rpx;
  padding: 0;
  margin: 0;
  border: 2rpx solid #e5e0d6;
  border-radius: 50%;
  overflow: hidden;
  background: #f3f1e8;
  display: flex;
  align-items: center;
  justify-content: center;
}

.profile-avatar-btn::after {
  border: none;
}

.profile-avatar-img {
  width: 100%;
  height: 100%;
}
</style>
