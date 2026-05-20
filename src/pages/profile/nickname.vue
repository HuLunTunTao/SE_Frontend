<template>
  <app-shell title="设置昵称" subtitle="更新头像与昵称展示" show-back>
    <view class="card nickname-card">
      <image class="nickname-card__avatar" :src="user?.avatar" mode="aspectFill" />
      <input v-model="nickname" class="input" placeholder="请输入昵称" />
      <button class="button button--primary" @click="handleSave">保存昵称</button>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import AppShell from '@/components/app-shell.vue';
import { authApi } from '@/services/mockApi';
import { setUserSession, showToast, useAppStore } from '@/store/app';

const store = useAppStore();
const user = computed(() => store.user);
const nickname = ref(user.value?.nickname ?? '');

watch(
  user,
  (value) => {
    nickname.value = value?.nickname ?? '';
  },
  { immediate: true },
);

const handleSave = async (): Promise<void> => {
  const response = await authApi.updateProfile({
    nickname: nickname.value,
    contact: user.value?.contact ?? '',
  });
  setUserSession({ user: response.data, token: store.token });
  showToast('昵称已更新');
  void uni.navigateBack();
};
</script>

<style scoped lang="scss">
.nickname-card {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  align-items: center;
}

.nickname-card__avatar {
  width: 160rpx;
  height: 160rpx;
  border-radius: 40rpx;
}
</style>
