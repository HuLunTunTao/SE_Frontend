import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, UserRole } from '@/types/user'
import { TOKEN_KEY, USER_KEY } from '@/utils/constants'

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(uni.getStorageSync(TOKEN_KEY) || '')
  const userInfo = ref<User | null>(uni.getStorageSync(USER_KEY) || null)

  const isLoggedIn = computed(() => !!token.value && !!userInfo.value)
  const isAdmin = computed(() => userInfo.value?.role === 'admin')
  const isSeller = computed(() => userInfo.value?.role === 'seller' || userInfo.value?.role === 'admin')

  function setUserInfo(user: User, tk: string) {
    userInfo.value = user
    token.value = tk
    uni.setStorageSync(USER_KEY, user)
    uni.setStorageSync(TOKEN_KEY, tk)
  }

  function updateUserInfo(partial: Partial<User>) {
    if (userInfo.value) {
      userInfo.value = { ...userInfo.value, ...partial }
      uni.setStorageSync(USER_KEY, userInfo.value)
    }
  }

  function logout() {
    userInfo.value = null
    token.value = ''
    uni.removeStorageSync(USER_KEY)
    uni.removeStorageSync(TOKEN_KEY)
  }

  return {
    token,
    userInfo,
    isLoggedIn,
    isAdmin,
    isSeller,
    setUserInfo,
    updateUserInfo,
    logout,
  }
})
