import { TOKEN_KEY } from './constants'

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: any
  header?: Record<string, string>
  noAuth?: boolean
}

interface ApiResponse<T = any> {
  code: number
  data: T
  message: string
}

export function request<T = any>(options: RequestOptions): Promise<T> {
  return new Promise((resolve, reject) => {
    const header: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.header,
    }

    if (!options.noAuth) {
      const token = uni.getStorageSync(TOKEN_KEY)
      if (token) {
        header['Authorization'] = `Bearer ${token}`
      }
    }

    uni.request({
      url: options.url,
      method: options.method || 'GET',
      data: options.data,
      header,
      success: (res) => {
        const data = res.data as ApiResponse<T>
        if (res.statusCode >= 200 && res.statusCode < 300) {
          if (data.code === 200 || data.code === 0) {
            resolve(data.data)
          } else if (data.code === 401) {
            uni.removeStorageSync(TOKEN_KEY)
            uni.showToast({ title: '登录已过期', icon: 'none' })
            setTimeout(() => {
              uni.navigateTo({ url: '/pages/login/login' })
            }, 1500)
            reject(new Error(data.message || '登录已过期'))
          } else {
            uni.showToast({ title: data.message || '请求失败', icon: 'none' })
            reject(new Error(data.message))
          }
        } else {
          uni.showToast({ title: '网络错误', icon: 'none' })
          reject(new Error('网络错误'))
        }
      },
      fail: (err) => {
        uni.showToast({ title: '网络请求失败', icon: 'none' })
        reject(err)
      },
    })
  })
}

export function mockRequest<T = any>(mockData: T, delay = 300): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(mockData), delay)
  })
}
