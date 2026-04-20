export type UserRole = 'buyer' | 'seller' | 'admin'

export interface User {
  id: string
  openid: string
  nickname: string
  avatar: string
  phone?: string
  role: UserRole
  createdAt: string
}

export interface LoginResult {
  token: string
  user: User
}
