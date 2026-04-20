import { mockRequest } from '@/utils/request'
import type { User, LoginResult } from '@/types/user'

const MOCK_USER: User = {
  id: 'u1',
  openid: 'wx_openid_001',
  nickname: '校园小能手',
  avatar: 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0',
  phone: '13800138000',
  role: 'buyer',
  createdAt: '2026-04-01T10:00:00Z',
}

export function wxLogin(code: string): Promise<LoginResult> {
  return mockRequest({
    token: 'mock_token_' + Date.now(),
    user: MOCK_USER,
  })
}

export function updateProfile(data: Partial<User>): Promise<User> {
  return mockRequest({ ...MOCK_USER, ...data })
}

export function getUsers(): Promise<any[]> {
  return mockRequest([
    { id: 'u1', nickname: '校园小能手', role: 'buyer', phone: '13800138000', createdAt: '2026-04-01' },
    { id: 'u2', nickname: '买家小王', role: 'seller', phone: '13900139000', createdAt: '2026-04-05' },
    { id: 'u3', nickname: '管理员', role: 'admin', phone: '13700137000', createdAt: '2026-03-20' },
  ])
}

export function updatePassword(oldPwd: string, newPwd: string): Promise<{ success: boolean }> {
  return mockRequest({ success: true })
}
