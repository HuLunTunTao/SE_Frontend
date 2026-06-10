import type {
  AdminId,
  AdminOverview,
  AdminProfile,
  AdminPunishment,
  AdminUserDetail,
  ItemDetail,
  ItemId,
  ItemSummary,
  OrderDetail,
  OrderId,
  OrderSummary,
  ReviewStatus,
  UserId,
  UserProfile,
} from '@/types/models';
import { toUnixTimestamp } from '@/utils/format';

const now = toUnixTimestamp();

const user1Id = 'user_1' as UserId;
const user2Id = 'user_2' as UserId;
const user3Id = 'user_3' as UserId;

export const mockUsers: UserProfile[] = [
  {
    user_id: user1Id,
    open_id: 'wx_open_buyer',
    nickname: '林同学',
    avatar: 'https://dummyimage.com/120x120/8ec5fc/ffffff.png&text=%E6%9E%97',
    contact: 'wx-lin001',
    roles: ['buyer', 'seller'],
    auth_role: 'user',
    status: 'active',
    created_at: now - 86400 * 30,
  },
  {
    user_id: user2Id,
    open_id: 'wx_open_seller',
    nickname: '周同学',
    avatar: 'https://dummyimage.com/120x120/f6d365/ffffff.png&text=%E5%91%A8',
    contact: 'wx-zhou008',
    roles: ['buyer', 'seller'],
    auth_role: 'user',
    status: 'active',
    created_at: now - 86400 * 60,
  },
  {
    user_id: user3Id,
    open_id: 'wx_open_banned',
    nickname: '王同学',
    avatar: 'https://dummyimage.com/120x120/f093fb/ffffff.png&text=%E7%8E%8B',
    contact: 'wx-wang002',
    roles: ['buyer'],
    auth_role: 'user',
    status: 'banned',
    created_at: now - 86400 * 90,
  },
];

export const mockItems: ItemDetail[] = [
  {
    item_id: 'item_1' as ItemId,
    seller_id: user2Id,
    seller_name: '周同学',
    name: '数据库系统概论教材',
    category: '教材',
    condition: '9成新',
    price: 35,
    trade_locations: ['east_campus'],
    cover: 'https://dummyimage.com/600x400/d9afd9/ffffff.png&text=%E6%95%99%E6%9D%90',
    status: 'on_sale',
    review_status: 'approved',
    created_at: now - 3600 * 20,
    description: '课程教材，无笔记，适合数据库课程复习。',
    images: ['https://dummyimage.com/600x400/d9afd9/ffffff.png&text=%E6%95%99%E6%9D%90'],
    contact: 'wx-zhou008',
    delivery_method: 'self_pickup',
    shipping_fee_type: 'no_shipping',
    location: '东区图书馆',
    latitude: 31.2304,
    longitude: 121.4737,
    address_detail: '图书馆一楼自习区门口',
  },
  {
    item_id: 'item_2' as ItemId,
    seller_id: user1Id,
    seller_name: '林同学',
    name: '小米蓝牙耳机',
    category: '数码',
    condition: '8成新',
    price: 59,
    trade_locations: ['west_campus', 'online'],
    cover: 'https://dummyimage.com/600x400/84fab0/ffffff.png&text=%E8%80%B3%E6%9C%BA',
    status: 'reserved',
    review_status: 'approved',
    created_at: now - 3600 * 42,
    description: '音质正常，配件齐全，支持当面试听。',
    images: ['https://dummyimage.com/600x400/84fab0/ffffff.png&text=%E8%80%B3%E6%9C%BA'],
    contact: 'wx-lin001',
    delivery_method: 'mail',
    shipping_fee_type: 'free_shipping',
    location: '学生公寓 3 号楼',
    latitude: 31.2312,
    longitude: 121.4744,
    address_detail: '宿舍楼下快递柜旁',
  },
  {
    item_id: 'item_3' as ItemId,
    seller_id: user2Id,
    seller_name: '周同学',
    name: '羽毛球拍双支装',
    category: '运动',
    condition: '95新',
    price: 88,
    trade_locations: ['west_campus'],
    cover: 'https://dummyimage.com/600x400/a1c4fd/ffffff.png&text=%E7%90%83%E6%8B%8D',
    status: 'off_shelf',
    review_status: 'rejected',
    created_at: now - 3600 * 70,
    description: '成色很新，附赠收纳袋。',
    images: ['https://dummyimage.com/600x400/a1c4fd/ffffff.png&text=%E7%90%83%E6%8B%8D'],
    contact: 'wx-zhou008',
    delivery_method: 'mail',
    shipping_fee_type: 'paid_shipping',
    location: '西区体育馆',
    latitude: 31.2291,
    longitude: 121.4718,
    address_detail: '体育馆正门',
  },
  {
    item_id: 'item_4' as ItemId,
    seller_id: user2Id,
    seller_name: '周同学',
    name: '已售出商品示例',
    category: '日用',
    condition: '7成新',
    price: 12,
    trade_locations: ['east_campus'],
    cover: 'https://dummyimage.com/600x400/ccc/ffffff.png&text=%E5%B7%B2%E5%94%AE',
    status: 'sold',
    review_status: 'approved',
    created_at: now - 3600 * 100,
    description: '已售出，仅用于状态展示。',
    images: ['https://dummyimage.com/600x400/ccc/ffffff.png&text=%E5%B7%B2%E5%94%AE'],
    contact: 'wx-zhou008',
    delivery_method: 'self_pickup',
    shipping_fee_type: 'no_shipping',
    location: '东区食堂',
    latitude: 31.2304,
    longitude: 121.4737,
    address_detail: '食堂门口',
  },
];

export const mockOrders: OrderDetail[] = [
  {
    order_id: 'order_1' as OrderId,
    item_id: 'item_2' as ItemId,
    item_name: '小米蓝牙耳机',
    buyer_id: user2Id,
    buyer_name: '周同学',
    seller_id: user1Id,
    seller_name: '林同学',
    role: 'buyer',
    status: 'pending_payment',
    price: 59,
    created_at: now - 3600 * 6,
    updated_at: now - 1800,
    item_cover: 'https://dummyimage.com/600x400/84fab0/ffffff.png&text=%E8%80%B3%E6%9C%BA',
    item_category: '数码',
    contact: 'wx-lin001',
  },
];

export const mockAdminProfile: AdminProfile = {
  admin_id: 'admin_1' as AdminId,
  username: 'admin',
  created_at: now - 86400 * 365,
  last_login_at: now - 600,
};

export const mockWallets: Record<
  string,
  { available_balance: number; frozen_balance: number; status: string }
> = {
  [user1Id]: { available_balance: 1000, frozen_balance: 0, status: 'active' },
  [user2Id]: { available_balance: 1000, frozen_balance: 0, status: 'active' },
  [user3Id]: { available_balance: 0, frozen_balance: 0, status: 'frozen' },
};

export const mockPunishments: Record<string, AdminPunishment[]> = {
  [user3Id]: [
    {
      punishment_id: 'punish_1',
      reason: '发布违规内容',
      duration: 7,
      created_at: now - 86400 * 4,
    },
  ],
};

export const toItemSummary = (item: ItemDetail): ItemSummary => ({
  item_id: item.item_id,
  seller_id: item.seller_id,
  seller_name: item.seller_name,
  name: item.name,
  category: item.category,
  condition: item.condition,
  price: item.price,
  trade_locations: item.trade_locations,
  cover: item.cover,
  status: item.status,
  review_status: item.review_status,
  created_at: item.created_at,
});

export const toOrderSummary = (order: OrderDetail, role: 'buyer' | 'seller'): OrderSummary => ({
  order_id: order.order_id,
  item_id: order.item_id,
  item_name: order.item_name,
  buyer_id: order.buyer_id,
  buyer_name: order.buyer_name,
  seller_id: order.seller_id,
  seller_name: order.seller_name,
  role,
  status: order.status,
  price: order.price,
  created_at: order.created_at,
  updated_at: order.updated_at,
});

export const toAdminUserDetail = (user: UserProfile): AdminUserDetail => {
  const userItems = mockItems.filter((item) => item.seller_id === user.user_id);
  const soldItems = userItems.filter((item) => item.status === 'sold');
  return {
    user_id: user.user_id,
    username: user.nickname,
    open_id: '',
    avatar: null,
    contact: null,
    status: user.status,
    banned_reason: user.status === 'banned' ? '发布违规内容' : null,
    banned_until: user.status === 'banned' ? now + 86400 * 3 : null,
    last_login_at: null,
    updated_at: null,
    created_at: user.created_at,
    on_sale_amount: userItems.filter((item) => item.status === 'on_sale').length,
    sold_amount: soldItems.length,
    total_sales: soldItems.reduce((sum, item) => sum + item.price, 0),
  };
};

export const toAdminOverview = (): AdminOverview => ({
  new_users: mockUsers.length,
  new_items: mockItems.length,
  completed_orders: mockOrders.filter((order) => order.status === 'completed').length,
  gmv: mockOrders.reduce((sum, order) => {
    if (order.status !== 'completed') {
      return sum;
    }
    return sum + order.price;
  }, 0),
});

export const updateItemReviewStatus = (itemId: ItemId, reviewStatus: ReviewStatus): void => {
  const target = mockItems.find((item) => item.item_id === itemId);
  if (!target) {
    return;
  }
  target.review_status = reviewStatus;
  if (reviewStatus === 'rejected') {
    target.status = 'off_shelf';
  }
};
