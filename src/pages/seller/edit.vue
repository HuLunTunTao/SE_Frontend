<template>
  <page-shell title="发布商品" subtitle="补充图片、价格、交易方式与位置信息" is-tab-page>
    <!-- 1. 基本信息 -->
    <view class="paper-panel">
      <text class="paper-section-title">基本信息</text>
      <view class="name-row">
        <text class="paper-label">商品名称</text>
        <button
          class="paper-btn paper-btn--sm ai-name-btn"
          :disabled="isGenerating"
          @click="handleAiGenerateName"
        >
          {{ isGenerating && aiMode === 'name' ? 'AI 正在生成...' : 'AI 生成名称' }}
        </button>
      </view>
      <input v-model="form.name" class="paper-input" placeholder="请输入商品名称" />

      <text class="paper-label">商品分类</text>
      <picker :range="categoryOptions" @change="handleCategoryChange">
        <view class="paper-input" style="cursor: pointer">
          {{ form.category || '请选择分类' }}
        </view>
      </picker>

      <text class="paper-label">成色</text>
      <picker :range="conditionOptions" :range-key="'label'" @change="handleConditionChange">
        <view class="paper-input" style="cursor: pointer">
          {{ conditionLabelMap[form.condition] || '请选择成色' }}
        </view>
      </picker>
    </view>

    <!-- 2. 图片与描述 -->
    <view class="paper-panel">
      <text class="paper-section-title">图片与描述</text>

      <!-- 图片区 -->
      <text class="paper-label">商品图片（{{ form.images.length }}/{{ MAX_IMAGE_COUNT }}）</text>
      <view class="edit-images">
        <view v-for="image in form.images" :key="image.image_id" class="edit-images__item">
          <image class="edit-images__image" :src="image.url" mode="aspectFill" />
          <view class="edit-images__delete" @click="removeImage(image)">
            <text class="edit-images__delete-icon">×</text>
          </view>
        </view>
        <button
          v-if="remainingImageSlots > 0"
          class="edit-images__add"
          @click="handleChooseImages('album')"
        >
          <text class="edit-images__add-icon">+</text>
        </button>
        <button
          v-if="remainingImageSlots > 0"
          class="edit-images__add"
          @click="handleChooseImages('camera')"
        >
          <text class="edit-images__add-icon">📷</text>
        </button>
      </view>

      <!-- 描述 -->
      <text class="paper-label" style="margin-top: 24rpx">商品描述</text>
      <textarea
        v-model="form.description"
        class="paper-textarea"
        placeholder="描述商品亮点、瑕疵、购入时间等信息"
      />

      <!-- AI 辅助 -->
      <button
        class="paper-btn paper-btn--sm ai-write-btn"
        :disabled="isGenerating"
        @click="handleAiWrite"
      >
        {{ isGenerating && aiMode === 'description' ? 'AI 正在生成...' : 'AI 智能描述' }}
      </button>
    </view>

    <!-- 3. 价格与交易方式 -->
    <view class="paper-panel">
      <text class="paper-section-title">价格与交易方式</text>

      <text class="paper-label">商品价格</text>
      <view class="edit-price-row">
        <text class="edit-price-row__symbol">¥</text>
        <input
          v-model="priceInput"
          class="edit-price-row__input"
          type="digit"
          :maxlength="MAX_PRICE_INPUT_LENGTH"
          placeholder="请输入价格"
        />
      </view>
      <text v-if="priceError" class="paper-error" style="display: block; margin-bottom: 12rpx">
        {{ priceError }}
      </text>

      <!-- 交易地点多选（必填） -->
      <text class="paper-label">支持交易地点（可多选，必填）</text>
      <view class="trade-location-grid">
        <view
          v-for="option in tradeLocationOptions"
          :key="option.value"
          class="trade-location-grid__item"
          :class="{
            'trade-location-grid__item--active': form.trade_locations.includes(option.value),
          }"
          @click="toggleTradeLocation(option.value)"
        >
          <text class="trade-location-grid__text">{{ option.label }}</text>
        </view>
      </view>
      <text v-if="tradeLocationError" class="paper-error" style="display: block; margin-top: 8rpx">
        {{ tradeLocationError }}
      </text>
    </view>

    <!-- 底部固定操作 -->
    <sticky-action-bar
      is-tab-page
      :primary-label="form.item_id ? '保存修改' : '发布商品'"
      :primary-disabled="isSubmitting"
      @primary="onPrimaryClick"
    />

    <!-- 编辑提交二次确认 -->
    <confirm-sheet
      :visible="showSubmitWarningSheet"
      title="确认保存修改"
      message="保存修改后，商品将重新进入审核，期间不会在首页展示。确认保存？"
      confirm-text="确认保存"
      @confirm="handleSubmit"
      @update:visible="showSubmitWarningSheet = $event"
    />  </page-shell>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { computed, onMounted, reactive, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import StickyActionBar from '@/components/user/sticky-action-bar.vue';
import ConfirmSheet from '@/components/user/confirm-sheet.vue';
import {
  categoryOptions,
  conditionLabelMap,
  conditionOptions,
  tradeLocationOptions,
} from '@/constants/options';
import { generateItemSuggestion } from '@/services/aiDescription';
import { ensureVerifiedUser } from '@/services/authGuard';
import { imageApi, itemApi } from '@/services/api';
import { back, navigate } from '@/services/router';
import { chooseImages, type ImageSource } from '@/services/media';
import { showToast } from '@/store/app';
import { resolveErrorMessage } from '@/utils/errorMessage';
import type { ItemCondition, ItemForm, ItemFormImage, ItemId, TradeLocation } from '@/types/models';
import { setCustomTabBarSelected } from '@/utils/tabBar';

const MAX_IMAGE_COUNT = 6;

// 价格上下限（单位：分），与后端 src/utils/amount.ts 的 MIN_CENTS / MAX_CENTS 保持一致。
// 后端最终以「分」为单位校验：最低 1 分（¥0.01），最高 9_999_900 分（¥99999.00）。
// 前端在提交时把输入折算成分再比较，既避免 0.1 + 0.2 之类的浮点误差，
// 也保证「前端能提交的 = 后端能接受的」，不再出现前端放过、后端报 invalid_params 的割裂。
const MIN_PRICE_CENTS = 1;
const MAX_PRICE_CENTS = 9_999_900;
// 价格输入框最大长度：上限 ¥99999.00 共 8 个字符（5 位整数 + 小数点 + 2 位小数）。
const MAX_PRICE_INPUT_LENGTH = 8;

onShow(() => {
  setCustomTabBarSelected(2);
});

const form = reactive<ItemForm>({
  name: '',
  category: categoryOptions[0],
  condition: conditionOptions[0].value as ItemCondition,
  price: '0.00',
  description: '',
  trade_locations: ['east_campus'],
  images: [],
});

const priceInput = ref('0');
const priceError = ref('');
const tradeLocationError = ref('');
const isGenerating = ref(false);
const aiMode = ref<'description' | 'name'>('description');
const isSubmitting = ref(false);
const showSubmitWarningSheet = ref(false);

const remainingImageSlots = computed(() => MAX_IMAGE_COUNT - form.images.length);

const toggleTradeLocation = (location: TradeLocation): void => {
  tradeLocationError.value = '';
  const current = form.trade_locations;
  if (current.includes(location)) {
    form.trade_locations = current.filter((l) => l !== location);
  } else {
    form.trade_locations = [...current, location];
  }
};

const getItemId = (): ItemId | null => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as { options?: Record<string, string> };
  return current.options?.id ? (current.options.id as ItemId) : null;
};

const handleCategoryChange = (event: { detail: { value: string } }): void => {
  form.category = categoryOptions[Number(event.detail.value)];
};

const handleConditionChange = (event: { detail: { value: string } }): void => {
  form.condition = (conditionOptions[Number(event.detail.value)]?.value ??
    conditionOptions[0].value) as ItemCondition;
};

const hydrateForm = async (itemId: ItemId): Promise<void> => {
  const response = await itemApi.getSellerItemDetail(itemId);
  form.item_id = response.data.item_id;
  form.name = response.data.name;
  form.category = response.data.category;
  form.condition = response.data.condition as ItemCondition;
  form.price = response.data.price;
  form.description = response.data.description;
  form.trade_locations =
    response.data.trade_locations.length > 0 ? response.data.trade_locations : ['east_campus'];
  form.images = response.data.images.map((url, index) => ({
    image_id: response.data.image_ids?.[index] ?? ((index + 1) as ItemFormImage['image_id']),
    url,
  }));
  priceInput.value = `${response.data.price}`;
};

const handleChooseImages = async (source: ImageSource): Promise<void> => {
  if (remainingImageSlots.value <= 0) {
    showToast(`最多上传 ${MAX_IMAGE_COUNT} 张图片`, 'warning');
    return;
  }
  const [error, images] = await chooseImages(source, remainingImageSlots.value);
  if (error) {
    showToast(error.message, 'warning');
    return;
  }
  for (const imagePath of images) {
    try {
      const response = await imageApi.uploadImage(imagePath);
      form.images = [
        ...form.images,
        {
          image_id: response.data.image_id,
          url: response.data.url,
          local_path: imagePath,
        },
      ].slice(0, MAX_IMAGE_COUNT);
    } catch (error) {
      showToast(resolveErrorMessage(error, { default: '图片上传失败，请重试' }), 'warning');
      return;
    }
  }
};

const removeImage = (image: ItemFormImage): void => {
  form.images = form.images.filter((currentImage) => currentImage.image_id !== image.image_id);
};

const handleAiWrite = async (): Promise<void> => {
  if (isGenerating.value) return;
  if (form.images.length === 0) {
    showToast('请先上传商品图片', 'warning');
    return;
  }
  isGenerating.value = true;
  aiMode.value = 'description';
  uni.showLoading({ title: 'AI 正在生成描述…', mask: true });
  try {
    const suggestion = await generateItemSuggestion(form, 'description');
    form.description = suggestion;
    showToast('AI 描述已生成');
  } catch (error) {
    showToast(resolveErrorMessage(error, { default: 'AI 生成失败，请手动填写描述' }), 'warning');
  } finally {
    uni.hideLoading();
    isGenerating.value = false;
  }
};

const handleAiGenerateName = async (): Promise<void> => {
  if (isGenerating.value) return;
  if (form.images.length === 0 && !form.description.trim()) {
    showToast('请先上传商品图片或填写商品描述', 'warning');
    return;
  }
  isGenerating.value = true;
  aiMode.value = 'name';
  uni.showLoading({ title: 'AI 正在生成名称…', mask: true });
  try {
    const name = await generateItemSuggestion(form, 'name');
    form.name = name;
    showToast('AI 名称已生成');
  } catch (error) {
    showToast(resolveErrorMessage(error, { default: 'AI 生成失败，请手动填写名称' }), 'warning');
  } finally {
    uni.hideLoading();
    isGenerating.value = false;
  }
};

const validateForm = (): boolean => {
  priceError.value = '';
  tradeLocationError.value = '';

  if (!form.name.trim()) {
    showToast('请填写商品名称', 'warning');
    return false;
  }
  if (!form.description.trim()) {
    showToast('请填写商品描述', 'warning');
    return false;
  }
  if (form.images.length === 0) {
    showToast('请至少上传一张图片', 'warning');
    return false;
  }
  // 价格校验：与后端 parseAmount（src/utils/amount.ts）的边界对齐。
  // 先转数字判合法性（拦截空值、NaN、Infinity），再折算成「分」与上下限比较。
  const trimmedPrice = priceInput.value.trim();
  const price = Number(trimmedPrice);
  if (!trimmedPrice || !Number.isFinite(price)) {
    priceError.value = '请输入有效的价格';
    return false;
  }
  // 折算成分（四舍五入），与提交时的 toFixed(2) 保持一致，避免浮点误差。
  const priceCents = Math.round(price * 100);
  if (priceCents < MIN_PRICE_CENTS) {
    // 覆盖负数、0、以及不足 ¥0.01（折算后为 0 分）的情况。
    priceError.value = '价格不能低于 ¥0.01';
    return false;
  }
  if (priceCents > MAX_PRICE_CENTS) {
    priceError.value = '价格不能超过 ¥99999';
    return false;
  }
  if (form.trade_locations.length === 0) {
    tradeLocationError.value = '请至少选择一个交易地点';
    return false;
  }
  return true;
};

const resetForm = (): void => {
  form.item_id = undefined;
  form.name = '';
  form.category = categoryOptions[0];
  form.condition = conditionOptions[0].value as ItemCondition;
  form.price = '0.00';
  form.description = '';
  form.trade_locations = ['east_campus'];
  form.images = [];
  priceInput.value = '0';
  priceError.value = '';
  tradeLocationError.value = '';
};

const onPrimaryClick = (): void => {
  if (form.item_id !== undefined) {
    showSubmitWarningSheet.value = true;
    return;
  }
  void handleSubmit();
};

const handleSubmit = async (): Promise<void> => {
  if (!validateForm() || isSubmitting.value) return;
  isSubmitting.value = true;
  showSubmitWarningSheet.value = false;
  try {
    const rawPrice = Number(priceInput.value || '0');
    form.price = rawPrice.toFixed(2);
    await itemApi.saveItem(form);
    const isReReview = form.item_id !== undefined;
    showToast(isReReview ? '已提交，等待重新审核' : '已提交审核');

    if (isReReview) {
      back();
    } else {
      resetForm();
      navigate('/pages/index/index', { mode: 'tab' });
    }
  } catch (error: unknown) {
    showToast(
      resolveErrorMessage(error, {
        content_blocked: '内容包含违禁词，请修改后重新提交',
        default: '提交失败，请重试',
      }),
      'warning',
    );
  } finally {
    isSubmitting.value = false;
  }
};

onMounted(() => {
  if (!ensureVerifiedUser(undefined, { replace: true })) return;
  const itemId = getItemId();
  if (itemId) {
    void hydrateForm(itemId);
  }
});
</script>

<style scoped>
/* 图片区 */
.edit-images {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14rpx;
}

.edit-images__item {
  position: relative;
  height: 180rpx;
  background: #f3f1e8;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  overflow: hidden;
}

.edit-images__image {
  width: 100%;
  height: 100%;
}

.edit-images__delete {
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

.edit-images__delete-icon {
  color: #ffffff;
  font-size: 28rpx;
  font-weight: 700;
  line-height: 1;
}

.edit-images__add {
  height: 180rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  background: #fdfbf6;
  border: 2rpx dashed #d5cfc4;
  border-radius: 6rpx;
}

.edit-images__add::after {
  border: none;
}

.edit-images__add-icon {
  font-size: 40rpx;
  color: #736b61;
}

.ai-write-btn {
  margin-top: 16rpx;
  align-self: flex-start;
}

.name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ai-name-btn {
  margin: 0;
  flex-shrink: 0;
  margin-left: 12rpx;
  background: #e8f3ec;
  border-color: #00873c;
  color: #00873c;
}

/* 价格 */
.edit-price-row {
  display: flex;
  align-items: center;
  gap: 0;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  background: #ffffff;
  margin-bottom: 18rpx;
  overflow: hidden;
}

.edit-price-row__symbol {
  width: 70rpx;
  text-align: center;
  font-size: 32rpx;
  font-weight: 600;
  color: #3b352e;
  background: #f3f1e8;
  line-height: 88rpx;
  flex-shrink: 0;
}

.edit-price-row__input {
  flex: 1;
  height: 88rpx;
  padding: 0 22rpx;
  font-size: 28rpx;
  color: #1c1c1c;
}

/* 交易地点多选 */
.trade-location-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12rpx;
}

.trade-location-grid__item {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 64rpx;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  cursor: pointer;
}

.trade-location-grid__item--active {
  background: #e8f3ec;
  border-color: #00873c;
}

.trade-location-grid__text {
  font-size: 24rpx;
  color: #3b352e;
}

.trade-location-grid__item--active .trade-location-grid__text {
  color: #00873c;
  font-weight: 600;
}
</style>
