<template>
  <view class="messages-page">
    <view class="messages-header">
      <text class="messages-header__kicker">消息中心</text>
      <text class="messages-header__title">交易提醒与会话</text>
      <text class="messages-header__subtitle">后续会承接订单状态、系统通知和买卖双方沟通。</text>
    </view>

    <view class="empty-panel">
      <view class="empty-panel__mark">
        <text class="empty-panel__mark-line"></text>
        <text class="empty-panel__mark-dot"></text>
      </view>
      <text class="empty-panel__title">暂无消息</text>
      <text class="empty-panel__description">
        当前版本先保留消息入口，真实会话和通知接口接入后会在这里展示。
      </text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { onMounted } from 'vue';
import { ensureLoggedIn } from '@/services/authGuard';
import { setCustomTabBarSelected } from '@/utils/tabBar';

onShow(() => {
  setCustomTabBarSelected(1);
});

onMounted(() => {
  ensureLoggedIn(undefined, { replace: true });
});
</script>

<style scoped lang="scss">
.messages-page {
  min-height: 100vh;
  padding: 32rpx 30rpx 190rpx;
  background: #f3f1e8;
}

.messages-header {
  padding: 30rpx 28rpx;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 10rpx;
}

.messages-header__kicker,
.messages-header__title,
.messages-header__subtitle,
.empty-panel__title,
.empty-panel__description {
  display: block;
}

.messages-header__kicker {
  font-size: 22rpx;
  line-height: 1.4;
  color: #00873c;
}

.messages-header__title {
  margin-top: 10rpx;
  font-size: 42rpx;
  font-weight: 700;
  line-height: 1.25;
  color: #1c1c1c;
}

.messages-header__subtitle {
  margin-top: 14rpx;
  font-size: 25rpx;
  line-height: 1.6;
  color: #736b61;
}

.empty-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 460rpx;
  padding: 78rpx 44rpx;
  margin-top: 28rpx;
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 10rpx;
}

.empty-panel__mark {
  position: relative;
  width: 116rpx;
  height: 82rpx;
  margin-bottom: 34rpx;
  border: 4rpx solid #e5e0d6;
  border-radius: 8rpx;
}

.empty-panel__mark-line {
  position: absolute;
  top: 34rpx;
  left: 20rpx;
  width: 76rpx;
  height: 4rpx;
  background: #00873c;
}

.empty-panel__mark-dot {
  position: absolute;
  top: 54rpx;
  left: 50rpx;
  width: 16rpx;
  height: 16rpx;
  background: #a2622a;
  border-radius: 50%;
}

.empty-panel__title {
  font-size: 34rpx;
  font-weight: 700;
  line-height: 1.35;
  color: #1c1c1c;
}

.empty-panel__description {
  max-width: 520rpx;
  margin-top: 14rpx;
  font-size: 25rpx;
  line-height: 1.7;
  color: #736b61;
  text-align: center;
}
</style>
