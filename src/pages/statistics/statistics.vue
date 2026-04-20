<template>
  <view class="container">
    <view class="filter-bar">
      <picker mode="selector" :range="timeRanges" :value="timeIndex" @change="onTimeChange">
        <view class="picker">{{ timeRanges[timeIndex] }}</view>
      </picker>
    </view>

    <view class="card">
      <view class="section-title">核心指标</view>
      <view class="indicator-grid">
        <view class="indicator-item">
          <text class="value">{{ data.newGoods }}</text>
          <text class="label">新增商品</text>
        </view>
        <view class="indicator-item">
          <text class="value">{{ data.soldGoods }}</text>
          <text class="label">成交数量</text>
        </view>
        <view class="indicator-item">
          <text class="value">{{ data.activeUsers }}</text>
          <text class="label">活跃用户</text>
        </view>
        <view class="indicator-item">
          <text class="value">{{ data.totalViews }}</text>
          <text class="label">总浏览量</text>
        </view>
      </view>
    </view>

    <view class="card">
      <view class="section-title">热门商品类别 TOP5</view>
      <view class="rank-list">
        <view v-for="(item, idx) in data.topCategories" :key="idx" class="rank-item">
          <text class="rank-num" :class="{ top: idx < 3 }">{{ idx + 1 }}</text>
          <text class="rank-name">{{ item.name }}</text>
          <view class="rank-bar">
            <view class="rank-fill" :style="{ width: item.percent + '%' }"></view>
          </view>
          <text class="rank-count">{{ item.count }}</text>
        </view>
      </view>
    </view>

    <view class="card">
      <view class="section-title">交易趋势（近7天）</view>
      <view class="trend-list">
        <view v-for="(item, idx) in data.weeklyTrend" :key="idx" class="trend-item">
          <text class="trend-date">{{ item.date }}</text>
          <view class="trend-bar-wrap">
            <view class="trend-bar" :style="{ width: item.percent + '%' }"></view>
          </view>
          <text class="trend-count">{{ item.count }}笔</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import * as statisticsApi from '@/api/statistics'

const timeRanges = ['今日', '本周', '本月', '全部']
const timeIndex = ref(0)
const data = ref<any>({
  newGoods: 0,
  soldGoods: 0,
  activeUsers: 0,
  totalViews: 0,
  topCategories: [],
  weeklyTrend: [],
})

function onTimeChange(e: any) {
  timeIndex.value = e.detail.value
  fetchData()
}

async function fetchData() {
  const range = ['day', 'week', 'month', 'all'][timeIndex.value]
  data.value = await statisticsApi.getStatistics(range)
}

onMounted(() => {
  fetchData()
})
</script>

<style lang="scss" scoped>
.filter-bar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 20rpx;

  .picker {
    background: #fff;
    padding: 12rpx 24rpx;
    border-radius: 30rpx;
    font-size: 26rpx;
    color: #666;
  }
}

.section-title { font-size: 30rpx; font-weight: bold; margin-bottom: 20rpx; }

.indicator-grid {
  display: flex;
  flex-wrap: wrap;

  .indicator-item {
    width: 50%;
    padding: 20rpx 0;
    text-align: center;

    .value { font-size: 40rpx; font-weight: bold; color: #ff6b6b; display: block; }
    .label { font-size: 24rpx; color: #999; margin-top: 8rpx; display: block; }
  }
}

.rank-list {
  .rank-item {
    display: flex;
    align-items: center;
    padding: 16rpx 0;

    .rank-num {
      width: 40rpx;
      height: 40rpx;
      line-height: 40rpx;
      text-align: center;
      background: #f5f5f5;
      border-radius: 50%;
      font-size: 22rpx;
      color: #999;
      margin-right: 16rpx;

      &.top { background: #ff6b6b; color: #fff; }
    }

    .rank-name { width: 140rpx; font-size: 26rpx; color: #333; }

    .rank-bar {
      flex: 1;
      height: 16rpx;
      background: #f5f5f5;
      border-radius: 8rpx;
      margin: 0 16rpx;
      overflow: hidden;

      .rank-fill { height: 100%; background: linear-gradient(90deg, #ff6b6b, #ff9f9f); border-radius: 8rpx; }
    }

    .rank-count { width: 80rpx; text-align: right; font-size: 24rpx; color: #999; }
  }
}

.trend-list {
  .trend-item {
    display: flex;
    align-items: center;
    padding: 14rpx 0;

    .trend-date { width: 100rpx; font-size: 24rpx; color: #999; }

    .trend-bar-wrap {
      flex: 1;
      height: 20rpx;
      background: #f5f5f5;
      border-radius: 10rpx;
      margin: 0 16rpx;
      overflow: hidden;

      .trend-bar { height: 100%; background: linear-gradient(90deg, #52c41a, #95de64); border-radius: 10rpx; }
    }

    .trend-count { width: 100rpx; text-align: right; font-size: 24rpx; color: #666; }
  }
}
</style>
