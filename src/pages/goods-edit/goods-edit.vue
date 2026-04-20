<template>
  <view class="container" v-if="form">
    <view class="card">
      <view class="form-item">
        <text class="label">商品标题</text>
        <input v-model="form.title" placeholder="请输入商品标题" />
      </view>
      <view class="form-item">
        <text class="label">商品描述</text>
        <textarea v-model="form.description" placeholder="描述一下商品的品牌、成色、入手渠道等信息" />
      </view>
      <view class="form-item">
        <text class="label">价格 (元)</text>
        <input v-model.number="form.price" type="digit" placeholder="0.00" />
      </view>
      <view class="form-item">
        <text class="label">原价 (元)</text>
        <input v-model.number="form.originalPrice" type="digit" placeholder="选填" />
      </view>
      <view class="form-item">
        <text class="label">分类</text>
        <picker mode="selector" :range="categoryNames" :value="categoryIndex" @change="onCategoryChange">
          <view class="picker">{{ categoryNames[categoryIndex] }}</view>
        </picker>
      </view>
      <view class="form-item">
        <text class="label">成色</text>
        <picker mode="selector" :range="conditionLabels" :value="conditionIndex" @change="onConditionChange">
          <view class="picker">{{ conditionLabels[conditionIndex] }}</view>
        </picker>
      </view>
      <view class="form-item">
        <text class="label">商品图片</text>
        <view class="image-list">
          <view v-for="(img, idx) in form.images" :key="idx" class="image-wrap">
            <image :src="img" mode="aspectFill" />
            <text class="del" @click="removeImage(idx)">×</text>
          </view>
          <view class="upload-btn" @click="chooseImage">+</view>
        </view>
      </view>
    </view>

    <button class="btn-primary" @click="submit">保存修改</button>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { CATEGORIES, CONDITIONS } from '@/utils/constants'
import * as goodsApi from '@/api/goods'
import type { Goods } from '@/types/goods'

const form = ref<Goods | null>(null)

const categoryNames = CATEGORIES.filter((c) => c.id !== 'all').map((c) => c.name)
const categoryValues = CATEGORIES.filter((c) => c.id !== 'all').map((c) => c.id)
const categoryIndex = computed(() => (form.value ? categoryValues.indexOf(form.value.category) : 0))

const conditionLabels = CONDITIONS.map((c) => c.label)
const conditionValues = CONDITIONS.map((c) => c.value)
const conditionIndex = computed(() => (form.value ? conditionValues.indexOf(form.value.condition) : 0))

function onCategoryChange(e: any) {
  if (form.value) form.value.category = categoryValues[e.detail.value] as any
}

function onConditionChange(e: any) {
  if (form.value) form.value.condition = conditionValues[e.detail.value] as any
}

function chooseImage() {
  uni.chooseImage({
    count: 9 - (form.value?.images.length || 0),
    success: (res) => {
      form.value?.images.push(...res.tempFilePaths)
    },
  })
}

function removeImage(idx: number) {
  form.value?.images.splice(idx, 1)
}

async function submit() {
  if (!form.value) return
  if (!form.value.title.trim()) {
    uni.showToast({ title: '请输入标题', icon: 'none' })
    return
  }
  if (!form.value.price || form.value.price <= 0) {
    uni.showToast({ title: '请输入价格', icon: 'none' })
    return
  }
  uni.showLoading({ title: '保存中' })
  try {
    await goodsApi.updateGoods(form.value.id, form.value)
    uni.showToast({ title: '保存成功', icon: 'success' })
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } finally {
    uni.hideLoading()
  }
}

onMounted(() => {
  const pages = getCurrentPages()
  const page = pages[pages.length - 1] as any
  const id = page.options?.id
  if (id) {
    goodsApi.getGoodsDetail(id).then((res) => {
      form.value = { ...res }
    })
  }
})
</script>

<style lang="scss" scoped>
.form-item {
  margin-bottom: 24rpx;

  .label {
    display: block;
    font-size: 28rpx;
    color: #333;
    margin-bottom: 12rpx;
    font-weight: 500;
  }

  input, textarea, .picker {
    background: #f8f8f8;
    border-radius: 12rpx;
    padding: 20rpx;
    font-size: 28rpx;
    width: 100%;
    box-sizing: border-box;
  }

  textarea { height: 160rpx; }
}

.image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;

  .image-wrap {
    position: relative;
    width: 180rpx;
    height: 180rpx;

    image { width: 100%; height: 100%; border-radius: 12rpx; }

    .del {
      position: absolute;
      top: -10rpx;
      right: -10rpx;
      width: 36rpx;
      height: 36rpx;
      background: #ff6b6b;
      color: #fff;
      border-radius: 50%;
      text-align: center;
      line-height: 36rpx;
      font-size: 24rpx;
    }
  }

  .upload-btn {
    width: 180rpx;
    height: 180rpx;
    background: #f8f8f8;
    border-radius: 12rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 60rpx;
    color: #ccc;
  }
}
</style>
