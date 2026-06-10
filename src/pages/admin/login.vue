<template>
  <view class="admin-login">
    <view class="admin-login__card">
      <view class="admin-login__header">
        <text class="admin-login__title">农大二手管理台</text>
        <text class="admin-login__subtitle">商品审核、用户治理、申诉争议与审计日志</text>
      </view>

      <view class="admin-login__form">
        <view class="admin-login__field">
          <text class="admin-login__label">账号</text>
          <input
            v-model="username"
            class="admin-login__input"
            placeholder="管理员账号"
            :disabled="isSubmitting"
          />
        </view>
        <view class="admin-login__field">
          <text class="admin-login__label">密码</text>
          <input
            v-model="password"
            class="admin-login__input"
            password
            placeholder="管理员密码"
            :disabled="isSubmitting"
          />
        </view>

        <text v-if="errorMessage" class="admin-login__error">{{ errorMessage }}</text>

        <button
          class="admin-login__button"
          :disabled="isSubmitting || username.length === 0 || password.length === 0"
          @click="handleLogin"
        >
          {{ isSubmitting ? '登录中...' : '登录' }}
        </button>
      </view>

      <view class="admin-login__footer">
        <text class="admin-login__link" @click="goToHome">返回用户端首页</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { adminApi } from '@/services/api';
import { relaunch, replace } from '@/services/router';
import { setAdminSession, showToast, useAppStore } from '@/store/app';

const store = useAppStore();
const username = ref('');
const password = ref('');
const isSubmitting = ref(false);
const errorMessage = ref('');

const errorLabels: Record<string, string> = {
  unauthorized: '账号或密码错误',
  invalid_params: '账号格式不正确',
  network_error: '网络异常，请稍后重试',
};

const handleLogin = async (): Promise<void> => {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  errorMessage.value = '';

  try {
    const response = await adminApi.login(username.value, password.value);
    setAdminSession({
      admin: response.data.profile,
      token: response.data.jwt,
      expiresIn: response.data.expires_in,
    });
    showToast('管理员登录成功');
    replace('/pages/admin/dashboard');
  } catch (error) {
    const message =
      error instanceof Error ? (errorLabels[error.message] ?? error.message) : '登录失败';
    errorMessage.value = message;
  } finally {
    isSubmitting.value = false;
  }
};

const goToHome = (): void => {
  relaunch('/pages/index/index');
};

onMounted(() => {
  if (store.admin && store.adminToken) {
    replace('/pages/admin/dashboard');
  }
});
</script>

<style scoped>
.admin-login {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f3f1e8;
  padding: 32px 20px;
}

.admin-login__card {
  width: 100%;
  max-width: 380px;
  background: #fdfbf6;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 40px 28px 32px;
}

.admin-login__header {
  text-align: center;
  margin-bottom: 36px;
}

.admin-login__title {
  display: block;
  font-size: 24px;
  font-weight: 700;
  color: #1c1c1c;
  font-family:
    Songti SC,
    STSong,
    serif;
  margin-bottom: 8px;
}

.admin-login__subtitle {
  display: block;
  font-size: 13px;
  color: #736b61;
  line-height: 1.5;
}

.admin-login__form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.admin-login__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.admin-login__label {
  font-size: 14px;
  color: #3b352e;
  font-weight: 500;
}

.admin-login__input {
  height: 44px;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 0 12px;
  font-size: 15px;
  color: #1c1c1c;
  background: #fff;
}

.admin-login__input:focus {
  border-color: #00873c;
}

.admin-login__error {
  font-size: 13px;
  color: #b3261e;
  background: #fbedeb;
  padding: 8px 12px;
  border-radius: 4px;
  border: 1px solid #f5c6c0;
}

.admin-login__button {
  height: 44px;
  background: #00873c;
  color: #fff;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 600;
  margin-top: 4px;
}

.admin-login__button[disabled] {
  background: #b8d8c4;
  color: #fff;
}

.admin-login__footer {
  text-align: center;
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid #e5e0d6;
}

.admin-login__link {
  font-size: 13px;
  color: #00873c;
}
</style>
