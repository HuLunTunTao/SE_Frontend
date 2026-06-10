<template>
  <page-shell title="图片功能测试" subtitle="验证 COS 直传、压缩与展示">
    <!-- 诊断提示 -->
    <view class="test-notice">
      <text class="test-notice__text">仅开发测试使用，诊断图片上传流程的各个环节。</text>
    </view>

    <!-- 上传策略 -->
    <view class="paper-panel">
      <text class="paper-section-title">上传策略</text>
      <view class="strategy-table">
        <view class="strategy-table__row">
          <text class="strategy-table__label">直传阈值</text>
          <text class="strategy-table__value">{{
            formatBytes(strategy.directUploadMaxBytes)
          }}</text>
        </view>
        <view class="strategy-table__row">
          <text class="strategy-table__label">压缩候选上限</text>
          <text class="strategy-table__value">{{
            formatBytes(strategy.compressInputMaxBytes)
          }}</text>
        </view>
        <view class="strategy-table__row">
          <text class="strategy-table__label">后端最终上限</text>
          <text class="strategy-table__value">{{ formatBytes(strategy.backendMaxBytes) }}</text>
        </view>
        <view class="strategy-table__row">
          <text class="strategy-table__label">压缩质量</text>
          <text class="strategy-table__value">{{ strategy.compressQualities.join(' / ') }}</text>
        </view>
      </view>
    </view>

    <!-- 选择图片 -->
    <view class="paper-panel">
      <text class="paper-section-title">选择图片</text>
      <view class="test-actions">
        <button
          class="paper-btn paper-btn--primary"
          style="flex: 1"
          :disabled="isUploading"
          @click="handleChoose('album')"
        >
          相册选择并上传
        </button>
        <button
          class="paper-btn"
          style="flex: 1"
          :disabled="isUploading"
          @click="handleChoose('camera')"
        >
          拍照上传
        </button>
      </view>
    </view>

    <!-- 上传状态 -->
    <view class="paper-panel">
      <text class="paper-section-title">上传状态</text>
      <text class="test-status" :class="`test-status--${status}`">{{ statusText }}</text>
      <text v-if="errorMessage" class="paper-error" style="display: block; margin-top: 8rpx">
        {{ errorMessage }}
      </text>
      <view v-if="diagnostics" class="test-diagnostics">
        <text class="test-diagnostics__item">本地路径：{{ diagnostics.originalPath }}</text>
        <text class="test-diagnostics__item">上传路径：{{ diagnostics.preparedPath }}</text>
        <text class="test-diagnostics__item"
          >原始大小：{{ formatBytes(diagnostics.originalSize) }}</text
        >
        <text class="test-diagnostics__item"
          >上传大小：{{ formatBytes(diagnostics.preparedSize) }}</text
        >
        <text class="test-diagnostics__item"
          >是否压缩：{{ diagnostics.wasCompressed ? '是' : '否' }}</text
        >
        <text class="test-diagnostics__item">MIME：{{ diagnostics.mime }}</text>
      </view>
    </view>

    <!-- 上传结果 -->
    <view v-if="uploaded" class="paper-panel">
      <text class="paper-section-title">上传结果</text>
      <image class="test-preview" :src="uploaded.url" mode="widthFix" />
      <view class="test-diagnostics" style="margin-top: 16rpx">
        <text class="test-diagnostics__item">image_id：{{ uploaded.image_id }}</text>
        <text class="test-diagnostics__item">mime：{{ uploaded.mime }}</text>
        <text class="test-diagnostics__item">size：{{ formatBytes(uploaded.size) }}</text>
        <text class="test-diagnostics__item test-diagnostics__item--url"
          >url：{{ uploaded.url }}</text
        >
      </view>
      <view class="test-actions" style="margin-top: 20rpx">
        <button class="paper-btn paper-btn--sm" style="flex: 1" @click="copyUrl">复制 URL</button>
        <button class="paper-btn paper-btn--sm" style="flex: 1" @click="previewUploaded">
          打开图片
        </button>
      </view>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import { ensureVerifiedUser } from '@/services/authGuard';
import { chooseImages, type ImageSource } from '@/services/media';
import {
  getImageUploadStrategy,
  uploadImageWithDiagnostics,
  type ImageUploadDiagnostics,
  type UploadedImage,
} from '@/services/imageApi';
import { showToast } from '@/store/app';

type UploadStatus = 'idle' | 'processing' | 'success' | 'failed';

const strategy = getImageUploadStrategy();
const status = ref<UploadStatus>('idle');
const errorMessage = ref('');
const diagnostics = ref<ImageUploadDiagnostics | null>(null);
const uploaded = ref<UploadedImage | null>(null);

const isUploading = computed(() => status.value === 'processing');

const statusText = computed(() => {
  if (status.value === 'processing') return '处理中：本地检查 / COS 上传 / 后端确认';
  if (status.value === 'success') return '上传成功';
  if (status.value === 'failed') return '上传失败';
  return '未开始';
});

const handleChoose = async (source: ImageSource): Promise<void> => {
  if (!ensureVerifiedUser()) return;
  const [error, images] = await chooseImages(source, 1);
  if (error || images.length === 0) return;

  status.value = 'processing';
  errorMessage.value = '';
  diagnostics.value = null;
  uploaded.value = null;

  try {
    const result = await uploadImageWithDiagnostics(images[0]);
    diagnostics.value = result.diagnostics;
    uploaded.value = result.response.data;
    status.value = 'success';
    showToast('图片上传成功');
  } catch (err) {
    status.value = 'failed';
    errorMessage.value = err instanceof Error ? err.message : 'upload_failed';
  }
};

const copyUrl = (): void => {
  if (uploaded.value === null) return;
  void uni.setClipboardData({ data: uploaded.value.url });
};

const previewUploaded = (): void => {
  if (uploaded.value === null) return;
  void uni.previewImage({ urls: [uploaded.value.url], current: uploaded.value.url });
};

onMounted(() => {
  ensureVerifiedUser(undefined, { replace: true });
});

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)}MB`;
}
</script>

<style scoped>
.test-notice {
  background: #f6ebdd;
  border: 1rpx solid #e5d5c0;
  border-radius: 6rpx;
  padding: 16rpx 24rpx;
  margin-bottom: 24rpx;
}

.test-notice__text {
  font-size: 24rpx;
  color: #a2622a;
  line-height: 1.6;
}

.strategy-table {
  display: flex;
  flex-direction: column;
}

.strategy-table__row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #e5e0d6;
}

.strategy-table__row:last-child {
  border-bottom: none;
}

.strategy-table__label {
  font-size: 26rpx;
  color: #736b61;
}

.strategy-table__value {
  font-size: 26rpx;
  font-weight: 600;
  color: #1c1c1c;
}

.test-actions {
  display: flex;
  gap: 16rpx;
}

.test-status {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
}

.test-status--idle {
  color: #736b61;
}

.test-status--processing {
  color: #0f4c81;
}

.test-status--success {
  color: #00873c;
}

.test-status--failed {
  color: #b3261e;
}

.test-diagnostics {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  margin-top: 16rpx;
  padding: 16rpx 20rpx;
  background: #f3f1e8;
  border-radius: 6rpx;
}

.test-diagnostics__item {
  font-size: 22rpx;
  color: #3b352e;
  font-family: 'Courier New', monospace;
  word-break: break-all;
  line-height: 1.6;
}

.test-diagnostics__item--url {
  word-break: break-all;
}

.test-preview {
  width: 100%;
  margin-top: 16rpx;
  border: 1rpx solid #e5e0d6;
  border-radius: 6rpx;
}
</style>
