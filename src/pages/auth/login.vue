<template>
  <app-shell title="微信登录" subtitle="模拟用户登录与绑定">
    <view class="card">
      <text class="section-title">选择一个示例身份</text>
      <view class="quick-links">
        <button class="button" @click="handleLogin('buyer')">
          买家/卖家账号
        </button>
        <button class="button" @click="handleLogin('seller')">卖家账号</button>
      </view>
      <text v-if="user" class="hint">
        当前登录：{{ user.nickname }}（{{ user.contact }}）
      </text>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed } from "vue";
import AppShell from "@/components/app-shell.vue";
import { authApi } from "@/services/mockApi";
import { setUserSession, showToast, useAppStore } from "@/store/app";

const store = useAppStore();
const user = computed(() => store.user);

const handleLogin = async (code: string): Promise<void> => {
  const response = await authApi.loginWithWechat(code);
  setUserSession({
    user: response.data.user,
    token: response.data.jwt,
  });
  showToast("登录成功");
  void uni.navigateBack();
};
</script>
