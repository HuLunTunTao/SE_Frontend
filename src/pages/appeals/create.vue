<template>
  <page-shell title="邮箱异常申诉" subtitle="提交材料后由管理员人工认证">
    <view class="paper-panel">
      <text class="paper-label">申诉邮箱</text>
      <text class="paper-hint" style="display: block; margin-bottom: 10rpx">
        请输入与校内身份关联的 @cau.edu.cn 邮箱。
      </text>
      <input v-model="email" class="paper-input" placeholder="请输入 @cau.edu.cn 邮箱" />

      <text class="paper-label">原因说明</text>
      <text class="paper-hint" style="display: block; margin-bottom: 10rpx">
        请说明邮箱无法自动验证的原因，10-1000 字。
      </text>
      <textarea
        v-model="description"
        class="paper-textarea"
        maxlength="1000"
        placeholder="请说明邮箱无法自动验证的原因..."
      />
      <text class="paper-hint" style="text-align: right; margin-top: -10rpx; margin-bottom: 20rpx">
        {{ description.length }}/1000
      </text>

      <!-- 敏感信息警告 -->
      <view class="privacy-warning">
        <text class="privacy-warning__title">隐私提醒</text>
        <text class="privacy-warning__text">
          证明材料将被管理员查看。请勿上传完整身份证号、银行卡号等与申诉无关的敏感信息。建议遮盖证件照片中的部分号码。
        </text>
      </view>

      <text class="paper-label">证明材料</text>
      <text class="paper-hint" style="display: block; margin-bottom: 12rpx">
        至少 1 张，最多 5 张。可上传学生证、校园系统截图等。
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

    <!-- 底部提交 -->
    <sticky-action-bar
      :primary-label="isSubmitting ? '提交中...' : '提交申诉'"
      :primary-disabled="isSubmitting"
      @primary="submit"
    />
  </page-shell>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import PageShell from '@/components/user/page-shell.vue';
import StickyActionBar from '@/components/user/sticky-action-bar.vue';
import { appealApi, imageApi } from '@/services/api';
import { ensureLoggedIn } from '@/services/authGuard';
import { replace } from '@/services/router';
import { showToast } from '@/store/app';
import { resolveErrorMessage } from '@/utils/errorMessage';
import type { ImageId } from '@/types/models';

const email = ref('');
const description = ref('');
const imagePaths = ref<string[]>([]);
const imageError = ref('');
const isSubmitting = ref(false);
const redirect = ref('/pages/profile/index');

const chooseImages = (): void => {
  imageError.value = '';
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
  imageError.value = '';
  imagePaths.value.splice(index, 1);
};

const validate = (): boolean => {
  imageError.value = '';
  if (email.value.trim().length === 0) {
    showToast('请输入申诉邮箱', 'warning');
    return false;
  }
  const textLength = description.value.trim().length;
  if (textLength < 10 || textLength > 1000) {
    showToast('申诉说明需为 10-1000 字', 'warning');
    return false;
  }
  if (imagePaths.value.length < 1 || imagePaths.value.length > 5) {
    imageError.value = '请上传 1-5 张证明材料图片';
    return false;
  }
  return true;
};

const submit = async (): Promise<void> => {
  if (!ensureLoggedIn() || isSubmitting.value || !validate()) return;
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
    showToast(
      resolveErrorMessage(error, {
        conflict: '已有待审核申诉，请勿重复提交',
        default: '申诉提交失败',
      }),
      'warning',
    );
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
.privacy-warning {
  background: #fbedeb;
  border: 1rpx solid #f5c6c0;
  border-radius: 6rpx;
  padding: 18rpx 24rpx;
  margin-bottom: 24rpx;
}

.privacy-warning__title {
  display: block;
  font-size: 24rpx;
  font-weight: 600;
  color: #b3261e;
  margin-bottom: 6rpx;
}

.privacy-warning__text {
  font-size: 22rpx;
  color: #3b352e;
  line-height: 1.6;
}

.evidence-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14rpx;
}

.evidence-grid__item {
  position: relative;
  height: 180rpx;
  background: #f3f1e8;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  overflow: hidden;
}

.evidence-grid__image {
  width: 100%;
  height: 100%;
}

.evidence-grid__delete {
  position: absolute;
  top: 6rpx;
  right: 6rpx;
  width: 36rpx;
  height: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(28, 28, 28, 0.6);
  border-radius: 4rpx;
}

.evidence-grid__delete-icon {
  color: #ffffff;
  font-size: 28rpx;
  font-weight: 700;
  line-height: 1;
}

.evidence-grid__add {
  height: 180rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 0;
  margin: 0;
  background: #fdfbf6;
  border: 2rpx dashed #d5cfc4;
  border-radius: 6rpx;
}

.evidence-grid__add::after {
  border: none;
}

.evidence-grid__add-icon {
  font-size: 40rpx;
  color: #736b61;
  line-height: 1;
}

.evidence-grid__add-text {
  font-size: 22rpx;
  color: #736b61;
}

.paper-panel {
  padding-bottom: 140rpx;
}
</style>
