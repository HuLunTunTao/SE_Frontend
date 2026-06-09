<template>
  <app-shell title="图片上传测试" subtitle="验证 COS 直传、压缩与展示">
    <view class="card">
      <text class="section-title">当前方案</text>
      <text class="hint">COS PostObject 直传 + 后端签名 + 后端确认入库</text>
      <view class="strategy-grid">
        <view class="strategy-item">
          <text class="strategy-item__label">直传阈值</text>
          <text class="strategy-item__value">{{ formatBytes(strategy.directUploadMaxBytes) }}</text>
        </view>
        <view class="strategy-item">
          <text class="strategy-item__label">压缩候选上限</text>
          <text class="strategy-item__value">{{
            formatBytes(strategy.compressInputMaxBytes)
          }}</text>
        </view>
        <view class="strategy-item">
          <text class="strategy-item__label">后端最终上限</text>
          <text class="strategy-item__value">{{ formatBytes(strategy.backendMaxBytes) }}</text>
        </view>
        <view class="strategy-item">
          <text class="strategy-item__label">压缩质量</text>
          <text class="strategy-item__value">{{ strategy.compressQualities.join(' / ') }}</text>
        </view>
      </view>
    </view>

    <view class="card">
      <text class="section-title">选择图片</text>
      <text class="hint">
        测试图片已放在 src/static/upload-test/。在 H5 或模拟器中可从本地文件系统选择这些图片。
      </text>
      <view class="action-row">
        <button
          class="button button--primary"
          :disabled="isUploading"
          @click="handleChoose('album')"
        >
          相册选择并上传
        </button>
        <button class="button" :disabled="isUploading" @click="handleChoose('camera')">
          拍照上传
        </button>
      </view>
    </view>

    <view class="card">
      <text class="section-title">上传状态</text>
      <text class="status" :class="`status--${status}`">{{ statusText }}</text>
      <text v-if="errorMessage" class="error-text">{{ errorMessage }}</text>
      <view v-if="diagnostics" class="meta-list">
        <text>本地路径：{{ diagnostics.originalPath }}</text>
        <text>上传路径：{{ diagnostics.preparedPath }}</text>
        <text>原始大小：{{ formatBytes(diagnostics.originalSize) }}</text>
        <text>上传大小：{{ formatBytes(diagnostics.preparedSize) }}</text>
        <text>是否压缩：{{ diagnostics.wasCompressed ? '是' : '否' }}</text>
        <text>MIME：{{ diagnostics.mime }}</text>
      </view>
    </view>

    <view v-if="uploaded" class="card">
      <text class="section-title">上传结果</text>
      <image class="preview-image" :src="uploaded.url" mode="widthFix" />
      <view class="meta-list">
        <text>image_id：{{ uploaded.image_id }}</text>
        <text>mime：{{ uploaded.mime }}</text>
        <text>size：{{ formatBytes(uploaded.size) }}</text>
        <text>url：{{ uploaded.url }}</text>
      </view>
      <view class="action-row">
        <button class="button" @click="copyUrl">复制 URL</button>
        <button class="button" @click="previewUploaded">打开图片</button>
      </view>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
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
  if (error || images.length === 0) {
    return;
  }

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
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)}KB`;
  }
  return `${(bytes / 1024 / 1024).toFixed(2)}MB`;
}
</script>

<style scoped>
.strategy-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 20rpx;
}

.strategy-item {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  padding: 18rpx;
  background: #f8fafc;
  border: 1rpx solid #e2e8f0;
  border-radius: 8rpx;
}

.strategy-item__label {
  font-size: 24rpx;
  color: #64748b;
}

.strategy-item__value {
  font-size: 30rpx;
  font-weight: 700;
  color: #0f172a;
}

.action-row {
  display: flex;
  gap: 16rpx;
  margin-top: 20rpx;
}

.action-row .button {
  flex: 1;
}

.status {
  display: block;
  margin-top: 16rpx;
  font-size: 30rpx;
  font-weight: 700;
}

.status--idle {
  color: #64748b;
}

.status--processing {
  color: #0369a1;
}

.status--success {
  color: #047857;
}

.status--failed {
  color: #dc2626;
}

.error-text {
  display: block;
  margin-top: 12rpx;
  color: #dc2626;
}

.meta-list {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-top: 18rpx;
  overflow-wrap: anywhere;
  font-size: 24rpx;
  color: #475569;
}

.preview-image {
  width: 100%;
  margin-top: 18rpx;
  border: 1rpx solid #e2e8f0;
  border-radius: 8rpx;
}
</style>
