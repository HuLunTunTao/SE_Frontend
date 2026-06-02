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
import type { PagedList } from '@/types/api';
import type {
  AdminItemSummary,
  AdminOrderSummary,
  AdminOverview,
  AdminProfile,
  AdminPunishment,
  AdminSession,
  AdminUserDetail,
  AdminUserSummary,
  AuthSession,
  CategoryStat,
  EmailSendCodeResponse,
  EmailVerifyResponse,
  ItemDetail,
  ItemForm,
  ItemId,
  ItemSummary,
  NotificationItem,
  OperationLog,
  OperationLogFilter,
  OrderDetail,
  OrderId,
  OrderSummary,
  ReportDetail,
  ReportFilter,
  ReportItem,
  SellerStatistics,
  TrendGranularity,
  TrendMetric,
  TrendPoint,
  UserLoginResponse,
  UserProfile,
  UserStatus,
} from '@/types/models';
import { toUnixTimestamp } from '@/utils/format';

/* ---------- helpers ---------- */

const delay = (ms = 120): Promise<void> =>
  new Promise((resolve) => { setTimeout(resolve, ms); });

const paginate = <T>(list: T[], page = 1, pageSize = 20): PagedList<T> => ({
  list: list.slice((page - 1) * pageSize, page * pageSize),
  pagination: {
    page,
    page_size: pageSize,
    total: list.length,
    total_pages: Math.max(1, Math.ceil(list.length / pageSize)),
  },
});

const getCurrentUser = (): UserProfile => mockUsers[0];

const matchItem = (
  item: ItemDetail,
  opts: { keyword?: string; category?: string; min_price?: number; max_price?: number },
): boolean => {
  const kw = (opts.keyword ?? '').trim();
  const kwMatch =
    kw.length === 0 ||
    item.name.includes(kw) ||
    item.description.includes(kw);
  const catMatch = !opts.category || item.category === opts.category;
  const minMatch = opts.min_price === undefined || item.price >= opts.min_price;
  const maxMatch = opts.max_price === undefined || item.price <= opts.max_price;
  return kwMatch && catMatch && minMatch && maxMatch;
};

const sortItems = (list: ItemSummary[], sort: string): ItemSummary[] => {
  const arr = [...list];
  if (sort === 'price_asc') {
    arr.sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    arr.sort((a, b) => b.price - a.price);
  } else {
    arr.sort((a, b) => b.created_at - a.created_at);
  }
  return arr;
};

/* ---------- userApi ---------- */

export const userApi = {
  async login(code: string): Promise<UserLoginResponse> {
    void code;
    await delay();
    const user = getCurrentUser();
    return {
      jwt: `jwt_${user.user_id}`,
      expires_in: 7200,
      user_id: user.user_id,
      role: user.roles.includes('seller') ? 'user' : 'user',
    };
  },

  async logout(): Promise<void> {
    await delay();
  },

  async getProfile(): Promise<UserProfile> {
    await delay();
    return getCurrentUser();
  },

  async updateProfile(payload: {
    nickname: string;
    avatar?: string;
    contact?: string;
  }): Promise<UserProfile> {
    await delay();
    const target = getCurrentUser();
    target.nickname = payload.nickname;
    if (payload.avatar !== undefined) target.avatar = payload.avatar;
    if (payload.contact !== undefined) target.contact = payload.contact;
    return target;
  },

  async sendEmailCode(email: string): Promise<EmailSendCodeResponse> {
    await delay();
    return { email, cooldown_seconds: 60 };
  },

  async verifyEmail(email: string, code: string): Promise<EmailVerifyResponse> {
    await delay();
    if (code.length !== 6) throw new Error('验证码错误');
    return {
      jwt: `jwt_verified_${email}`,
      user_id: getCurrentUser().user_id,
      role: 'user',
    };
  },

  async getMyStatistics(): Promise<SellerStatistics> {
    await delay();
    const currentUser = getCurrentUser();
    const userItems = mockItems.filter((item) => item.seller_id === currentUser.user_id);
    const soldItems = userItems.filter((item) => item.status === 'sold');
    return {
      on_sale_count: userItems.filter((item) => item.status === 'on_sale').length,
      completed_order_count: soldItems.length,
      total_gmv: soldItems.reduce((sum, item) => sum + item.price, 0),
      in_progress_order_count: userItems.filter((item) => item.status === 'trading').length,
    };
  },
};

/* ---------- itemApi ---------- */

export const itemApi = {
  async getItems(params: {
    category?: string;
    keyword?: string;
    min_price?: number;
    max_price?: number;
    sort?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<ItemSummary>> {
    await delay();
    const filtered = mockItems
      .filter((item) => item.status === 'on_sale' && item.review_status === 'approved')
      .filter((item) => matchItem(item, params))
      .map(toItemSummary);
    return paginate(
      sortItems(filtered, params.sort ?? 'newest'),
      params.page ?? 1,
      params.page_size ?? 20,
    );
  },

  async getDetail(itemId: ItemId): Promise<ItemDetail> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (!target) throw new Error('商品不存在');
    return target;
  },

  async publish(form: ItemForm): Promise<{ item_id: number; status: string; created_at: number }> {
    await delay();
    const currentUser = getCurrentUser();
    const now = toUnixTimestamp();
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
      delivery_method: form.delivery_method ?? 'mail',
      shipping_fee_type: form.shipping_fee_type ?? 'free_shipping',
      location: form.location,
      latitude: form.latitude,
      longitude: form.longitude,
      address_detail: form.address_detail,
    };
    mockItems.unshift(created);
    return {
      item_id: Number(String(created.item_id).replace('item_', '')),
      status: created.status,
      created_at: created.created_at,
    };
  },

  async getMyItems(params: {
    status?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<ItemSummary>> {
    await delay();
    const currentUser = getCurrentUser();
    let list = mockItems
      .filter((item) => item.seller_id === currentUser.user_id)
      .map(toItemSummary);
    if (params.status && params.status !== 'all') {
      list = list.filter((item) => item.status === params.status);
    }
    if (params.keyword) {
      const kw = params.keyword;
      list = list.filter((item) => item.name.includes(kw));
    }
    return paginate(list, params.page ?? 1, params.page_size ?? 20);
  },

  async getMyItemDetail(itemId: ItemId): Promise<ItemDetail> {
    await delay();
    const currentUser = getCurrentUser();
    const target = mockItems.find(
      (item) => item.item_id === itemId && item.seller_id === currentUser.user_id,
    );
    if (!target) throw new Error('商品不存在');
    return target;
  },

  async edit(itemId: ItemId, form: ItemForm): Promise<ItemDetail> {
    await delay();
    const existing = mockItems.find((item) => item.item_id === itemId);
    if (!existing) throw new Error('商品不存在');
    existing.name = form.name ?? existing.name;
    existing.category = form.category ?? existing.category;
    existing.condition = form.condition ?? existing.condition;
    existing.price = form.price ?? existing.price;
    existing.description = form.description ?? existing.description;
    existing.images = form.images ?? existing.images;
    existing.cover = (form.images ?? existing.images)[0] ?? existing.cover;
    existing.delivery_method = form.delivery_method ?? existing.delivery_method;
    existing.shipping_fee_type = form.shipping_fee_type ?? existing.shipping_fee_type;
    existing.location = form.location ?? existing.location;
    existing.latitude = form.latitude ?? existing.latitude;
    existing.longitude = form.longitude ?? existing.longitude;
    existing.address_detail = form.address_detail ?? existing.address_detail;
    return existing;
  },

  async offShelf(itemId: ItemId): Promise<{ item_id: ItemId; status: string }> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (!target) throw new Error('商品不存在');
    target.status = 'off_shelf';
    return { item_id: itemId, status: 'off_shelf' };
  },

  async restore(itemId: ItemId): Promise<{ item_id: ItemId; status: string }> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (!target) throw new Error('商品不存在');
    if (target.review_status !== 'rejected') {
      target.status = 'on_sale';
    }
    return { item_id: itemId, status: target.status };
  },

  async report(
    itemId: ItemId,
    reason: string,
  ): Promise<{ report_id: number; item_id: number; status: string; created_at: number }> {
    void reason;
    await delay();
    return {
      report_id: Date.now(),
      item_id: Number(String(itemId).replace('item_', '')),
      status: 'pending',
      created_at: toUnixTimestamp(),
    };
  },
};

/* ---------- orderApi ---------- */

export const orderApi = {
  async create(itemId: ItemId): Promise<OrderDetail> {
    await delay();
    const currentUser = getCurrentUser();
    const item = mockItems.find((entry) => entry.item_id === itemId);
    if (!item) throw new Error('商品不存在');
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
    return created;
  },

  async pay(orderId: OrderId): Promise<OrderDetail> {
    await delay();
    const target = mockOrders.find((o) => o.order_id === orderId);
    if (!target) throw new Error('订单不存在');
    if (target.paid_at) throw new Error('订单已支付');
    target.paid_at = toUnixTimestamp();
    target.updated_at = toUnixTimestamp();
    return target;
  },

  async getMyOrders(params: {
    role?: 'buyer' | 'seller' | 'all';
    status?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<OrderSummary>> {
    await delay();
    const currentUser = getCurrentUser();
    let list = mockOrders;
    if (params.role && params.role !== 'all') {
      list = list.filter((o) =>
        params.role === 'buyer'
          ? o.buyer_id === currentUser.user_id
          : o.seller_id === currentUser.user_id,
      );
    } else {
      list = list.filter(
        (o) => o.buyer_id === currentUser.user_id || o.seller_id === currentUser.user_id,
      );
    }
    if (params.status && params.status !== 'all') {
      list = list.filter((o) => o.status === params.status);
    }
    const summaries = list.map((o) => {
      const role: 'buyer' | 'seller' =
        o.buyer_id === currentUser.user_id ? 'buyer' : 'seller';
      return toOrderSummary(o, role);
    });
    return paginate(summaries, params.page ?? 1, params.page_size ?? 20);
  },

  async getDetail(orderId: OrderId): Promise<OrderDetail> {
    await delay();
    const target = mockOrders.find((o) => o.order_id === orderId);
    if (!target) throw new Error('订单不存在');
    return target;
  },

  async confirm(orderId: OrderId): Promise<OrderDetail> {
    await delay();
    const target = mockOrders.find((o) => o.order_id === orderId);
    if (!target) throw new Error('订单不存在');
    if (!target.paid_at) throw new Error('订单尚未支付');
    target.status = 'trading';
    target.updated_at = toUnixTimestamp();
    const item = mockItems.find((entry) => entry.item_id === target.item_id);
    if (item) item.status = 'trading';
    return target;
  },

  async cancel(orderId: OrderId): Promise<OrderDetail> {
    await delay();
    const target = mockOrders.find((o) => o.order_id === orderId);
    if (!target) throw new Error('订单不存在');
    target.status = 'closed';
    target.updated_at = toUnixTimestamp();
    if (target.paid_at) target.refunded_at = toUnixTimestamp();
    const item = mockItems.find((entry) => entry.item_id === target.item_id);
    if (item) item.status = 'on_sale';
    return target;
  },

  async complete(orderId: OrderId): Promise<OrderDetail> {
    await delay();
    const target = mockOrders.find((o) => o.order_id === orderId);
    if (!target) throw new Error('订单不存在');
    target.status = 'completed';
    target.updated_at = toUnixTimestamp();
    const item = mockItems.find((entry) => entry.item_id === target.item_id);
    if (item) item.status = 'sold';
    return target;
  },
};

/* ---------- adminApi ---------- */

export const adminApi = {
  async login(username: string, password: string): Promise<AdminSession> {
    void password;
    await delay();
    return {
      jwt: `admin_${username}`,
      expires_in: 7200,
      profile: mockAdminProfile,
    };
  },

  async logout(): Promise<void> {
    await delay();
  },

  async getProfile(): Promise<AdminProfile> {
    await delay();
    return mockAdminProfile;
  },

  async changePassword(_old: string, _new: string): Promise<void> {
    await delay();
  },

  async getOverview(_startDate?: number, _endDate?: number): Promise<AdminOverview> {
    await delay();
    return toAdminOverview();
  },

  async getTrends(_params: {
    metric: TrendMetric;
    granularity: TrendGranularity;
    start_date?: number;
    end_date?: number;
  }): Promise<TrendPoint[]> {
    await delay();
    const now = toUnixTimestamp();
    return Array.from({ length: 7 }, (_, i) => ({
      date: now - (6 - i) * 86400,
      value: Math.floor(Math.random() * 20) + 1,
    }));
  },

  async getCategoryStats(_params: {
    start_date?: number;
    end_date?: number;
    limit?: number;
  }): Promise<CategoryStat[]> {
    await delay();
    return categoryOptions.slice(0, 4).map((name) => ({
      category: name,
      count: Math.floor(Math.random() * 30) + 1,
      gmv: Math.floor(Math.random() * 2000),
    }));
  },

  async getUsers(params?: {
    status?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<AdminUserSummary>> {
    await delay();
    let list = mockUsers.map((user) => ({
      user_id: user.user_id,
      username: user.nickname,
      status: user.status,
      created_at: user.created_at,
    }));
    if (params?.status) {
      list = list.filter((u) => u.status === params.status);
    }
    if (params?.keyword) {
      const kw = params.keyword;
      list = list.filter((u) => u.username.includes(kw));
    }
    return paginate(list, params?.page ?? 1, params?.page_size ?? 20);
  },

  async getUserDetail(userId: string): Promise<AdminUserDetail> {
    await delay();
    const target = mockUsers.find((user) => user.user_id === userId);
    if (!target) throw new Error('用户不存在');
    return toAdminUserDetail(target);
  },

  async banUser(userId: string, reason: string, duration: number): Promise<AdminUserDetail> {
    void reason;
    void duration;
    await delay();
    const target = mockUsers.find((user) => user.user_id === userId);
    if (!target) throw new Error('用户不存在');
    target.status = 'banned';
    return toAdminUserDetail(target);
  },

  async unbanUser(userId: string): Promise<AdminUserDetail> {
    await delay();
    const target = mockUsers.find((user) => user.user_id === userId);
    if (!target) throw new Error('用户不存在');
    target.status = 'active';
    return toAdminUserDetail(target);
  },

  async getPunishments(
    userId: string,
    params?: { page?: number; page_size?: number },
  ): Promise<PagedList<AdminPunishment>> {
    await delay();
    const list = mockPunishments[userId] ?? [];
    return paginate(list, params?.page ?? 1, params?.page_size ?? 20);
  },

  async getUserItems(
    userId: string,
    params?: { status?: string; keyword?: string; page?: number; page_size?: number },
  ): Promise<PagedList<AdminItemSummary>> {
    await delay();
    let list = mockItems
      .filter((item) => item.seller_id === userId)
      .map((item) => ({
        item_id: item.item_id,
        name: item.name,
        status: item.status,
        review_status: item.review_status,
        category: item.category,
        price: item.price,
        created_at: item.created_at,
      }));
    if (params?.status && params.status !== 'all') {
      list = list.filter((item) => item.status === params.status);
    }
    if (params?.keyword) {
      const kw = params.keyword;
      list = list.filter((item) => item.name.includes(kw));
    }
    return paginate(list, params?.page ?? 1, params?.page_size ?? 20);
  },

  async getUserOrders(
    userId: string,
    params?: { role?: string; page?: number; page_size?: number },
  ): Promise<PagedList<AdminOrderSummary>> {
    await delay();
    const list = mockOrders
      .filter(
        (o) => o.buyer_id === userId || o.seller_id === userId,
      )
      .map((o) => ({
        order_id: o.order_id,
        item_id: o.item_id,
        item_name: o.item_name,
        status: o.status,
        price: o.price,
        created_at: o.created_at,
      }));
    return paginate(list, params?.page ?? 1, params?.page_size ?? 20);
  },

  async getItems(params?: {
    status?: string;
    category?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<AdminItemSummary>> {
    await delay();
    let list = mockItems.map((item) => ({
      item_id: item.item_id,
      name: item.name,
      status: item.status,
      review_status: item.review_status,
      category: item.category,
      price: item.price,
      created_at: item.created_at,
    }));
    if (params?.status && params.status !== 'all') {
      list = list.filter((item) =>
        params.status === 'pending_review'
          ? item.review_status === 'pending_review'
          : item.status === params.status,
      );
    }
    if (params?.category) {
      list = list.filter((item) => item.category === params.category);
    }
    if (params?.keyword) {
      const kw = params.keyword;
      list = list.filter((item) => item.name.includes(kw));
    }
    return paginate(list, params?.page ?? 1, params?.page_size ?? 20);
  },

  async getItemDetail(itemId: ItemId): Promise<AdminItemSummary> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (!target) throw new Error('商品不存在');
    return {
      item_id: target.item_id,
      name: target.name,
      status: target.status,
      review_status: target.review_status,
      category: target.category,
      price: target.price,
      created_at: target.created_at,
    };
  },

  async reviewItem(
    itemId: ItemId,
    action: 'approve' | 'reject',
    _reason?: string,
  ): Promise<void> {
    await delay();
    updateItemReviewStatus(itemId, action === 'approve' ? 'approved' : 'rejected');
  },

  async offShelfItem(itemId: ItemId): Promise<void> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (target) target.status = 'off_shelf';
  },

  async restoreItem(itemId: ItemId): Promise<void> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (target && target.review_status !== 'rejected') {
      target.status = 'on_sale';
    }
  },

  async getOrders(params?: {
    status?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<PagedList<AdminOrderSummary>> {
    await delay();
    let list = mockOrders.map((o) => ({
      order_id: o.order_id,
      item_id: o.item_id,
      item_name: o.item_name,
      status: o.status,
      price: o.price,
      created_at: o.created_at,
    }));
    if (params?.status && params.status !== 'all') {
      list = list.filter((o) => o.status === params.status);
    }
    if (params?.keyword) {
      const kw = params.keyword;
      list = list.filter((o) => o.item_name.includes(kw));
    }
    return paginate(list, params?.page ?? 1, params?.page_size ?? 20);
  },

  async getOrderDetail(orderId: OrderId): Promise<AdminOrderSummary> {
    await delay();
    const target = mockOrders.find((o) => o.order_id === orderId);
    if (!target) throw new Error('订单不存在');
    return {
      order_id: target.order_id,
      item_id: target.item_id,
      item_name: target.item_name,
      status: target.status,
      price: target.price,
      created_at: target.created_at,
    };
  },

  async closeOrder(orderId: OrderId): Promise<void> {
    await delay();
    const target = mockOrders.find((o) => o.order_id === orderId);
    if (target) {
      target.status = 'closed';
      const item = mockItems.find((entry) => entry.item_id === target.item_id);
      if (item) item.status = 'on_sale';
    }
  },

  async getReports(_params?: ReportFilter): Promise<PagedList<ReportItem>> {
    await delay();
    return paginate([], 1, 20);
  },

  async getReportDetail(_reportId: number): Promise<ReportDetail> {
    await delay();
    throw new Error('举报不存在');
  },

  async handleReport(_reportId: number, _action: 'accept' | 'reject', _note?: string): Promise<void> {
    await delay();
  },

  async getOperationLogs(params?: OperationLogFilter): Promise<PagedList<OperationLog>> {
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
    return paginate(filtered, params?.page ?? 1, params?.page_size ?? 50);
  },
};

/* ---------- notificationApi (mock-only) ---------- */

export const notificationApi = {
  async getNotifications(): Promise<PagedList<NotificationItem>> {
    await delay();
    const list = [...mockNotifications].sort((a, b) => b.created_at - a.created_at);
    return paginate(list);
  },

  async clearNotifications(): Promise<{ cleared: boolean }> {
    await delay();
    mockNotifications.splice(0, mockNotifications.length);
    return { cleared: true };
  },
};

/* ---------- mockExtensions (mock-only features not in backend) ---------- */

export const mockExtensions = {
  async loginWithPassword(payload: {
    phone: string;
    password: string;
  }): Promise<AuthSession> {
    void payload.password;
    await delay();
    const user = getCurrentUser();
    return {
      jwt: `jwt_phone_${payload.phone}_${user.user_id}`,
      expires_in: 7200,
      user,
    };
  },

  async loginWithSms(payload: {
    phone: string;
    code: string;
  }): Promise<AuthSession> {
    void payload.code;
    await delay();
    const user = getCurrentUser();
    return {
      jwt: `jwt_sms_${payload.phone}_${user.user_id}`,
      expires_in: 7200,
      user,
    };
  },

  async sendSmsCode(_phone: string): Promise<{ expires_in: number }> {
    await delay();
    return { expires_in: 60 };
  },
};
