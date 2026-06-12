<template>
  <page-shell title="发起争议" subtitle="争议将冻结托管资金，由平台介入处理">
    <view class="paper-panel">
      <!-- 争议原因（必填） -->
      <text class="paper-label">争议原因</text>
      <text class="paper-hint" style="display: block; margin-bottom: 10rpx">
        请简要说明争议原因，1-200 字。
      </text>
      <textarea
        v-model="disputeReason"
        class="paper-textarea"
        maxlength="200"
        placeholder="例如：商品与描述不符、未收到商品..."
      />
      <text class="paper-hint" style="text-align: right; margin-top: -10rpx; margin-bottom: 20rpx">
        {{ disputeReason.length }}/200
      </text>

      <!-- 详细说明（选填） -->
      <text class="paper-label">详细说明（选填）</text>
      <text class="paper-hint" style="display: block; margin-bottom: 10rpx">
        可补充更多细节，最多 1000 字。
      </text>
      <textarea
        v-model="description"
        class="paper-textarea"
        maxlength="1000"
        placeholder="请描述争议详情..."
      />
      <text class="paper-hint" style="text-align: right; margin-top: -10rpx; margin-bottom: 20rpx">
        {{ description.length }}/1000
      </text>

      <!-- 图片凭证（可选） -->
      <text class="paper-label">图片凭证（选填）</text>
      <text class="paper-hint" style="display: block; margin-bottom: 12rpx">
        最多 5 张，可上传与争议相关的截图凭证。
      </text>

      <view class="evidence-grid">
        <view v-for="(path, index) in imagePaths" :key="path" class="evidence-grid__item">
          <image class="evidence-grid__image" :src="path" mode="aspectFill" />
          <view class="evidence-grid__delete" @click="removeImage(index)">
            <text class="evidence-grid__delete-icon">×</text>
          </view>
        </view>
        <button v-if="imagePaths.length < 5" class="evidence-grid__add" @click="chooseImages">
          <text class="evidence-grid__add-icon">+</text>
          <text class="evidence-grid__add-text">添加图片</text>
        </button>
      </view>
      <text v-if="imageError" class="paper-error" style="display: block; margin-top: 8rpx">
        {{ imageError }}
      </text>
    </view>

    <sticky-action-bar
      primary-label="提交争议"
      :primary-disabled="submitting || !canSubmit"
      primary-danger
      @primary="submit"
    />
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import StickyActionBar from '@/components/user/sticky-action-bar.vue';
import { orderApi } from '@/services/api';
import { imageApi } from '@/services/api';
import { ensureVerifiedUser } from '@/services/authGuard';
import { back } from '@/services/router';
import { showToast } from '@/store/app';
import type { OrderId } from '@/types/models';

const orderId = ref('');
const disputeReason = ref('');
const description = ref('');
const imagePaths = ref<string[]>([]);
const imageError = ref('');
const submitting = ref(false);

const canSubmit = computed(() => {
  if (submitting.value) return false;
  const reason = disputeReason.value.trim();
  if (reason.length < 1 || reason.length > 200) return false;
  return true;
});

function chooseImages(): void {
  const remaining = 5 - imagePaths.value.length;
  uni.chooseImage({
    count: remaining,
    sizeType: ['compressed'],
    success: (res) => {
      imagePaths.value = [...imagePaths.value, ...res.tempFilePaths];
      imageError.value = '';
    },
    fail: () => {
      // user cancelled
    },
  });
}

function removeImage(index: number): void {
  imagePaths.value = imagePaths.value.filter((_, i) => i !== index);
}

async function submit(): Promise<void> {
  if (submitting.value || !canSubmit.value) return;
  submitting.value = true;
  imageError.value = '';

  try {
    // 上传图片
    const imageIds: number[] = [];
    for (const path of imagePaths.value) {
      try {
        const result = await imageApi.uploadImage(path, { purpose: 'default' });
        if (result.data.image_id) {
          imageIds.push(result.data.image_id);
        }
      } catch {
        imageError.value = '图片上传失败，请重试';
        submitting.value = false;
        return;
      }
    }

    const [error] = await orderApi.dispute(orderId.value as OrderId, {
      dispute_reason: disputeReason.value.trim(),
      ...(description.value.trim() ? { description: description.value.trim() } : {}),
      ...(imageIds.length > 0 ? { evidence_image_ids: imageIds } : {}),
    });

    if (error) {
      const msg = error.message;
      if (msg === 'conflict' || String(msg).includes('conflict')) {
        showToast('当前订单状态不可发起争议，请刷新后重试', 'warning');
      } else if (msg === 'forbidden' || String(msg).includes('forbidden')) {
        showToast('无权操作', 'warning');
      } else {
        showToast('提交失败，请稍后重试', 'warning');
      }
      submitting.value = false;
      return;
    }

    showToast('争议已提交');
    back();
  } catch {
    showToast('提交失败，请稍后重试', 'warning');
  }
  submitting.value = false;
}

onMounted(() => {
  if (!ensureVerifiedUser()) return;
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  const options =
    (currentPage as unknown as Record<string, unknown>).options ??
    (currentPage as unknown as { $page?: { options?: Record<string, string> } }).$page?.options ??
    {};
  const rawOrderId = (options as Record<string, string>).order_id;
  if (rawOrderId) {
    orderId.value = decodeURIComponent(rawOrderId);
  } else {
    showToast('缺少订单信息，无法发起争议', 'warning');
    back();
  }
});
</script>

<style scoped>
/* ─── Paper Form (match reports/create style) ─── */
.paper-panel {
  background: #fdfbf6;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 14px;
  margin-bottom: 12px;
}

.paper-label {
  font-size: 14px;
  font-weight: 600;
  color: #1c1c1c;
  display: block;
  margin-top: 14px;
  margin-bottom: 2px;
}

.paper-label:first-child {
  margin-top: 0;
}

.paper-hint {
  font-size: 12px;
  color: #9b8f80;
}

.paper-textarea {
  width: 100%;
  height: 100px;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 10px;
  font-size: 13px;
  color: #1c1c1c;
  background: #fff;
  box-sizing: border-box;
}

.paper-error {
  font-size: 12px;
  color: #b3261e;
}

/* ─── Evidence Grid (match reports/create style) ─── */
.evidence-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.evidence-grid__item {
  position: relative;
  aspect-ratio: 1;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid #e5e0d6;
}

.evidence-grid__image {
  width: 100%;
  height: 100%;
}

.evidence-grid__delete {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 20px;
  height: 20px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.evidence-grid__delete-icon {
  color: #fff;
  font-size: 14px;
  line-height: 1;
}

.evidence-grid__add {
  aspect-ratio: 1;
  border: 1px dashed #b8b0a4;
  border-radius: 4px;
  background: #fdfbf6;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 0;
  margin: 0;
  min-height: unset;
  line-height: 1;
}

.evidence-grid__add-icon {
  font-size: 24px;
  color: #b8b0a4;
}

.evidence-grid__add-text {
  font-size: 11px;
  color: #9b8f80;
}
</style>
