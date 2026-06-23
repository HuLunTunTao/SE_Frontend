<template>
  <page-shell title="申诉状态" subtitle="查看邮箱异常申诉处理结果">
    <!-- 状态板 -->
    <view
      v-if="appeal"
      class="appeal-status-board"
      :class="`appeal-status-board--${appeal.status}`"
    >
      <text class="appeal-status-board__title">{{ statusTitle }}</text>
      <text class="appeal-status-board__desc">{{ statusDescription }}</text>
    </view>

    <!-- 信息账本 -->
    <view v-if="appeal" class="paper-panel">
      <info-row label="申诉邮箱" :value="appeal.email" />
      <info-row label="提交时间" :value="formatTimestamp(appeal.created_at)" />
      <info-row label="申诉状态" :value="statusLabel" />
    </view>

    <!-- 申诉说明 -->
    <view v-if="appeal" class="paper-panel">
      <text class="paper-section-title">申诉说明</text>
      <text class="appeal-description">{{ appeal.description }}</text>
    </view>

    <!-- 证明材料 -->
    <view v-if="appeal && appeal.evidence_images.length > 0" class="paper-panel">
      <text class="paper-section-title">证明材料</text>
      <view class="evidence-grid">
        <image
          v-for="url in appeal.evidence_images"
          :key="url"
          class="evidence-grid__image"
          :src="url"
          mode="aspectFill"
          @click="preview(url)"
        />
      </view>
    </view>

    <!-- 管理员备注 / 驳回原因 -->
    <view v-if="appeal?.admin_note" class="paper-panel" :class="adminNotePanelClass">
      <text class="paper-section-title">
        {{ appeal.status === 'rejected' ? '驳回原因' : '管理员备注' }}
      </text>
      <text class="appeal-description">{{ appeal.admin_note }}</text>
    </view>

    <!-- 操作区 -->
    <view v-if="appeal" class="paper-panel">
      <button
        v-if="appeal.status === 'rejected'"
        class="paper-btn paper-btn--primary"
        style="width: 100%"
        @click="resubmit"
      >
        重新提交申诉
      </button>
      <button
        v-if="appeal.status === 'approved' && canClaim"
        class="paper-btn paper-btn--primary"
        style="width: 100%"
        :disabled="isClaiming"
        @click="claim"
      >
        {{ isClaiming ? '处理中...' : '刷新认证状态' }}
      </button>
      <text
        v-if="appeal.status === 'approved' && !canClaim"
        class="paper-hint"
        style="text-align: center; display: block"
      >
        认证状态已更新，无需额外操作。
      </text>
    </view>

    <view v-else class="paper-panel">
      <text class="paper-hint">加载中...</text>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { usePullDownRefresh } from '@/utils/usePullDownRefresh';
import PageShell from '@/components/user/page-shell.vue';
import InfoRow from '@/components/user/info-row.vue';
import { appealApi } from '@/services/api';
import { ensureLoggedIn } from '@/services/authGuard';
import { replace } from '@/services/router';
import { setUserSession, showToast, useAppStore } from '@/store/app';
import { resolveErrorMessage } from '@/utils/errorMessage';
import type { AppealId, VerificationAppeal } from '@/types/models';
import { formatTimestamp } from '@/utils/format';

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

const statusDescriptionMap = {
  pending: '管理员正在审核您的申诉材料，请耐心等待。',
  approved: '申诉已通过，您可以刷新认证状态以获取完整用户权限。',
  rejected: '申诉未通过审核，请查看驳回原因后可重新提交。',
};

const statusTitle = computed(() => {
  if (!appeal.value) return '申诉状态';
  return statusLabelMap[appeal.value.status];
});

const statusLabel = computed(() => (appeal.value ? statusLabelMap[appeal.value.status] : ''));

const statusDescription = computed(() => {
  if (!appeal.value) return '';
  return statusDescriptionMap[appeal.value.status] || '';
});

const canClaim = computed(
  () =>
    appeal.value?.status === 'approved' && store.user?.auth_role === 'guest' && !isClaiming.value,
);

const adminNotePanelClass = computed(() => {
  if (appeal.value?.status === 'rejected') return 'appeal-note--rejected';
  return 'appeal-note--info';
});

const fetchAppeal = async (): Promise<void> => {
  if (!appealId.value) return;
  const response = await appealApi.getAppealDetail(appealId.value);
  appeal.value = response.data;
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
  } catch (error) {
    showToast(resolveErrorMessage(error, { default: '认证状态刷新失败，请重新登录' }), 'warning');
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

usePullDownRefresh(() => fetchAppeal());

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
.appeal-status-board {
  padding: 28rpx;
  border-radius: 8rpx;
  margin-bottom: 24rpx;
  border: 2rpx solid #e5e0d6;
}

.appeal-status-board--pending {
  background: #f6ebdd;
  border-color: #e5d5c0;
}

.appeal-status-board--approved {
  background: #e8f3ec;
  border-color: #b8d8c4;
}

.appeal-status-board--rejected {
  background: #fbedeb;
  border-color: #f5c6c0;
}

.appeal-status-board__title {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  color: #1c1c1c;
  margin-bottom: 8rpx;
}

.appeal-status-board__desc {
  display: block;
  font-size: 24rpx;
  color: #3b352e;
  line-height: 1.6;
}

.appeal-description {
  display: block;
  font-size: 28rpx;
  color: #1c1c1c;
  line-height: 1.7;
}

.evidence-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14rpx;
}

.evidence-grid__image {
  width: 100%;
  height: 180rpx;
  background: #f3f1e8;
  border-radius: 6rpx;
}

.appeal-note--rejected {
  border-color: #f5c6c0;
}

.appeal-note--info {
  border-color: #c8d8e8;
}
</style>
