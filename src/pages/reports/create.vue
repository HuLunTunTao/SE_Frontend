<template>
  <page-shell title="提交举报" subtitle="举报违规商品">
    <view class="paper-panel">
      <!-- 被举报商品 -->
      <view v-if="itemLoading" class="item-loading">
        <text class="item-loading__text">加载商品信息...</text>
      </view>
      <view v-else-if="itemName" class="item-info">
        <text class="item-info__label">被举报商品</text>
        <text class="item-info__name">{{ itemName }}</text>
      </view>
      <view v-else-if="itemError" class="item-error">
        <text class="item-error__text">{{ itemError }}</text>
      </view>

      <!-- 举报类型 -->
      <text class="paper-label">举报类型</text>
      <text class="paper-hint" style="display: block; margin-bottom: 10rpx">
        请选择举报类型
      </text>
      <view class="type-grid">
        <view
          v-for="opt in typeOptions"
          :key="opt.value"
          class="type-grid__item"
          :class="{ 'type-grid__item--selected': selectedType === opt.value }"
          @click="selectedType = opt.value"
        >
          <text class="type-grid__text">{{ opt.label }}</text>
        </view>
      </view>

      <!-- 举报说明 -->
      <text class="paper-label">举报说明</text>
      <text class="paper-hint" style="display: block; margin-bottom: 10rpx">
        请详细描述举报原因，1-500 字。
      </text>
      <textarea
        v-model="reason"
        class="paper-textarea"
        maxlength="500"
        placeholder="请详细描述举报原因..."
      />
      <text class="paper-hint" style="text-align: right; margin-top: -10rpx; margin-bottom: 20rpx">
        {{ reason.length }}/500
      </text>

      <!-- 图片凭证（可选） -->
      <text class="paper-label">图片凭证（可选）</text>
      <text class="paper-hint" style="display: block; margin-bottom: 12rpx">
        最多 5 张，可上传与举报相关的截图凭证。
      </text>

      <view class="evidence-grid">
        <view v-for="(path, index) in imagePaths" :key="path" class="evidence-grid__item">
          <image class="evidence-grid__image" :src="path" mode="aspectFill" />
          <view class="evidence-grid__delete" @click="removeImage(index)">
            <text class="evidence-grid__delete-icon">×</text>
          </view>
        </view>
        <button
          v-if="imagePaths.length < 5"
          class="evidence-grid__add"
          @click="chooseImages"
        >
          <text class="evidence-grid__add-icon">+</text>
          <text class="evidence-grid__add-text">添加图片</text>
        </button>
      </view>
      <text v-if="imageError" class="paper-error" style="display: block; margin-top: 8rpx">
        {{ imageError }}
      </text>
    </view>

    <sticky-action-bar
      primary-label="提交举报"
      :primary-disabled="submitting || !canSubmit"
      @primary="submit"
    />
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import StickyActionBar from '@/components/user/sticky-action-bar.vue';
import { reportApi } from '@/services/api';
import { imageApi } from '@/services/api';
import { itemApi } from '@/services/api';
import { ensureLoggedIn } from '@/services/authGuard';
import { replace } from '@/services/router';
import { showToast } from '@/store/app';
import type { ReportType, ItemId } from '@/types/models';

const itemId = ref('');
const itemName = ref('');
const itemLoading = ref(false);
const itemError = ref('');
const reason = ref('');
const selectedType = ref<ReportType | null>(null);
const imagePaths = ref<string[]>([]);
const imageError = ref('');
const submitting = ref(false);

const typeOptions: { value: ReportType; label: string }[] = [
  { value: 'fraud', label: '欺诈/虚假信息' },
  { value: 'prohibited', label: '违禁品' },
  { value: 'counterfeit', label: '假冒商品' },
  { value: 'inappropriate', label: '不当内容' },
  { value: 'other', label: '其他' },
];

const canSubmit = computed(() => {
  if (submitting.value) return false;
  if (reason.value.trim().length < 1 || reason.value.trim().length > 500) return false;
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

    await reportApi.submitReport(itemId.value as import('@/types/models').ItemId, {
      reason: reason.value.trim(),
      ...(selectedType.value ? { report_type: selectedType.value } : {}),
      ...(imageIds.length > 0 ? { evidence_image_ids: imageIds } : {}),
    });

    showToast('举报已提交');
    replace('/pages/reports/index');
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message;
    if (msg === 'conflict' || String(msg).includes('conflict')) {
      showToast('已举报该商品，请勿重复提交', 'warning');
    } else if (msg === 'forbidden' || String(msg).includes('forbidden')) {
      showToast('不能举报自己的商品', 'warning');
    } else if (msg === 'not_found' || String(msg).includes('not_found')) {
      showToast('商品不存在或已下架', 'warning');
    } else {
      showToast('提交失败，请稍后重试', 'warning');
    }
  }
  submitting.value = false;
}

async function fetchItemInfo(): Promise<void> {
  if (!itemId.value) {
    itemError.value = '未指定商品，无法提交举报';
    return;
  }
  itemLoading.value = true;
  try {
    const response = await itemApi.getItemDetail(itemId.value as ItemId);
    itemName.value = response.data.name;
  } catch {
    itemError.value = '商品不存在或已下架';
  }
  itemLoading.value = false;
}

onMounted(() => {
  if (!ensureLoggedIn()) return;
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  const options =
    (currentPage as unknown as Record<string, unknown>).options ??
    (currentPage as unknown as { $page?: { options?: Record<string, string> } }).$page?.options ??
    {};
  const rawItemId = (options as Record<string, string>).item_id;
  if (rawItemId) {
    itemId.value = decodeURIComponent(rawItemId);
    void fetchItemInfo();
  }
});
</script>

<style scoped>
/* ─── Item Info ─── */
.item-loading {
  padding: 10px 0;
}

.item-loading__text {
  font-size: 13px;
  color: #736b61;
}

.item-info {
  background: #e8f3ec;
  border: 1px solid #b8d8c0;
  border-radius: 4px;
  padding: 10px 14px;
  margin-bottom: 14px;
}

.item-info__label {
  font-size: 11px;
  color: #00873c;
  display: block;
  margin-bottom: 2px;
}

.item-info__name {
  font-size: 14px;
  font-weight: 600;
  color: #1c1c1c;
}

.item-error {
  background: #fce4e4;
  border: 1px solid #f0b8b8;
  border-radius: 4px;
  padding: 10px 14px;
  margin-bottom: 14px;
}

.item-error__text {
  font-size: 13px;
  color: #b3261e;
}

/* ─── Type Grid ─── */
.type-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 18px;
}

.type-grid__item {
  padding: 8px 14px;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  background: #fff;
}

.type-grid__item--selected {
  border-color: #00873c;
  background: #e8f3ec;
}

.type-grid__text {
  font-size: 13px;
  color: #3b352e;
}

.type-grid__item--selected .type-grid__text {
  color: #00873c;
  font-weight: 600;
}

/* ─── Paper Form (match appeals/create style) ─── */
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
  height: 120px;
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

/* ─── Evidence Grid (match appeals/create style) ─── */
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
