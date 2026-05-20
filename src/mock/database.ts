import type {
  AdminId,
  AdminOverview,
  AdminProfile,
  AdminPunishment,
  AdminUserDetail,
  ItemDetail,
  ItemId,
  ItemSummary,
  NotificationItem,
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
    cover: 'https://dummyimage.com/600x400/84fab0/ffffff.png&text=%E8%80%B3%E6%9C%BA',
    status: 'trading',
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
    status: 'trading',
    price: 59,
    created_at: now - 3600 * 6,
    updated_at: now - 1800,
    item_cover: 'https://dummyimage.com/600x400/84fab0/ffffff.png&text=%E8%80%B3%E6%9C%BA',
    item_category: '数码',
    contact: 'wx-lin001',
  },
];

export const mockNotifications: NotificationItem[] = [
  {
    id: 'notification_1',
    type: 'order',
    title: '交易进行中',
    content: '你购买的小米蓝牙耳机已被卖家确认，请尽快联系对方线下交易。',
    related_order_id: 'order_1' as OrderId,
    related_item_id: 'item_2' as ItemId,
    created_at: now - 1800,
    status: 'unread',
  },
  {
    id: 'notification_2',
    type: 'order',
    title: '新的交易提醒',
    content: '你发布的商品收到了新的下单请求，请及时查看交易状态。',
    related_order_id: 'order_1' as OrderId,
    related_item_id: 'item_2' as ItemId,
    created_at: now - 3600 * 4,
    status: 'read',
  },
  {
    id: 'notification_3',
    type: 'system',
    title: '商品审核通过',
    content: '你最近发布的商品已通过审核，可以在推荐流中正常展示。',
    related_order_id: null,
    related_item_id: 'item_1' as ItemId,
    created_at: now - 3600 * 14,
    status: 'read',
  },
  {
    id: 'notification_4',
    type: 'system',
    title: '账号安全提醒',
    content: '请及时完善昵称和联系方式，方便买卖双方完成线下沟通。',
    related_order_id: null,
    related_item_id: null,
    created_at: now - 86400,
    status: 'unread',
  },
];

export const mockAdminProfile: AdminProfile = {
  admin_id: 'admin_1' as AdminId,
  username: 'admin',
  created_at: now - 86400 * 365,
  last_login_at: now - 600,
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
    status: user.status,
    banned_reason: user.status === 'banned' ? '发布违规内容' : null,
    banned_until: user.status === 'banned' ? now + 86400 * 3 : null,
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
