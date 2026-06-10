<template>
  <app-shell title="发布商品" subtitle="补充图片、价格、发货与位置信息">
    <view class="card form-card">
      <input v-model="form.name" class="input" placeholder="商品名称" />
      <picker :range="categoryOptions" @change="handleCategoryChange">
        <view class="picker">分类：{{ form.category || '请选择' }}</view>
      </picker>
      <input v-model="form.condition" class="input" placeholder="成色，如 9成新" />

      <view class="description-box">
        <textarea
          v-model="form.description"
          class="description-box__textarea"
          placeholder="描述商品亮点、瑕疵、购入时间等信息"
        />
        <view class="image-grid">
          <view
            v-for="image in form.images"
            :key="image.image_id"
            class="image-grid__item image-grid__preview"
          >
            <image class="image-grid__image" mode="aspectFill" :src="image.url" />
            <button class="image-grid__remove" @click="removeImage(image)">×</button>
          </view>
          <button
            v-if="remainingImageSlots > 0"
            class="image-grid__item image-grid__add"
            @click="handleChooseImages('album')"
          >
            <text class="image-grid__plus">+</text>
            <text>相册</text>
          </button>
          <button
            v-if="remainingImageSlots > 0"
            class="image-grid__item image-grid__add"
            @click="handleChooseImages('camera')"
          >
            <text class="image-grid__plus">+</text>
            <text>拍照</text>
          </button>
        </view>
        <button class="ai-button" :disabled="isGenerating" @click="handleAiWrite">
          <text class="ai-button__icon">✦</text>
          <text>{{ isGenerating ? 'AI 正在生成...' : 'AI帮你写' }}</text>
        </button>
      </view>
    </view>

    <view class="card">
      <text class="section-title">商品定价</text>
      <input
        v-model="priceInput"
        class="input price-input"
        type="digit"
        placeholder="请输入商品价格"
      />
    </view>

    <view class="card">
      <text class="section-title">发货方式</text>
      <view class="segmented">
        <button
          class="segmented__item"
          :class="{
            'segmented__item--active': form.delivery_method === 'mail',
          }"
          @click="form.delivery_method = 'mail'"
        >
          邮寄
        </button>
        <button
          class="segmented__item"
          :class="{
            'segmented__item--active': form.delivery_method === 'self_pickup',
          }"
          @click="form.delivery_method = 'self_pickup'"
        >
          买家自提
        </button>
      </view>
      <view v-if="form.delivery_method === 'mail'" class="option-list">
        <button
          v-for="option in shippingOptions"
          :key="option.value"
          class="option-list__item"
          :class="{
            'option-list__item--active': form.shipping_fee_type === option.value,
          }"
          @click="form.shipping_fee_type = option.value"
        >
          {{ option.label }}
        </button>
      </view>
      <text v-else class="hint">买家自提时默认无需邮寄，可在位置中写清取货点。</text>
    </view>

    <view class="card location-card">
      <text class="section-title">所在位置</text>
      <view class="location-card__search">
        <input v-model="locationKeyword" class="input" placeholder="搜索地址，如 图书馆" />
        <button class="button" @click="handleSearchLocation">搜索</button>
      </view>
      <input
        v-model="form.address_detail"
        class="input"
        placeholder="地址精确选择，如 图书馆一楼门口"
      />
      <button class="button button--primary" @click="handleLocate">调用定位并展示可选位置</button>
      <view v-if="locationCandidates.length > 0" class="location-list">
        <button
          v-for="candidate in locationCandidates"
          :key="candidate.id"
          class="location-list__item"
          :class="{
            'location-list__item--active': form.location === candidate.name,
          }"
          @click="selectLocation(candidate)"
        >
          <text class="location-list__name">{{ candidate.name }}</text>
          <text class="location-list__address">{{ candidate.address }}</text>
        </button>
      </view>
      <text v-if="form.location" class="hint">
        已选择：{{ form.location }} {{ form.address_detail }}
      </text>
    </view>

    <button class="button button--primary submit-button" @click="handleSubmit">
      {{ form.item_id ? '保存修改' : '发布商品' }}
    </button>
  </app-shell>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { computed, onMounted, reactive, ref } from 'vue';
import AppShell from '@/components/app-shell.vue';
import { categoryOptions } from '@/constants/options';
import { generateItemDescription } from '@/services/aiDescription';
import { ensureVerifiedUser } from '@/services/authGuard';
import { imageApi, itemApi } from '@/services/api';
import { back } from '@/services/router';
import { getLocationCandidates, searchLocationCandidates } from '@/services/location';
import { chooseImages, type ImageSource } from '@/services/media';
import { showToast } from '@/store/app';
import type {
  ItemForm,
  ItemFormImage,
  ItemId,
  LocationCandidate,
  ShippingFeeType,
} from '@/types/models';
import { setCustomTabBarSelected } from '@/utils/tabBar';

const MAX_IMAGE_COUNT = 6;

onShow(() => {
  setCustomTabBarSelected(2);
});

const shippingOptions: {
  label: string;
  value: ShippingFeeType;
}[] = [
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
const locationKeyword = ref('');
const locationCandidates = ref<LocationCandidate[]>([]);
const isGenerating = ref(false);

const remainingImageSlots = computed(() => MAX_IMAGE_COUNT - form.images.length);

const getItemId = (): ItemId | null => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    options?: Record<string, string>;
  };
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
  if (isGenerating.value) {
    return;
  }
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
  if (Number(priceInput.value || '0') <= 0) {
    showToast('请填写有效价格', 'warning');
    return false;
  }
  if (!form.location.trim() && !form.address_detail.trim()) {
    showToast('请选择或填写所在位置', 'warning');
    return false;
  }
  return true;
};

const handleSubmit = async (): Promise<void> => {
  if (!validateForm()) {
    return;
  }
  form.price = Number(priceInput.value || '0');
  if (form.delivery_method === 'self_pickup') {
    form.shipping_fee_type = 'no_shipping';
  }
  await itemApi.saveItem(form);
  showToast(form.item_id ? '商品已更新' : '商品已发布');
  back();
};

onMounted(() => {
  if (!ensureVerifiedUser(undefined, { replace: true })) return;
  const itemId = getItemId();
  if (itemId) {
    void hydrateForm(itemId);
  }
});
</script>

<style scoped lang="scss">
.form-card {
  padding-bottom: 18rpx;
}

.description-box {
  min-height: 520rpx;
  padding: 22rpx;
  margin-top: 4rpx;
  margin-bottom: 18rpx;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 24rpx;
}

.description-box__textarea {
  width: 100%;
  min-height: 300rpx;
  font-size: 28rpx;
  line-height: 1.7;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 18rpx;
}

.image-grid__item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 150rpx;
  padding: 0;
  overflow: hidden;
  font-size: 24rpx;
  color: #64748b;
  background: #ffffff;
  border: 2rpx dashed #cbd5e1;
  border-radius: 20rpx;
}

.image-grid__preview {
  border-style: solid;
}

.image-grid__image {
  width: 100%;
  height: 100%;
}

.image-grid__remove {
  position: absolute;
  top: 8rpx;
  right: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40rpx;
  height: 40rpx;
  padding: 0;
  font-size: 28rpx;
  line-height: 40rpx;
  color: #ffffff;
  background: rgba(15, 23, 42, 0.62);
  border-radius: 50%;
}

.image-grid__plus {
  font-size: 44rpx;
  font-weight: 700;
  line-height: 1;
}

.ai-button {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 76rpx;
  margin-top: 18rpx;
  color: #0f766e;
  background: #ecfdf5;
  border: 2rpx solid #99f6e4;
  border-radius: 999rpx;
}

.ai-button__icon {
  margin-right: 10rpx;
}

.price-input {
  margin-top: 18rpx;
}

.segmented {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 22rpx;
}

.segmented__item,
.option-list__item,
.location-list__item {
  margin: 0;
  color: #334155;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 18rpx;
}

.segmented__item--active,
.option-list__item--active,
.location-list__item--active {
  color: #0f766e;
  background: #ecfdf5;
  border-color: #2dd4bf;
}

.option-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 18rpx;
}

.location-card {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.location-card__search {
  display: flex;
  gap: 14rpx;
  align-items: center;
}

.location-card__search .button {
  flex-shrink: 0;
}

.location-list {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.location-list__item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 18rpx 22rpx;
  text-align: left;
}

.location-list__name {
  font-size: 28rpx;
  font-weight: 700;
}

.location-list__address {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #64748b;
}

.submit-button {
  width: calc(100% - 64rpx);
  height: 92rpx;
  margin: 10rpx 32rpx 40rpx;
  line-height: 92rpx;
}
</style>
