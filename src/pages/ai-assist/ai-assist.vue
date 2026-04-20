<template>
  <view class="container">
    <view class="card">
      <view class="section-title">🤖 AI 标题优化</view>
      <view class="form-item">
        <textarea v-model="titleInput" placeholder="输入原始商品标题，如：卖个旧手机" />
      </view>
      <button class="btn-primary" @click="optimizeTitle">一键优化</button>
      <view v-if="titleResult" class="result-box">
        <text class="result-label">优化结果：</text>
        <text class="result-text">{{ titleResult }}</text>
        <text class="copy-btn" @click="copy(titleResult)">复制</text>
      </view>
    </view>

    <view class="card">
      <view class="section-title">✨ AI 描述生成</view>
      <view class="form-item">
        <input v-model="descKeyword" placeholder="输入关键词，如：iPhone 15 Pro 256G 白色" />
      </view>
      <button class="btn-primary" @click="generateDesc">生成描述</button>
      <view v-if="descResult" class="result-box">
        <text class="result-label">生成结果：</text>
        <text class="result-text">{{ descResult }}</text>
        <text class="copy-btn" @click="copy(descResult)">复制</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import * as aiApi from '@/api/ai'

const titleInput = ref('')
const titleResult = ref('')
const descKeyword = ref('')
const descResult = ref('')

async function optimizeTitle() {
  if (!titleInput.value.trim()) {
    uni.showToast({ title: '请输入标题', icon: 'none' })
    return
  }
  uni.showLoading({ title: '优化中' })
  try {
    titleResult.value = await aiApi.optimizeTitle(titleInput.value)
  } finally {
    uni.hideLoading()
  }
}

async function generateDesc() {
  if (!descKeyword.value.trim()) {
    uni.showToast({ title: '请输入关键词', icon: 'none' })
    return
  }
  uni.showLoading({ title: '生成中' })
  try {
    descResult.value = await aiApi.generateDescription(descKeyword.value)
  } finally {
    uni.hideLoading()
  }
}

function copy(text: string) {
  uni.setClipboardData({
    data: text,
    success: () => uni.showToast({ title: '已复制', icon: 'success' }),
  })
}
</script>

<style lang="scss" scoped>
.section-title { font-size: 32rpx; font-weight: bold; margin-bottom: 20rpx; }

.form-item {
  margin-bottom: 20rpx;

  textarea, input {
    background: #f8f8f8;
    border-radius: 12rpx;
    padding: 20rpx;
    font-size: 28rpx;
    width: 100%;
    box-sizing: border-box;
  }

  textarea { height: 140rpx; }
}

.result-box {
  margin-top: 24rpx;
  background: #f0f9ff;
  border-radius: 12rpx;
  padding: 24rpx;
  position: relative;

  .result-label { font-size: 24rpx; color: #999; display: block; margin-bottom: 8rpx; }
  .result-text { font-size: 28rpx; color: #333; line-height: 1.6; }
  .copy-btn {
    position: absolute;
    top: 20rpx;
    right: 20rpx;
    font-size: 24rpx;
    color: #ff6b6b;
    background: #fff;
    padding: 6rpx 16rpx;
    border-radius: 8rpx;
    border: 1rpx solid #ff6b6b;
  }
}
</style>
