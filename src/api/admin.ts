import { mockRequest } from '@/utils/request'

export function getDashboardStats(): Promise<{
  userCount: number
  goodsCount: number
  orderCount: number
  todayNewGoods: number
}> {
  return mockRequest({
    userCount: 128,
    goodsCount: 356,
    orderCount: 89,
    todayNewGoods: 12,
  })
}
