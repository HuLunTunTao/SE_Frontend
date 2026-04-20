import { mockRequest } from '@/utils/request'

export function getStatistics(range: string): Promise<any> {
  const base = {
    newGoods: range === 'day' ? 12 : range === 'week' ? 78 : range === 'month' ? 312 : 356,
    soldGoods: range === 'day' ? 3 : range === 'week' ? 21 : range === 'month' ? 89 : 156,
    activeUsers: range === 'day' ? 45 : range === 'week' ? 120 : range === 'month' ? 340 : 512,
    totalViews: range === 'day' ? 1200 : range === 'week' ? 8500 : range === 'month' ? 36000 : 128000,
    topCategories: [
      { name: '数码电子', count: 128, percent: 100 },
      { name: '图书教材', count: 96, percent: 75 },
      { name: '日用百货', count: 72, percent: 56 },
      { name: '服饰鞋包', count: 48, percent: 37 },
      { name: '运动户外', count: 32, percent: 25 },
    ],
    weeklyTrend: [
      { date: '周一', count: 8, percent: 40 },
      { date: '周二', count: 12, percent: 60 },
      { date: '周三', count: 6, percent: 30 },
      { date: '周四', count: 15, percent: 75 },
      { date: '周五', count: 20, percent: 100 },
      { date: '周六', count: 10, percent: 50 },
      { date: '周日', count: 5, percent: 25 },
    ],
  }
  return mockRequest(base)
}
