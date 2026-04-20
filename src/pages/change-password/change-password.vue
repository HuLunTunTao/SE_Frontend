<template>
  <view class="container">
    <view class="card">
      <view class="form-item">
        <text class="label">原密码</text>
        <input v-model="form.oldPassword" password placeholder="请输入原密码" />
      </view>
      <view class="form-item">
        <text class="label">新密码</text>
        <input v-model="form.newPassword" password placeholder="请输入新密码（至少6位）" />
      </view>
      <view class="form-item">
        <text class="label">确认新密码</text>
        <input v-model="form.confirmPassword" password placeholder="请再次输入新密码" />
      </view>
    </view>

    <button class="btn-primary" @click="submit">确认修改</button>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '@/stores/user'
import * as userApi from '@/api/user'

const userStore = useUserStore()

const form = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

async function submit() {
  if (!form.value.oldPassword) {
    uni.showToast({ title: '请输入原密码', icon: 'none' })
    return
  }
  if (!form.value.newPassword || form.value.newPassword.length < 6) {
    uni.showToast({ title: '新密码至少6位', icon: 'none' })
    return
  }
  if (form.value.newPassword !== form.value.confirmPassword) {
    uni.showToast({ title: '两次密码不一致', icon: 'none' })
    return
  }

  uni.showLoading({ title: '修改中' })
  try {
    await userApi.updatePassword(form.value.oldPassword, form.value.newPassword)
    uni.showToast({ title: '修改成功', icon: 'success' })
    setTimeout(() => {
      userStore.logout()
      uni.reLaunch({ url: '/pages/login/login' })
    }, 1500)
  } catch {
    uni.showToast({ title: '修改失败', icon: 'none' })
  } finally {
    uni.hideLoading()
  }
}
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

  input {
    background: #f8f8f8;
    border-radius: 12rpx;
    padding: 20rpx;
    font-size: 28rpx;
    width: 100%;
    box-sizing: border-box;
  }
}
</style>
