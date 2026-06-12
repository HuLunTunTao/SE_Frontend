<template>
  <web-view v-if="src" :src="src" @message="handleMessage" @error="handleError" />
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app';
import { ref } from 'vue';
import { setPendingAltchaResult, type AltchaWebviewResult } from '@/services/altchaBridge';
import { showToast } from '@/store/app';

const src = ref('');

onLoad((options) => {
  const encodedUrl = options?.url;
  if (typeof encodedUrl !== 'string' || encodedUrl.length === 0) {
    showToast('验证页面地址无效', 'warning');
    void uni.navigateBack();
    return;
  }
  src.value = decodeURIComponent(encodedUrl);
});

const handleMessage = (event: { detail?: { data?: unknown[] } }): void => {
  const messages = event.detail?.data;
  const latest = messages?.[messages.length - 1];
  if (!isAltchaResult(latest)) return;
  setPendingAltchaResult(latest);
};

const handleError = (): void => {
  showToast('验证页面加载失败', 'warning');
};

function isAltchaResult(value: unknown): value is AltchaWebviewResult {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<AltchaWebviewResult>;
  if (typeof candidate.session_id !== 'string') return false;
  if (candidate.type === 'altcha_verified') return typeof candidate.payload === 'string';
  if (candidate.type === 'altcha_failed') return typeof candidate.error === 'string';
  return false;
}
</script>
