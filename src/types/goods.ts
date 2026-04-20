export type GoodsStatus = 'on_sale' | 'sold' | 'off_shelf'
export type GoodsCondition = 'brand_new' | 'like_new' | 'lightly_used' | 'well_used' | 'heavily_used'

export interface Goods {
  id: string
  title: string
  description: string
  price: number
  originalPrice?: number
  images: string[]
  category: string
  condition: GoodsCondition
  sellerId: string
  sellerName: string
  sellerAvatar: string
  status: GoodsStatus
  viewCount: number
  createdAt: string
  updatedAt: string
}

export interface GoodsQuery {
  keyword?: string
  category?: string
  minPrice?: number
  maxPrice?: number
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'hot'
  page?: number
  pageSize?: number
}
