<template>
  <app-shell title="个人中心" subtitle="完善资料与账号信息">
    <view class="card">
      <text class="section-title">基础资料</text>
      <input v-model="nickname" class="input" placeholder="昵称" />
      <input v-model="contact" class="input" placeholder="联系方式" />
      <button class="button button--primary" @click="handleSave">保存资料</button>
      <text v-if="user" class="hint">
        当前角色：{{ user.roles.join(' / ') }} · 状态：{{ user.status }}
      </text>
      <text class="hint">密码修改与账号绑定能力在接口层已预留，当前用资料维护占位。</text>
    </view>

    <view class="card">
      <text class="section-title">模拟钱包</text>
      <text v-if="wallet" class="hint">
        可用余额：{{ wallet.available_balance }} 元（模拟）
      </text>
      <text v-else class="hint">加载中...</text>
      <button class="button" @click="goToWallet">查看钱包流水</button>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue';
import AppShell from '@/components/app-shell.vue';
import { authApi, orderApi } from '@/services/mockApi';
import { setUserSession, showToast, useAppStore } from '@/store/app';

const store = useAppStore();
const user = computed(() => store.user);
const nickname = ref(user.value?.nickname ?? '');
const contact = ref(user.value?.contact ?? '');

const wallet = ref<{ available_balance: number; frozen_balance: number; status: string } | null>(null);

watch(
  user,
  (value) => {
    nickname.value = value?.nickname ?? '';
    contact.value = value?.contact ?? '';
  },
  { immediate: true },
);

const fetchWallet = async (): Promise<void> => {
  const [error, response] = await orderApi.getWallet();
  if (error) {
    showToast('获取钱包信息失败', 'warning');
    return;
  }
  wallet.value = response.data;
};

const handleSave = async (): Promise<void> => {
  const response = await authApi.updateProfile({
    nickname: nickname.value,
    contact: contact.value,
  });
  setUserSession({ user: response.data, token: store.token });
  showToast('资料已更新');
};

const goToWallet = (): void => {
  void uni.navigateTo({ url: '/pages/wallet/index' });
};

onMounted(() => {
  void fetchWallet();
});
</script>
