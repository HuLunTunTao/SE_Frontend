<template>
  <page-shell title="发布商品" subtitle="补充图片、价格、交易方式与位置信息" is-tab-page>
    <!-- 1. 基本信息 -->
    <view class="paper-panel">
      <text class="paper-section-title">基本信息</text>
      <text class="paper-label">商品名称</text>
      <input v-model="form.name" class="paper-input" placeholder="请输入商品名称" />

      <text class="paper-label">商品分类</text>
      <picker :range="categoryOptions" @change="handleCategoryChange">
        <view class="paper-input" style="cursor:pointer;">
          {{ form.category || '请选择分类' }}
        </view>
      </picker>

      <text class="paper-label">成色</text>
      <input v-model="form.condition" class="paper-input" placeholder="如 9成新" />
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
      <text class="paper-label" style="margin-top:24rpx;">商品描述</text>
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
        {{ isGenerating ? 'AI 正在生成...' : 'AI 智能描述' }}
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
          placeholder="请输入价格"
        />
      </view>
      <text v-if="priceError" class="paper-error" style="display:block;margin-bottom:12rpx;">
        {{ priceError }}
      </text>

      <!-- 交易地点多选（必填） -->
      <text class="paper-label">支持交易地点（可多选，必填）</text>
      <view class="trade-location-grid">
        <view
          v-for="option in tradeLocationOptions"
          :key="option.value"
          class="trade-location-grid__item"
          :class="{ 'trade-location-grid__item--active': form.trade_locations.includes(option.value) }"
          @click="toggleTradeLocation(option.value)"
        >
          <text class="trade-location-grid__text">{{ option.label }}</text>
        </view>
      </view>
      <text v-if="tradeLocationError" class="paper-error" style="display:block;margin-top:8rpx;">
        {{ tradeLocationError }}
      </text>

      <view class="paper-divider" />

      <!-- 交付方式 -->
      <text class="paper-label">交付方式</text>
      <segmented-control
        v-model="form.delivery_method"
        :options="deliveryOptions"
        @update:model-value="form.delivery_method = $event as DeliveryMethod"
      />

      <!-- 邮寄选项 -->
      <view v-if="form.delivery_method === 'mail'" style="margin-top:16rpx;">
        <text class="paper-label">运费方式</text>
        <view class="shipping-options">
          <button
            v-for="option in shippingOptions"
            :key="option.value"
            class="shipping-options__item"
            :class="{ 'shipping-options__item--active': form.shipping_fee_type === option.value }"
            @click="form.shipping_fee_type = option.value"
          >
            {{ option.label }}
          </button>
        </view>
      </view>
      <text v-else class="paper-hint" style="display:block;margin-top:12rpx;">
        买家自提时默认无需邮寄，可在位置中写清取货点。
      </text>
    </view>

    <!-- 4. 具体交付位置 -->
    <view class="paper-panel">
      <text class="paper-section-title">具体交付位置</text>
      <text class="paper-hint" style="display:block;margin-bottom:16rpx;">
        填写具体交付地址，与上方「交易地点」（校区）是不同的概念。
      </text>

      <view class="location-search">
        <input v-model="locationKeyword" class="paper-input" placeholder="搜索地址，如 图书馆" style="flex:1;margin-bottom:0;" />
        <button class="paper-btn paper-btn--sm" style="flex-shrink:0;margin-left:12rpx;" @click="handleSearchLocation">
          搜索
        </button>
      </view>

      <button class="paper-btn paper-btn--sm" style="margin-top:14rpx;width:100%;" @click="handleLocate">
        调用定位获取附近位置
      </button>

      <view v-if="locationCandidates.length > 0" class="location-candidates">
        <button
          v-for="candidate in locationCandidates"
          :key="candidate.id"
          class="location-candidates__item"
          :class="{ 'location-candidates__item--active': form.location === candidate.name }"
          @click="selectLocation(candidate)"
        >
          <text class="location-candidates__name">{{ candidate.name }}</text>
          <text class="location-candidates__address">{{ candidate.address }}</text>
        </button>
      </view>

      <text class="paper-label" style="margin-top:20rpx;">地址补充说明</text>
      <input
        v-model="form.address_detail"
        class="paper-input"
        placeholder="如 图书馆一楼门口、北门右侧"
      />

      <text v-if="form.location" class="paper-hint" style="display:block;">
        已选择：{{ form.location }}{{ form.address_detail ? ' · ' + form.address_detail : '' }}
      </text>
    </view>

    <!-- 底部固定操作 -->
    <sticky-action-bar
      is-tab-page
      :primary-label="form.item_id ? '保存修改' : '发布商品'"
      :primary-disabled="isSubmitting"
      @primary="handleSubmit"
    />
  </page-shell>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { computed, onMounted, reactive, ref } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import SegmentedControl from '@/components/user/segmented-control.vue';
import StickyActionBar from '@/components/user/sticky-action-bar.vue';
import { categoryOptions, tradeLocationOptions } from '@/constants/options';
import { generateItemDescription } from '@/services/aiDescription';
import { ensureVerifiedUser } from '@/services/authGuard';
import { imageApi, itemApi } from '@/services/api';
import { back } from '@/services/router';
import { getLocationCandidates, searchLocationCandidates } from '@/services/location';
import { chooseImages, type ImageSource } from '@/services/media';
import { showToast } from '@/store/app';
import type {
  DeliveryMethod,
  ItemForm,
  ItemFormImage,
  ItemId,
  LocationCandidate,
  ShippingFeeType,
  TradeLocation,
} from '@/types/models';
import { setCustomTabBarSelected } from '@/utils/tabBar';

const MAX_IMAGE_COUNT = 6;

onShow(() => {
  setCustomTabBarSelected(2);
});

const deliveryOptions = [
  { label: '邮寄', value: 'mail' },
  { label: '买家自提', value: 'self_pickup' },
];

const shippingOptions: { label: string; value: ShippingFeeType }[] = [
  { label: '包邮', value: 'free_shipping' },
  { label: '不包邮', value: 'paid_shipping' },
  { label: '无需邮寄', value: 'no_shipping' },
];

const form = reactive<ItemForm>({
  name: '',
  category: categoryOptions[0],
  condition: '',
  price: 0,
  description: '',
  trade_locations: ['east_campus'],
  images: [],
  delivery_method: 'mail',
  shipping_fee_type: 'free_shipping',
  location: '',
  latitude: null,
  longitude: null,
  address_detail: '',
});

const priceInput = ref('0');
const priceError = ref('');
const tradeLocationError = ref('');
const locationKeyword = ref('');
const locationCandidates = ref<LocationCandidate[]>([]);
const isGenerating = ref(false);
const isSubmitting = ref(false);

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

const hydrateForm = async (itemId: ItemId): Promise<void> => {
  const response = await itemApi.getItemDetail(itemId);
  form.item_id = response.data.item_id;
  form.name = response.data.name;
  form.category = response.data.category;
  form.condition = response.data.condition;
  form.price = response.data.price;
  form.description = response.data.description;
  form.trade_locations =
    response.data.trade_locations.length > 0 ? response.data.trade_locations : ['east_campus'];
  form.images = response.data.images.map((url, index) => ({
    image_id: response.data.image_ids?.[index] ?? ((index + 1) as ItemFormImage['image_id']),
    url,
  }));
  form.delivery_method = response.data.delivery_method;
  form.shipping_fee_type = response.data.shipping_fee_type;
  form.location = response.data.location;
  form.latitude = response.data.latitude;
  form.longitude = response.data.longitude;
  form.address_detail = response.data.address_detail;
  priceInput.value = `${response.data.price}`;
  locationKeyword.value = response.data.location;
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
    } catch {
      showToast('图片上传失败，请重试', 'warning');
      return;
    }
  }
};

const removeImage = (image: ItemFormImage): void => {
  form.images = form.images.filter((currentImage) => currentImage.image_id !== image.image_id);
};

const handleAiWrite = async (): Promise<void> => {
  if (isGenerating.value) return;
  isGenerating.value = true;
  form.description = await generateItemDescription(form);
  isGenerating.value = false;
  showToast('AI 描述已生成');
};

const handleLocate = async (): Promise<void> => {
  const [error, candidates] = await getLocationCandidates();
  if (error) {
    showToast(error.message, 'warning');
    return;
  }
  locationCandidates.value = candidates;
  showToast('已获取附近可选位置');
};

const handleSearchLocation = (): void => {
  locationCandidates.value = searchLocationCandidates(locationKeyword.value);
  if (locationCandidates.value.length === 0) {
    showToast('未找到匹配地址，可手动填写', 'warning');
  }
};

const selectLocation = (candidate: LocationCandidate): void => {
  form.location = candidate.name;
  form.latitude = candidate.latitude;
  form.longitude = candidate.longitude;
  form.address_detail = candidate.address;
  locationKeyword.value = candidate.name;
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
  const price = Number(priceInput.value || '0');
  if (price <= 0) {
    priceError.value = '请输入有效的价格';
    return false;
  }
  if (form.trade_locations.length === 0) {
    tradeLocationError.value = '请至少选择一个交易地点';
    return false;
  }
  if (!form.location.trim() && !form.address_detail.trim()) {
    showToast('请选择或填写所在位置', 'warning');
    return false;
  }
  return true;
};

const handleSubmit = async (): Promise<void> => {
  if (!validateForm() || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    form.price = Number(priceInput.value || '0');
    if (form.delivery_method === 'self_pickup') {
      form.shipping_fee_type = 'no_shipping';
    }
    await itemApi.saveItem(form);
    showToast(form.item_id ? '商品已更新' : '商品已发布');
    back();
  } catch {
    showToast('提交失败，请重试', 'warning');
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

/* 运费选项 */
.shipping-options {
  display: flex;
  gap: 12rpx;
}

.shipping-options__item {
  flex: 1;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  background: #ffffff;
  color: #3b352e;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  padding: 0;
  margin: 0;
}

.shipping-options__item::after {
  border: none;
}

.shipping-options__item--active {
  background: #e8f3ec;
  border-color: #00873c;
  color: #00873c;
  font-weight: 600;
}

/* 位置搜索 */
.location-search {
  display: flex;
  align-items: center;
}

/* 位置候选 */
.location-candidates {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-top: 14rpx;
}

.location-candidates__item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 18rpx 22rpx;
  background: #ffffff;
  border: 2rpx solid #e5e0d6;
  border-radius: 6rpx;
  text-align: left;
  margin: 0;
}

.location-candidates__item::after {
  border: none;
}

.location-candidates__item--active {
  background: #e8f3ec;
  border-color: #00873c;
}

.location-candidates__name {
  font-size: 28rpx;
  font-weight: 600;
  color: #1c1c1c;
}

.location-candidates__address {
  margin-top: 6rpx;
  font-size: 24rpx;
  color: #736b61;
}
</style>
