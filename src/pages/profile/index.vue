<template>
  <app-shell title="个人中心" subtitle="完善资料与账号信息">
    <view class="card">
      <text class="section-title">基础资料</text>
      <button class="avatar-picker" open-type="chooseAvatar" @chooseavatar="handleChooseAvatar">
        <image
          v-if="avatarPreview"
          class="avatar-picker__image"
          :src="avatarPreview"
          mode="aspectFill"
        />
        <text v-else class="hint">选择头像</text>
      </button>
      <input v-model="nickname" class="input" placeholder="昵称" />
      <input v-model="contact" class="input" placeholder="联系方式" />
      <button class="button button--primary" @click="handleSave">保存资料</button>
      <text v-if="user" class="hint">
        当前角色：{{ user.roles.join(' / ') }} · 状态：{{ user.status }}
      </text>
    </view>

    <view class="card">
      <text class="section-title">模拟钱包</text>
      <text v-if="wallet" class="hint"> 可用余额：{{ wallet.available_balance }} 元（模拟） </text>
      <text v-else class="hint">加载中...</text>
      <button class="button" @click="goToWallet">查看钱包流水</button>
    </view>

    <view v-if="APP_CONFIG.showDevTools" class="card">
      <text class="section-title">测试页面</text>
      <text class="hint">用于验证 COS 图片直传、压缩阈值和上传后图片展示。</text>
      <button class="button" @click="goToImageUploadTest">图片上传测试</button>
    </view>

    <view class="card">
      <text class="section-title">账号</text>
      <button class="button logout-button" @click="handleLogout">退出登录</button>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue';
import AppShell from '@/components/app-shell.vue';
import { APP_CONFIG } from '@/config/app';
import { ensureLoggedIn, ensureVerifiedUser } from '@/services/authGuard';
import { authApi, imageApi, orderApi } from '@/services/api';
import { clearUserSession, setUserSession, showToast, useAppStore } from '@/store/app';
import type { ImageId } from '@/types/models';

const store = useAppStore();
const user = computed(() => store.user);
const nickname = ref(user.value?.nickname ?? '');
const contact = ref(user.value?.contact ?? '');
const avatarPreview = ref(user.value?.avatar ?? '');
const selectedAvatarPath = ref('');

const wallet = ref<{ available_balance: number; frozen_balance: number; status: string } | null>(
  null,
);

watch(
  user,
  (value) => {
    nickname.value = value?.nickname ?? '';
    contact.value = value?.contact ?? '';
    avatarPreview.value = selectedAvatarPath.value || value?.avatar || '';
  },
  { immediate: true },
);

const fetchWallet = async (): Promise<void> => {
  if (user.value?.auth_role === 'guest') {
    return;
  }
  const [error, response] = await orderApi.getWallet();
  if (error) {
    showToast('获取钱包信息失败', 'warning');
    return;
  }
  wallet.value = response.data;
};

const handleChooseAvatar = (event: { detail?: { avatarUrl?: string } }): void => {
  selectedAvatarPath.value = event.detail?.avatarUrl ?? '';
  avatarPreview.value = selectedAvatarPath.value || user.value?.avatar || '';
};

const shouldUploadImagePath = (value: string): boolean =>
  value.length > 0 && !/^https?:\/\//i.test(value);

const handleSave = async (): Promise<void> => {
  if (!ensureLoggedIn()) return;
  const updatePayload: { nickname: string; avatar_image_id?: ImageId; contact: string } = {
    nickname: nickname.value,
    contact: contact.value,
  };
  if (shouldUploadImagePath(selectedAvatarPath.value)) {
    const avatarResponse = await imageApi.uploadImage(selectedAvatarPath.value);
    updatePayload.avatar_image_id = avatarResponse.data.image_id;
  }
  const response = await authApi.updateProfile(updatePayload);
  setUserSession({
    user: {
      ...response.data,
      avatar: response.data.avatar || selectedAvatarPath.value || user.value?.avatar || '',
    },
    token: store.token,
  });
  selectedAvatarPath.value = '';
  showToast('资料已更新');
};

const goToWallet = (): void => {
  if (!ensureVerifiedUser()) return;
  void uni.navigateTo({ url: '/pages/wallet/index' });
};

const goToImageUploadTest = (): void => {
  if (!ensureVerifiedUser()) return;
  void uni.navigateTo({ url: '/pages/dev/image-upload-test' });
};

const handleLogout = async (): Promise<void> => {
  if (!ensureLoggedIn()) return;
  try {
    await authApi.logout();
  } catch {
    // 本地退出优先，后端登出失败不阻塞用户清理会话。
  }
  clearUserSession();
  wallet.value = null;
  showToast('已退出登录');
  void uni.redirectTo({ url: '/pages/index/index' });
};

onMounted(() => {
  if (!ensureLoggedIn(undefined, { replace: true })) return;
  void fetchWallet();
});
</script>

<style scoped>
.avatar-picker {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 144rpx;
  height: 144rpx;
  padding: 0;
  margin-bottom: 20rpx;
  overflow: hidden;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 12rpx;
}

.avatar-picker__image {
  width: 100%;
  height: 100%;
}

.logout-button {
  color: #dc2626;
  border-color: #fecaca;
}
</style>
