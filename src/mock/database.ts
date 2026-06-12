import type {
  AdminId,
  AdminOverview,
  AdminProfile,
  AdminPunishment,
  AdminUserDetail,
  ItemDetail,
  ItemId,
  ItemSummary,
  MyReport,
  OrderDetail,
  OrderId,
  OrderSummary,
  ReportId,
  ReviewStatus,
  UserId,
  UserProfile,
  WalletTransaction,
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
    email: 'lin@cau.edu.cn',
    email_verified: true,
    roles: ['buyer', 'seller'],
    auth_role: 'user',
    status: 'active',
    banned_reason: null,
    banned_until: null,
    created_at: now - 86400 * 30,
    last_login_at: now - 3600,
  },
  {
    user_id: user2Id,
    open_id: 'wx_open_seller',
    nickname: '周同学',
    avatar: 'https://dummyimage.com/120x120/f6d365/ffffff.png&text=%E5%91%A8',
    contact: 'wx-zhou008',
    email: 'zhou@cau.edu.cn',
    email_verified: true,
    roles: ['buyer', 'seller'],
    auth_role: 'user',
    status: 'active',
    banned_reason: null,
    banned_until: null,
    created_at: now - 86400 * 60,
    last_login_at: now - 7200,
  },
  {
    user_id: user3Id,
    open_id: 'wx_open_banned',
    nickname: '王同学',
    avatar: 'https://dummyimage.com/120x120/f093fb/ffffff.png&text=%E7%8E%8B',
    contact: 'wx-wang002',
    email: null,
    email_verified: false,
    roles: ['buyer'],
    auth_role: 'user',
    status: 'banned',
    banned_reason: '多次发布违规商品',
    banned_until: now + 86400 * 7,
    created_at: now - 86400 * 90,
    last_login_at: null,
  },
];

export const mockItems: ItemDetail[] = [
  {
    item_id: 'item_1' as ItemId,
    seller_id: user2Id,
    seller_name: '周同学',
    name: '数据库系统概论教材',
    category: '教材',
    condition: 'brand_new',
    price: '35.00',
    trade_locations: ['east_campus'],
    cover: 'https://dummyimage.com/600x400/d9afd9/ffffff.png&text=%E6%95%99%E6%9D%90',
    status: 'on_sale',
    review_status: 'approved',
    created_at: now - 3600 * 20,
    description: '课程教材，无笔记，适合数据库课程复习。',
    images: ['https://dummyimage.com/600x400/d9afd9/ffffff.png&text=%E6%95%99%E6%9D%90'],
    contact: 'wx-zhou008',
  },
  {
    item_id: 'item_2' as ItemId,
    seller_id: user1Id,
    seller_name: '林同学',
    name: '小米蓝牙耳机',
    category: '数码',
    condition: 'lightly_used',
    price: '59.00',
    trade_locations: ['west_campus', 'online'],
    cover: 'https://dummyimage.com/600x400/84fab0/ffffff.png&text=%E8%80%B3%E6%9C%BA',
    status: 'reserved',
    review_status: 'approved',
    created_at: now - 3600 * 42,
    description: '音质正常，配件齐全，支持当面试听。',
    images: ['https://dummyimage.com/600x400/84fab0/ffffff.png&text=%E8%80%B3%E6%9C%BA'],
    contact: 'wx-lin001',
  },
  {
    item_id: 'item_3' as ItemId,
    seller_id: user2Id,
    seller_name: '周同学',
    name: '羽毛球拍双支装',
    category: '运动',
    condition: 'brand_new',
    price: '88.00',
    trade_locations: ['west_campus'],
    cover: 'https://dummyimage.com/600x400/a1c4fd/ffffff.png&text=%E7%90%83%E6%8B%8D',
    status: 'off_shelf',
    review_status: 'rejected',
    created_at: now - 3600 * 70,
    description: '成色很新，附赠收纳袋。',
    images: ['https://dummyimage.com/600x400/a1c4fd/ffffff.png&text=%E7%90%83%E6%8B%8D'],
    contact: 'wx-zhou008',
  },
  {
    item_id: 'item_4' as ItemId,
    seller_id: user2Id,
    seller_name: '周同学',
    name: '已售出商品示例',
    category: '日用',
    condition: 'visibly_used',
    price: '12.00',
    trade_locations: ['east_campus'],
    cover: 'https://dummyimage.com/600x400/ccc/ffffff.png&text=%E5%B7%B2%E5%94%AE',
    status: 'sold',
    review_status: 'approved',
    created_at: now - 3600 * 100,
    description: '已售出，仅用于状态展示。',
    images: ['https://dummyimage.com/600x400/ccc/ffffff.png&text=%E5%B7%B2%E5%94%AE'],
    contact: 'wx-zhou008',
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
    price: '59.00',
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
  { available_balance: string; frozen_balance: string; status: string }
> = {
  [user1Id]: { available_balance: '1000.00', frozen_balance: '0.00', status: 'active' },
  [user2Id]: { available_balance: '1000.00', frozen_balance: '0.00', status: 'active' },
  [user3Id]: { available_balance: '0.00', frozen_balance: '0.00', status: 'frozen' },
};

export const mockWalletTransactions: Record<string, WalletTransaction[]> = {
  [user1Id]: [
    {
      id: 1,
      wallet_user_id: 1,
      order_id: null,
      type: 'admin_adjust',
      amount: '1000.00',
      balance_after: '1000.00',
      reason: '课程演示初始化模拟钱包余额',
      created_at: now - 86400 * 10,
    },
    {
      id: 2,
      wallet_user_id: 1,
      order_id: 1,
      type: 'payment_hold',
      amount: '20.00',
      balance_after: '980.00',
      reason: '订单 #1 模拟付款',
      created_at: now - 86400 * 5,
    },
    {
      id: 3,
      wallet_user_id: 1,
      order_id: 2,
      type: 'payment_hold',
      amount: '35.50',
      balance_after: '944.50',
      reason: '订单 #2 模拟付款',
      created_at: now - 86400 * 3,
    },
    {
      id: 4,
      wallet_user_id: 1,
      order_id: 2,
      type: 'refund',
      amount: '35.50',
      balance_after: '980.00',
      reason: '订单 #2 退款',
      created_at: now - 86400 * 2,
    },
    {
      id: 5,
      wallet_user_id: 1,
      order_id: 1,
      type: 'settlement',
      amount: '20.00',
      balance_after: '1000.00',
      reason: '订单 #1 确认收货结算',
      created_at: now - 3600,
    },
  ],
  [user2Id]: [
    {
      id: 101,
      wallet_user_id: 2,
      order_id: null,
      type: 'admin_adjust',
      amount: '1000.00',
      balance_after: '1000.00',
      reason: '课程演示初始化模拟钱包余额',
      created_at: now - 86400 * 10,
    },
  ],
  [user3Id]: [],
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

export const mockReports: MyReport[] = [
  {
    report_id: 'report_1' as ReportId,
    item_id: 'item_1' as ItemId,
    item_name: '数据库系统概论教材',
    reason: '该商品标价明显高于市场价，可能存在欺诈行为。',
    report_type: 'fraud',
    status: 'pending',
    created_at: now - 3600 * 2,
  },
  {
    report_id: 'report_2' as ReportId,
    item_id: 'item_3' as ItemId,
    item_name: '羽毛球拍双支装',
    reason: '该商品疑似假冒品牌产品。',
    report_type: 'counterfeit',
    status: 'accepted',
    created_at: now - 86400 * 3,
  },
  {
    report_id: 'report_3' as ReportId,
    item_id: 'item_4' as ItemId,
    item_name: '已售出商品示例',
    reason: '图片与实际不符。',
    report_type: 'other',
    status: 'rejected',
    created_at: now - 86400 * 7,
  },
];

// Disputed orders for 订单申诉 tab
export const mockDisputedOrders: OrderDetail[] = [
  {
    order_id: 'order_dispute_1' as OrderId,
    item_id: 'item_2' as ItemId,
    item_name: '小米蓝牙耳机',
    buyer_id: user2Id,
    buyer_name: '周同学',
    seller_id: user1Id,
    seller_name: '林同学',
    role: 'buyer',
    status: 'disputed',
    price: '59.00',
    created_at: now - 86400 * 2,
    updated_at: now - 86400,
    item_cover: 'https://dummyimage.com/600x400/84fab0/ffffff.png&text=%E8%80%B3%E6%9C%BA',
    item_category: '数码',
    contact: 'wx-lin001',
    dispute_reason: '商品与描述不符',
    dispute_description: '收到后发现右耳无法连接，疑似有质量问题。',
    dispute_result: null,
  },
];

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
    total_sales: soldItems.reduce((sum, item) => sum + Number(item.price), 0).toFixed(2),
  };
};

export const toAdminOverview = (): AdminOverview => ({
  new_users: mockUsers.length,
  new_items: mockItems.length,
  completed_orders: mockOrders.filter((order) => order.status === 'completed').length,
  gmv: mockOrders
    .reduce((sum, order) => {
      if (order.status !== 'completed') {
        return sum;
      }
      return sum + Number(order.price);
    }, 0)
    .toFixed(2),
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
