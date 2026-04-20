<template>
  <view class="container login-page">
    <view class="logo">🏫 校园二手</view>
    <view class="subtitle">校园内的安心交易平台</view>

    <view class="login-card">
      <button class="wx-btn" @click="wxLogin">
        <text class="icon">💬</text>
        微信一键登录
      </button>
      <view class="divider">或</view>
      <view class="form">
        <input v-model="form.phone" placeholder="手机号" type="number" />
        <input v-model="form.password" placeholder="密码" password />
        <button class="btn-primary" @click="phoneLogin">登录 / 注册</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '@/stores/user'
import * as userApi from '@/api/user'

const userStore = useUserStore()

const form = ref({
  phone: '',
  password: '',
})

function wxLogin() {
  uni.login({
    provider: 'weixin',
    success: async (res) => {
      if (res.code) {
        try {
          const data = await userApi.wxLogin(res.code)
          userStore.setUserInfo(data.user, data.token)
          uni.showToast({ title: '登录成功', icon: 'success' })
          setTimeout(() => {
            uni.switchTab({ url: '/pages/index/index' })
          }, 1500)
        } catch {
          uni.showToast({ title: '登录失败', icon: 'none' })
        }
      }
    },
  })
}

async function phoneLogin() {
  if (!form.value.phone || !form.value.password) {
    uni.showToast({ title: '请填写完整', icon: 'none' })
    return
  }
  try {
    const data = await userApi.wxLogin('mock_code')
    userStore.setUserInfo(data.user, data.token)
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => {
      uni.switchTab({ url: '/pages/index/index' })
    }, 1500)
  } catch {
    uni.showToast({ title: '登录失败', icon: 'none' })
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 120rpx;

  .logo { font-size: 48rpx; font-weight: bold; color: #ff6b6b; }
  .subtitle { font-size: 28rpx; color: #999; margin-top: 16rpx; margin-bottom: 80rpx; }

  .login-card {
    width: 100%;
    background: linear-gradient(135deg, #450ad0, #b10d93); 
    border-radius: 24rpx;
    padding: 48rpx 40rpx;
    box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.06);

    .wx-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      background: #07c160;
      color: #fff;
      border-radius: 40rpx;
      height: 90rpx;
      font-size: 30rpx;
      border: none;

      .icon { margin-right: 12rpx; }
    }

    .divider {
      text-align: center;
      color: #ccc;
      margin: 40rpx 0;
      position: relative;

      &::before, &::after {
        content: '';
        position: absolute;
        top: 50%;
        width: 35%;
        height: 1rpx;
        background: #eee;
      }
      &::before { left: 0; }
      &::after { right: 0; }
    }

    .form {
      input {
        background: #f8f8f8;
        border-radius: 12rpx;
        padding: 24rpx;
        margin-bottom: 24rpx;
        font-size: 28rpx;
      }
    }
  }
}
</style>
