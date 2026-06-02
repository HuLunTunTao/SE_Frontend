import { categoryOptions } from '@/constants/options';
import {
  mockAdminProfile,
  mockItems,
  mockNotifications,
  mockOrders,
  mockPunishments,
  mockUsers,
  toAdminOverview,
  toAdminUserDetail,
  toItemSummary,
  toOrderSummary,
  updateItemReviewStatus,
} from '@/mock/database';
import type { ApiResponse, PagedList, Result } from '@/types/api';
import type {
  AdminItemSummary,
  AdminOrderSummary,
  AdminPunishment,
  AdminSession,
  AdminUserDetail,
  AdminUserSummary,
  AuthSession,
  BuyerOrderAction,
  ItemDetail,
  ItemFilter,
  ItemForm,
  ItemId,
  ItemSummary,
  NotificationItem,
  OperationLog,
  OrderDetail,
  OrderId,
  OrderSummary,
  PasswordLoginPayload,
  SellerOrderAction,
  SmsLoginPayload,
  UserProfile,
  UserStatus,
} from '@/types/models';
import { buildRequestId, toUnixTimestamp } from '@/utils/format';

const delay = async (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 120);
  });

const buildResponse = <T>(data: T, message = 'ok'): ApiResponse<T> => ({
  code: 200,
  message,
  data,
  request_id: buildRequestId(),
});

const paginate = <T>(list: T[], page = 1, pageSize = 20): PagedList<T> => ({
  list: list.slice((page - 1) * pageSize, page * pageSize),
  pagination: {
    page,
    page_size: pageSize,
    total: list.length,
    total_pages: Math.max(1, Math.ceil(list.length / pageSize)),
  },
});

const matchFilter = (item: ItemDetail, filter: ItemFilter): boolean => {
  const keywordMatched =
    filter.keyword.length === 0 ||
    item.name.includes(filter.keyword) ||
    item.description.includes(filter.keyword);
  const categoryMatched = filter.category.length === 0 || item.category === filter.category;
  const statusMatched = filter.status === 'all' || item.status === filter.status;
  const minPriceMatched = filter.minPrice === null || item.price >= filter.minPrice;
  const maxPriceMatched = filter.maxPrice === null || item.price <= filter.maxPrice;
  return keywordMatched && categoryMatched && statusMatched && minPriceMatched && maxPriceMatched;
};

const sortItems = (list: ItemSummary[], sortBy: ItemFilter['sortBy']): ItemSummary[] => {
  const sortedList = [...list];
  if (sortBy === 'latest') {
    sortedList.sort((left, right) => right.created_at - left.created_at);
    return sortedList;
  }
  if (sortBy === 'price_asc') {
    sortedList.sort((left, right) => left.price - right.price);
    return sortedList;
  }
  sortedList.sort((left, right) => right.price - left.price);
  return sortedList;
};

const getCurrentUser = (): UserProfile => mockUsers[0];

export const authApi = {
  async loginWithWechat(code: string): Promise<ApiResponse<AuthSession>> {
    await delay();
    const activeUser = code === 'seller' ? mockUsers[1] : mockUsers[0];
    return buildResponse(
      {
        jwt: `jwt_${activeUser.user_id}`,
        expires_in: 7200,
        user: activeUser,
      },
      '登录成功',
    );
  },
  async loginWithPassword(payload: PasswordLoginPayload): Promise<ApiResponse<AuthSession>> {
    await delay();
    const activeUser = mockUsers[0];
    return buildResponse(
      {
        jwt: `jwt_phone_${payload.phone}_${activeUser.user_id}`,
        expires_in: 7200,
        user: activeUser,
      },
      '登录成功',
    );
  },
  async sendSmsCode(phone: string): Promise<ApiResponse<{ expires_in: number }>> {
    await delay();
    return buildResponse(
      {
        expires_in: 60,
      },
      `验证码已发送至 ${phone}`,
    );
  },
  async loginWithSms(payload: SmsLoginPayload): Promise<ApiResponse<AuthSession>> {
    await delay();
    const activeUser = mockUsers[0];
    return buildResponse(
      {
        jwt: `jwt_sms_${payload.phone}_${payload.code}_${activeUser.user_id}`,
        expires_in: 7200,
        user: activeUser,
      },
      '登录成功',
    );
  },
  async getProfile(): Promise<ApiResponse<UserProfile>> {
    await delay();
    return buildResponse(getCurrentUser());
  },
  async updateProfile(payload: {
    nickname: string;
    contact: string;
  }): Promise<ApiResponse<UserProfile>> {
    await delay();
    const target = getCurrentUser();
    target.nickname = payload.nickname;
    target.contact = payload.contact;
    return buildResponse(target, '资料已更新');
  },
};

export const notificationApi = {
  async getNotifications(): Promise<ApiResponse<PagedList<NotificationItem>>> {
    await delay();
    const list = [...mockNotifications].sort((left, right) => right.created_at - left.created_at);
    return buildResponse(paginate(list));
  },
  async clearNotifications(): Promise<ApiResponse<{ cleared: boolean }>> {
    await delay();
    mockNotifications.splice(0, mockNotifications.length);
    return buildResponse({ cleared: true }, '通知已清空');
  },
};

export const itemApi = {
  async getCategories(): Promise<ApiResponse<string[]>> {
    await delay();
    return buildResponse(categoryOptions);
  },
  async getItems(filter: ItemFilter): Promise<ApiResponse<PagedList<ItemSummary>>> {
    await delay();
    const filtered = mockItems
      .filter((item) => matchFilter(item, filter))
      .filter((item) => item.review_status === 'approved' || item.status !== 'on_sale')
      .map(toItemSummary);
    return buildResponse(paginate(sortItems(filtered, filter.sortBy)));
  },
  async getItemDetail(itemId: ItemId): Promise<ApiResponse<ItemDetail>> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId) ?? mockItems[0];
    return buildResponse(target);
  },
  async getSellerItems(): Promise<ApiResponse<PagedList<ItemSummary>>> {
    await delay();
    const currentUser = getCurrentUser();
    const list = mockItems
      .filter((item) => item.seller_id === currentUser.user_id)
      .map(toItemSummary);
    return buildResponse(paginate(list));
  },
  async saveItem(form: ItemForm): Promise<ApiResponse<ItemDetail>> {
    await delay();
    const currentUser = getCurrentUser();
    const now = toUnixTimestamp();
    const existing = form.item_id ? mockItems.find((item) => item.item_id === form.item_id) : null;
    if (existing) {
      existing.name = form.name;
      existing.category = form.category;
      existing.condition = form.condition;
      existing.price = form.price;
      existing.description = form.description;
      existing.images = form.images;
      existing.cover = form.images[0] ?? existing.cover;
      existing.delivery_method = form.delivery_method;
      existing.shipping_fee_type = form.shipping_fee_type;
      existing.location = form.location;
      existing.latitude = form.latitude;
      existing.longitude = form.longitude;
      existing.address_detail = form.address_detail;
      return buildResponse(existing, '商品已更新');
    }
    const created: ItemDetail = {
      item_id: `item_${mockItems.length + 1}` as ItemId,
      seller_id: currentUser.user_id,
      seller_name: currentUser.nickname,
      name: form.name,
      category: form.category,
      condition: form.condition,
      price: form.price,
      description: form.description,
      images: form.images,
      cover: form.images[0] ?? 'https://dummyimage.com/600x400/cfd9df/ffffff.png&text=ITEM',
      status: 'on_sale',
      review_status: 'pending_review',
      created_at: now,
      contact: currentUser.contact,
      delivery_method: form.delivery_method,
      shipping_fee_type: form.shipping_fee_type,
      location: form.location,
      latitude: form.latitude,
      longitude: form.longitude,
      address_detail: form.address_detail,
    };
    mockItems.unshift(created);
    return buildResponse(created, '商品已发布');
  },
  async offShelf(itemId: ItemId): Promise<ApiResponse<{ item_id: ItemId }>> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (target) {
      target.status = 'off_shelf';
    }
    return buildResponse({ item_id: itemId }, '商品已下架');
  },
  async report(
    itemId: ItemId,
    _reason: string,
  ): Promise<ApiResponse<{ report_id: number; item_id: number; status: string; created_at: number }>> {
    void _reason;
    await delay();
    return buildResponse(
      {
        report_id: Date.now(),
        item_id: Number(String(itemId).replace('item_', '')),
        status: 'pending',
        created_at: toUnixTimestamp(),
      },
      '举报已提交',
    );
  },
};

export const orderApi = {
  async createOrder(itemId: ItemId): Promise<ApiResponse<OrderDetail>> {
    await delay();
    const currentUser = getCurrentUser();
    const item = mockItems.find((entry) => entry.item_id === itemId) ?? mockItems[0];
    const now = toUnixTimestamp();
    const created: OrderDetail = {
      order_id: `order_${mockOrders.length + 1}` as OrderId,
      item_id: item.item_id,
      item_name: item.name,
      buyer_id: currentUser.user_id,
      buyer_name: currentUser.nickname,
      seller_id: item.seller_id,
      seller_name: item.seller_name,
      role: 'buyer',
      status: 'pending',
      price: item.price,
      created_at: now,
      updated_at: now,
      item_cover: item.cover,
      item_category: item.category,
      contact: item.contact,
      paid_at: null,
      refunded_at: null,
    };
    mockOrders.unshift(created);
    return buildResponse(created, '下单成功');
  },
  async pay(orderId: OrderId): Promise<ApiResponse<OrderDetail>> {
    await delay();
    const target = mockOrders.find((order) => order.order_id === orderId);
    if (!target) {
      throw new Error('订单不存在');
    }
    if (target.paid_at) {
      throw new Error('订单已支付');
    }
    target.paid_at = toUnixTimestamp();
    target.updated_at = toUnixTimestamp();
    return buildResponse(target, '支付成功');
  },
  async getOrders(role: 'buyer' | 'seller'): Promise<ApiResponse<PagedList<OrderSummary>>> {
    await delay();
    const currentUser = getCurrentUser();
    const list = mockOrders
      .filter((order) =>
        role === 'buyer'
          ? order.buyer_id === currentUser.user_id
          : order.seller_id === currentUser.user_id,
      )
      .map((order) => toOrderSummary(order, role));
    return buildResponse(paginate(list));
  },
  async getOrderDetail(orderId: OrderId): Promise<ApiResponse<OrderDetail>> {
    await delay();
    const target = mockOrders.find((order) => order.order_id === orderId) ?? mockOrders[0];
    return buildResponse(target);
  },
  async sellerAction(
    orderId: OrderId,
    action: SellerOrderAction,
  ): Promise<Result<ApiResponse<OrderDetail>>> {
    await delay();
    const target = mockOrders.find((order) => order.order_id === orderId);
    if (!target) {
      return [new Error('订单不存在'), null];
    }
    const item = mockItems.find((entry) => entry.item_id === target.item_id);
    if (!item) {
      return [new Error('商品不存在'), null];
    }
    target.updated_at = toUnixTimestamp();
    if (action === 'confirm') {
      if (!target.paid_at) {
        return [new Error('订单尚未支付'), null];
      }
      target.status = 'trading';
      item.status = 'trading';
      return [null, buildResponse(target, '卖家已确认')];
    }
    target.status = 'closed';
    if (target.paid_at) {
      target.refunded_at = toUnixTimestamp();
    }
    item.status = 'on_sale';
    return [null, buildResponse(target, '订单已取消')];
  },
  async buyerAction(
    orderId: OrderId,
    action: BuyerOrderAction,
  ): Promise<Result<ApiResponse<OrderDetail>>> {
    await delay();
    const target = mockOrders.find((order) => order.order_id === orderId);
    if (!target) {
      return [new Error('订单不存在'), null];
    }
    const item = mockItems.find((entry) => entry.item_id === target.item_id);
    if (!item) {
      return [new Error('商品不存在'), null];
    }
    target.updated_at = toUnixTimestamp();
    if (action === 'complete') {
      target.status = 'completed';
      item.status = 'sold';
    }
    return [null, buildResponse(target, '交易已完成')];
  },
};

export const adminApi = {
  async login(username: string, password: string): Promise<ApiResponse<AdminSession>> {
    await delay();
    return buildResponse(
      {
        jwt: `admin_${username}_${password}`,
        expires_in: 7200,
        profile: mockAdminProfile,
      },
      '登录成功',
    );
  },
  async getOverview(): Promise<ApiResponse<ReturnType<typeof toAdminOverview>>> {
    await delay();
    return buildResponse(toAdminOverview());
  },
  async getUsers(): Promise<ApiResponse<PagedList<AdminUserSummary>>> {
    await delay();
    const list = mockUsers.map((user) => ({
      user_id: user.user_id,
      username: user.nickname,
      status: user.status,
      created_at: user.created_at,
    }));
    return buildResponse(paginate(list));
  },
  async getUserDetail(userId: string): Promise<ApiResponse<AdminUserDetail>> {
    await delay();
    const target = mockUsers.find((user) => user.user_id === userId) ?? mockUsers[0];
    return buildResponse(toAdminUserDetail(target));
  },
  async setUserStatus(userId: string, status: UserStatus): Promise<ApiResponse<AdminUserDetail>> {
    await delay();
    const target = mockUsers.find((user) => user.user_id === userId) ?? mockUsers[0];
    target.status = status;
    return buildResponse(
      toAdminUserDetail(target),
      status === 'banned' ? '用户已封禁' : '用户已解封',
    );
  },
  async getPunishments(userId: string): Promise<ApiResponse<PagedList<AdminPunishment>>> {
    await delay();
    const list = mockPunishments[userId] ?? [];
    return buildResponse(paginate(list));
  },
  async getItems(): Promise<ApiResponse<PagedList<AdminItemSummary>>> {
    await delay();
    const list = mockItems.map((item) => ({
      item_id: item.item_id,
      name: item.name,
      status: item.status,
      review_status: item.review_status,
      category: item.category,
      price: item.price,
      created_at: item.created_at,
    }));
    return buildResponse(paginate(list));
  },
  async reviewItem(
    itemId: ItemId,
    action: 'approve' | 'reject',
  ): Promise<ApiResponse<{ item_id: ItemId }>> {
    await delay();
    updateItemReviewStatus(itemId, action === 'approve' ? 'approved' : 'rejected');
    return buildResponse({ item_id: itemId }, '审核已提交');
  },
  async offShelfItem(itemId: ItemId): Promise<ApiResponse<{ item_id: ItemId }>> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (target) {
      target.status = 'off_shelf';
    }
    return buildResponse({ item_id: itemId }, '商品已下架');
  },
  async restoreItem(itemId: ItemId): Promise<ApiResponse<{ item_id: ItemId }>> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (target && target.review_status !== 'rejected') {
      target.status = 'on_sale';
    }
    return buildResponse({ item_id: itemId }, '商品已恢复');
  },
  async getOrders(): Promise<ApiResponse<PagedList<AdminOrderSummary>>> {
    await delay();
    const list = mockOrders.map((order) => ({
      order_id: order.order_id,
      item_id: order.item_id,
      item_name: order.item_name,
      status: order.status,
      price: order.price,
      created_at: order.created_at,
    }));
    return buildResponse(paginate(list));
  },
  async closeOrder(orderId: OrderId): Promise<ApiResponse<{ order_id: OrderId }>> {
    await delay();
    const target = mockOrders.find((order) => order.order_id === orderId);
    if (target) {
      target.status = 'closed';
    }
    const item = mockItems.find((entry) => entry.item_id === target?.item_id);
    if (item) {
      item.status = 'on_sale';
    }
    return buildResponse({ order_id: orderId }, '订单已关闭');
  },
  async getOperationLogs(params?: {
    action?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<OperationLog>>> {
    await delay();
    const logs: OperationLog[] = [
      {
        log_id: 1,
        admin_id: 1,
        admin_username: 'admin',
        action: 'user_ban',
        target_type: 'user',
        target_id: 3,
        created_at: toUnixTimestamp() - 86400,
      },
      {
        log_id: 2,
        admin_id: 1,
        admin_username: 'admin',
        action: 'item_off_shelf',
        target_type: 'item',
        target_id: 3,
        created_at: toUnixTimestamp() - 43200,
      },
    ];
    const filtered = params?.action
      ? logs.filter((log) => log.action === params.action)
      : logs;
    return buildResponse(paginate(filtered, params?.page, params?.page_size));
  },
};
