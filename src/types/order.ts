export type OrderStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'

export interface Order {
  id: string
  goodsId: string
  goodsTitle: string
  goodsImage: string
  goodsPrice: number
  buyerId: string
  buyerName: string
  buyerAvatar: string
  sellerId: string
  sellerName: string
  sellerAvatar: string
  status: OrderStatus
  remark?: string
  createdAt: string
  updatedAt: string
}
