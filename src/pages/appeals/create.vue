<template>
  <app-shell title="邮箱异常申诉" subtitle="提交材料后由管理员人工认证">
    <view class="card">
      <text class="section-title">申诉邮箱</text>
      <input v-model="email" class="input" placeholder="请输入 @cau.edu.cn 邮箱" />
      <textarea
        v-model="description"
        class="textarea"
        maxlength="1000"
        placeholder="请说明邮箱无法自动验证的原因，10-1000 字"
      />
      <view class="image-grid">
        <view v-for="(path, index) in imagePaths" :key="path" class="evidence-thumb">
          <image class="evidence-thumb__image" :src="path" mode="aspectFill" />
          <button class="evidence-thumb__delete" size="mini" @click="removeImage(index)">
            删除
          </button>
        </view>
        <button v-if="imagePaths.length < 5" class="evidence-add" @click="chooseImages">
          添加图片
        </button>
      </view>
      <text class="hint">至少 1 张，最多 5 张。可上传学生证、校园系统截图等材料。</text>
      <button class="button button--primary" :disabled="isSubmitting" @click="submit">
        {{ isSubmitting ? '提交中...' : '提交申诉' }}
      </button>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import AppShell from '@/components/app-shell.vue';
import { appealApi, imageApi } from '@/services/api';
import { ensureLoggedIn } from '@/services/authGuard';
import { replace } from '@/services/router';
import { showToast } from '@/store/app';
import type { ImageId } from '@/types/models';

const email = ref('');
const description = ref('');
const imagePaths = ref<string[]>([]);
const isSubmitting = ref(false);
const redirect = ref('/pages/profile/index');

const chooseImages = (): void => {
  const remaining = 5 - imagePaths.value.length;
  if (remaining <= 0) {
    showToast('最多上传 5 张图片', 'warning');
    return;
  }
  uni.chooseImage({
    count: remaining,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (result) => {
      imagePaths.value = [...imagePaths.value, ...result.tempFilePaths].slice(0, 5);
    },
  });
};

const removeImage = (index: number): void => {
  imagePaths.value.splice(index, 1);
};

const validate = (): boolean => {
  if (!isCauEmailDomain(email.value)) {
    showToast('请使用农大邮箱', 'warning');
    return false;
  }
  const textLength = description.value.trim().length;
  if (textLength < 10 || textLength > 1000) {
    showToast('申诉说明需为 10-1000 字', 'warning');
    return false;
  }
  if (imagePaths.value.length < 1 || imagePaths.value.length > 5) {
    showToast('请上传 1-5 张图片', 'warning');
    return false;
  }
  return true;
};

const isCauEmailDomain = (value: string): boolean => {
  const normalized = value.trim().toLowerCase();
  const atIndex = normalized.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === normalized.length - 1) {
    return false;
  }
  return normalized.slice(atIndex + 1) === 'cau.edu.cn';
};

const submit = async (): Promise<void> => {
  if (!ensureLoggedIn() || isSubmitting.value || !validate()) {
    return;
  }
  isSubmitting.value = true;
  try {
    const imageIds: ImageId[] = [];
    for (const path of imagePaths.value) {
      const response = await imageApi.uploadImage(path, { purpose: 'appeal_evidence' });
      imageIds.push(response.data.image_id);
    }
    const response = await appealApi.submitAppeal({
      email: email.value,
      description: description.value,
      evidence_image_ids: imageIds,
    });
    showToast('申诉已提交');
    replace(
      `/pages/appeals/detail?appeal_id=${encodeURIComponent(
        String(response.data.appeal_id),
      )}&redirect=${encodeURIComponent(redirect.value)}`,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    showToast(message === 'conflict' ? '已有待审核申诉，请勿重复提交' : '申诉提交失败', 'warning');
  } finally {
    isSubmitting.value = false;
  }
};

onLoad((query) => {
  if (!ensureLoggedIn(undefined, { replace: true })) return;
  const rawEmail = typeof query?.email === 'string' ? query.email : '';
  const rawRedirect = typeof query?.redirect === 'string' ? query.redirect : '';
  email.value = rawEmail ? decodeURIComponent(rawEmail) : '';
  redirect.value = rawRedirect ? decodeURIComponent(rawRedirect) : '/pages/profile/index';
});
</script>

<style scoped>
.textarea {
  box-sizing: border-box;
  width: 100%;
  min-height: 220rpx;
  padding: 20rpx;
  margin: 20rpx 0;
  font-size: 28rpx;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 12rpx;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.evidence-thumb,
.evidence-add {
  position: relative;
  height: 180rpx;
  padding: 0;
  overflow: hidden;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 12rpx;
}

.evidence-thumb__image {
  width: 100%;
  height: 100%;
}

.evidence-thumb__delete {
  position: absolute;
  right: 8rpx;
  bottom: 8rpx;
  color: #dc2626;
  background: rgba(255, 255, 255, 0.9);
}

.evidence-add {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #2563eb;
}
</style>
