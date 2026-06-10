<template>
  <app-shell title="申诉状态" subtitle="查看邮箱异常申诉处理结果">
    <view v-if="appeal" class="card">
      <view class="detail-header">
        <text class="section-title">{{ statusTitle }}</text>
        <status-tag :label="statusLabel" :tone="statusTone" />
      </view>
      <text class="hint">邮箱：{{ appeal.email }}</text>
      <text class="body-text">{{ appeal.description }}</text>
      <view class="image-grid">
        <image
          v-for="url in appeal.evidence_images"
          :key="url"
          class="evidence-image"
          :src="url"
          mode="aspectFill"
          @click="preview(url)"
        />
      </view>
      <view v-if="appeal.admin_note" class="note">
        <text class="hint">{{ appeal.status === 'rejected' ? '驳回原因' : '管理员备注' }}</text>
        <text class="body-text">{{ appeal.admin_note }}</text>
      </view>
      <button v-if="appeal.status === 'rejected'" class="button" @click="resubmit">重新提交</button>
      <button
        v-if="appeal.status === 'approved' && canClaim"
        class="button button--primary"
        @click="claim"
      >
        刷新认证状态
      </button>
    </view>
    <view v-else class="card">
      <text class="hint">加载中...</text>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import AppShell from '@/components/app-shell.vue';
import StatusTag from '@/components/status-tag.vue';
import { appealApi } from '@/services/api';
import { ensureLoggedIn } from '@/services/authGuard';
import { replace } from '@/services/router';
import { setUserSession, showToast, useAppStore } from '@/store/app';
import type { AppealId, VerificationAppeal } from '@/types/models';

const store = useAppStore();
const appeal = ref<VerificationAppeal | null>(null);
const appealId = ref<AppealId | null>(null);
const redirect = ref('/pages/profile/index');
const isClaiming = ref(false);

const statusLabelMap = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
};

const statusTitle = computed(() => {
  if (!appeal.value) return '申诉状态';
  return statusLabelMap[appeal.value.status];
});

const statusLabel = computed(() => (appeal.value ? statusLabelMap[appeal.value.status] : ''));

const statusTone = computed(() => {
  if (appeal.value?.status === 'approved') return 'success';
  if (appeal.value?.status === 'rejected') return 'danger';
  return 'warning';
});

const canClaim = computed(
  () =>
    appeal.value?.status === 'approved' && store.user?.auth_role === 'guest' && !isClaiming.value,
);

const fetchAppeal = async (): Promise<void> => {
  if (!appealId.value) return;
  const response = await appealApi.getAppealDetail(appealId.value);
  appeal.value = response.data;
  if (response.data.status === 'approved') {
    showToast('申诉已通过，可刷新认证状态');
  }
};

const claim = async (): Promise<void> => {
  if (!appealId.value || !store.user || isClaiming.value) return;
  isClaiming.value = true;
  try {
    const response = await appealApi.claimAppeal(appealId.value);
    setUserSession({
      user: { ...store.user, auth_role: 'user', roles: ['buyer', 'seller'] },
      token: response.data.jwt,
      expiresIn: response.data.expires_in,
    });
    showToast('账号已完成认证');
    replace(redirect.value);
  } catch {
    showToast('认证状态刷新失败，请重新登录', 'warning');
  } finally {
    isClaiming.value = false;
  }
};

const resubmit = (): void => {
  if (!appeal.value) return;
  replace(
    `/pages/appeals/create?email=${encodeURIComponent(
      appeal.value.email,
    )}&redirect=${encodeURIComponent(redirect.value)}`,
  );
};

const preview = (url: string): void => {
  if (!appeal.value) return;
  uni.previewImage({ urls: appeal.value.evidence_images, current: url });
};

onLoad((query) => {
  if (!ensureLoggedIn(undefined, { replace: true })) return;
  const rawAppealId = typeof query?.appeal_id === 'string' ? query.appeal_id : '';
  const rawRedirect = typeof query?.redirect === 'string' ? query.redirect : '';
  appealId.value = rawAppealId as AppealId;
  redirect.value = rawRedirect ? decodeURIComponent(rawRedirect) : '/pages/profile/index';
  void fetchAppeal();
});
</script>

<style scoped>
.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.body-text {
  display: block;
  margin-top: 16rpx;
  color: #334155;
  font-size: 28rpx;
  line-height: 1.6;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
  margin: 24rpx 0;
}

.evidence-image {
  width: 100%;
  height: 180rpx;
  background: #f8fafc;
  border-radius: 12rpx;
}

.note {
  padding: 20rpx;
  margin-bottom: 20rpx;
  background: #f8fafc;
  border-radius: 12rpx;
}
</style>
