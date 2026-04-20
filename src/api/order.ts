import { mockRequest } from '@/utils/request'
import type { Order } from '@/types/order'

const MOCK_ORDERS: Order[] = [
  {
    id: 'o1',
    goodsId: 'g1',
    goodsTitle: 'iPhone 15 Pro',
    goodsImage: 'https://picsum.photos/400/400?random=1',
    goodsPrice: 5200,
    buyerId: 'u2',
    buyerName: '买家小王',
    buyerAvatar: '',
    sellerId: 'u1',
    sellerName: '校园小能手',
    sellerAvatar: '',
    status: 'pending',
    remark: '可以刀吗？',
    createdAt: '2026-04-17T10:00:00Z',
    updatedAt: '2026-04-17T10:00:00Z',
  },
]

export function getBuyerOrders(): Promise<Order[]> {
  return mockRequest(MOCK_ORDERS.filter((o) => o.buyerId === 'u1'))
}

export function getSellerOrders(): Promise<Order[]> {
  return mockRequest(MOCK_ORDERS.filter((o) => o.sellerId === 'u1'))
}

export function createOrder(goodsId: string, remark?: string): Promise<Order> {
  const order: Order = {
    id: 'o' + Date.now(),
    goodsId,
    goodsTitle: '商品标题',
    goodsImage: '',
    goodsPrice: 0,
    buyerId: 'u1',
    buyerName: '校园小能手',
    buyerAvatar: '',
    sellerId: 'u2',
    sellerName: '卖家',
    sellerAvatar: '',
    status: 'pending',
    remark,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  return mockRequest(order)
}

export function updateOrderStatus(orderId: string, status: Order['status']): Promise<Order> {
  const order = MOCK_ORDERS.find((o) => o.id === orderId)
  if (!order) return Promise.reject(new Error('订单不存在'))
  return mockRequest({ ...order, status, updatedAt: new Date().toISOString() })
}
