import type { ItemFilter, ItemStatus, OrderStatus, TradeLocation } from '@/types/models';

export const categoryOptions: string[] = ['教材', '数码', '日用', '服饰', '运动', '其他'];

export const tradeLocationOptions: { label: string; value: TradeLocation }[] = [
  { label: '东校区', value: 'east_campus' },
  { label: '西校区', value: 'west_campus' },
  { label: '线上', value: 'online' },
  { label: '培黎', value: 'peili' },
  { label: '烟台', value: 'yantai' },
  { label: '三亚', value: 'sanya' },
  { label: '其他', value: 'other' },
];

export const tradeLocationLabelMap: Record<TradeLocation, string> = {
  east_campus: '东校区',
  west_campus: '西校区',
  online: '线上',
  peili: '培黎',
  yantai: '烟台',
  sanya: '三亚',
  other: '其他',
};

export const itemStatusLabelMap: Record<ItemStatus, string> = {
  pending_review: '待审核',
  on_sale: '在售',
  reserved: '已锁定',
  trading: '交易中',
  sold: '已售出',
  off_shelf: '已下架',
  rejected: '审核拒绝',
};

export const orderStatusLabelMap: Record<OrderStatus, string> = {
  pending_payment: '待付款',
  escrowed: '已托管',
  shipped: '待确认收货',
  disputed: '争议中',
  completed: '已完成',
  cancelled: '已取消',
  refunded: '已退款',
  closed: '已关闭',
};

export const defaultItemFilter: ItemFilter = {
  keyword: '',
  category: '',
  minPrice: null,
  maxPrice: null,
  sortBy: 'latest',
  status: 'all',
  tradeLocations: [],
};
