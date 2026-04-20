import { mockRequest } from '@/utils/request'
import type { Goods, GoodsQuery } from '@/types/goods'

const MOCK_GOODS: Goods[] = Array.from({ length: 12 }).map((_, i) => ({
  id: `g${i + 1}`,
  title: ['iPhone 15 Pro', '考研数学复习全书', '捷安特山地车', '耐克篮球鞋', '罗技机械键盘', '宜家台灯', 'Switch 游戏机', 'AirPods Pro', '高等数学教材', '羽毛球拍', '宿舍小冰箱', '吉他'][i],
  description: '商品描述信息，成色很好，支持校内面交。',
  price: [5200, 35, 800, 450, 280, 45, 1800, 1200, 20, 150, 200, 500][i],
  originalPrice: [7999, 68, 1500, 899, 450, 89, 2300, 1899, 45, 300, 400, 800][i],
  images: ['https://picsum.photos/400/400?random=' + i],
  category: ['digital', 'books', 'transport', 'clothing', 'digital', 'daily', 'digital', 'digital', 'books', 'sports', 'daily', 'others'][i] as any,
  condition: ['like_new', 'well_used', 'lightly_used', 'brand_new', 'like_new', 'brand_new', 'lightly_used', 'like_new', 'well_used', 'lightly_used', 'like_new', 'well_used'][i] as any,
  sellerId: 'u1',
  sellerName: ['张三', '李四', '王五', '赵六', '张三', '李四', '王五', '赵六', '张三', '李四', '王五', '赵六'][i],
  sellerAvatar: 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0',
  status: 'on_sale',
  viewCount: Math.floor(Math.random() * 500) + 10,
  createdAt: new Date(Date.now() - Math.random() * 7 * 86400000).toISOString(),
  updatedAt: new Date().toISOString(),
}))

export function getGoodsList(query: GoodsQuery): Promise<{ list: Goods[]; total: number }> {
  let list = [...MOCK_GOODS]
  if (query.category && query.category !== 'all') {
    list = list.filter((g) => g.category === query.category)
  }
  if (query.keyword) {
    list = list.filter((g) => g.title.includes(query.keyword ?? ''))
  }
  if (query.minPrice !== undefined) {
    list = list.filter((g) => g.price >= query.minPrice!)
  }
  if (query.maxPrice !== undefined) {
    list = list.filter((g) => g.price <= query.maxPrice!)
  }
  if (query.sort === 'price_asc') {
    list.sort((a, b) => a.price - b.price)
  } else if (query.sort === 'price_desc') {
    list.sort((a, b) => b.price - a.price)
  } else if (query.sort === 'hot') {
    list.sort((a, b) => b.viewCount - a.viewCount)
  } else {
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }
  const page = query.page || 1
  const pageSize = query.pageSize || 10
  const start = (page - 1) * pageSize
  return mockRequest({ list: list.slice(start, start + pageSize), total: list.length })
}

export function getGoodsDetail(id: string): Promise<Goods> {
  const goods = MOCK_GOODS.find((g) => g.id === id)
  if (!goods) return Promise.reject(new Error('商品不存在'))
  return mockRequest(goods)
}

export function createGoods(data: Partial<Goods>): Promise<Goods> {
  const goods: Goods = {
    id: 'g' + Date.now(),
    title: data.title || '',
    description: data.description || '',
    price: data.price || 0,
    originalPrice: data.originalPrice,
    images: data.images || [],
    category: data.category || 'others',
    condition: data.condition || 'lightly_used',
    sellerId: 'u1',
    sellerName: '校园小能手',
    sellerAvatar: '',
    status: 'on_sale',
    viewCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  return mockRequest(goods)
}

export function getMyGoods(): Promise<Goods[]> {
  return mockRequest(MOCK_GOODS.filter((g) => g.sellerId === 'u1'))
}

export function updateGoods(id: string, data: Partial<Goods>): Promise<Goods> {
  const goods = MOCK_GOODS.find((g) => g.id === id)
  if (!goods) return Promise.reject(new Error('商品不存在'))
  return mockRequest({ ...goods, ...data, updatedAt: new Date().toISOString() })
}

export function updateGoodsStatus(id: string, status: Goods['status']): Promise<Goods> {
  const goods = MOCK_GOODS.find((g) => g.id === id)
  if (!goods) return Promise.reject(new Error('商品不存在'))
  return mockRequest({ ...goods, status, updatedAt: new Date().toISOString() })
}

export function deleteGoods(id: string): Promise<{ success: boolean }> {
  return mockRequest({ success: true })
}
