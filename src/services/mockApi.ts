import { categoryOptions } from '@/constants/options';
import {
  mockAdminProfile,
  mockDisputedOrders,
  mockItems,
  mockOrders,
  mockPunishments,
  mockReports,
  mockUsers,
  mockWallets,
  mockWalletTransactions,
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
  AppealId,
  AuthSession,
  ImageId,
  ItemDetail,
  ItemFilter,
  ItemForm,
  ItemId,
  ItemSummary,
  OrderDetail,
  OrderId,
  OrderSummary,
  PasswordLoginPayload,
  SmsLoginPayload,
  UserProfile,
  UserProfileUpdatePayload,
  VerificationAppeal,
  VerificationAppealSubmitted,
  AdminWalletAdjustInput,
  AdminWalletAdjustResult,
  AdminWalletBalance,
  AdminWalletTransaction,
  WalletBalance,
  WalletTransaction,
  MyReport,
  ReportId,
  ReportStatus,
  ReportType,
  ReportSubmitted,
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
  const conditionMatched = filter.condition.length === 0 || item.condition === filter.condition;
  const statusMatched = filter.status === 'all' || item.status === filter.status;
  const minPriceMatched = filter.minPrice === null || Number(item.price) >= Number(filter.minPrice);
  const maxPriceMatched = filter.maxPrice === null || Number(item.price) <= Number(filter.maxPrice);
  const locationMatched =
    filter.tradeLocations.length === 0 ||
    filter.tradeLocations.some((location) => item.trade_locations.includes(location));
  return (
    keywordMatched &&
    categoryMatched &&
    conditionMatched &&
    statusMatched &&
    minPriceMatched &&
    maxPriceMatched &&
    locationMatched
  );
};

const sortItems = (list: ItemSummary[], sortBy: ItemFilter['sortBy']): ItemSummary[] => {
  const sortedList = [...list];
  if (sortBy === 'latest') {
    sortedList.sort((left, right) => right.created_at - left.created_at);
    return sortedList;
  }
  if (sortBy === 'price_asc') {
    sortedList.sort((left, right) => Number(left.price) - Number(right.price));
    return sortedList;
  }
  sortedList.sort((left, right) => Number(right.price) - Number(left.price));
  return sortedList;
};

const getCurrentUser = (): UserProfile => mockUsers[0];

const mockAppeals: VerificationAppeal[] = [];

const getMockImageUrl = (imageId: ImageId): string =>
  `https://dummyimage.com/640x420/e0f2fe/075985.png&text=appeal-${String(imageId)}`;

const getMockChatImageUrl = (imageId: number): string =>
  `https://mock-cos.example.com/secampus/chat-${String(imageId)}.jpg`;

const getMockEmailAddressError = (email: string): string | null => {
  const normalized = email.trim().toLowerCase();
  if (normalized.length === 0) return 'email_required';
  const atIndex = normalized.lastIndexOf('@');
  if (atIndex <= 0 || normalized.slice(atIndex + 1) !== 'cau.edu.cn') {
    return 'email_domain_not_allowed';
  }
  return null;
};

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
  async loginWithDevIdentity(_userId: number): Promise<ApiResponse<AuthSession>> {
    void _userId;
    throw new Error('unsupported_login_method');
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
  async sendEmailCode(
    email: string,
  ): Promise<ApiResponse<{ email: string; cooldown_seconds: number; expires_in: number }>> {
    await delay();
    const addressError = getMockEmailAddressError(email);
    if (addressError !== null) {
      throw new Error(addressError);
    }
    return buildResponse({ email, cooldown_seconds: 60, expires_in: 600 }, '验证码已发送');
  },
  async verifyEmailCode(
    email: string,
    code: string,
  ): Promise<
    ApiResponse<{
      jwt: string;
      expires_in: number;
      user_id: string;
      role: 'user';
      email: string;
      email_verified_at: number;
    }>
  > {
    await delay();
    if (!/^\d{6}$/.test(code)) {
      throw new Error('conflict');
    }
    const activeUser = mockUsers[0];
    activeUser.auth_role = 'user';
    return buildResponse(
      {
        jwt: `jwt_verified_${activeUser.user_id}`,
        expires_in: 7200,
        user_id: activeUser.user_id,
        role: 'user',
        email,
        email_verified_at: toUnixTimestamp(),
      },
      '邮箱已验证',
    );
  },
  async getProfile(): Promise<ApiResponse<UserProfile>> {
    await delay();
    return buildResponse(getCurrentUser());
  },
  async updateProfile(payload: UserProfileUpdatePayload): Promise<ApiResponse<UserProfile>> {
    await delay();
    const target = getCurrentUser();
    target.nickname = payload.nickname;
    if (payload.avatar_image_id !== undefined && payload.avatar_image_id !== null) {
      target.avatar = '/static/default-avatar.png';
    }
    target.contact = payload.contact;
    return buildResponse(target, '资料已更新');
  },
  async logout(token?: string): Promise<ApiResponse<{ success: boolean }>> {
    void token;
    await delay();
    return buildResponse({ success: true }, '已退出登录');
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
  async getSellerItemDetail(itemId: ItemId): Promise<ApiResponse<ItemDetail>> {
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
      existing.images = form.images.map((image) => image.url);
      existing.cover = form.images[0]?.url ?? existing.cover;
      existing.trade_locations = form.trade_locations;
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
      trade_locations: form.trade_locations,
      description: form.description,
      images: form.images.map((image) => image.url),
      cover: form.images[0]?.url ?? 'https://dummyimage.com/600x400/cfd9df/ffffff.png&text=ITEM',
      status: 'on_sale',
      review_status: 'pending_review',
      created_at: now,
      contact: currentUser.contact,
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
};

export const appealApi = {
  async submitAppeal(payload: {
    email: string;
    description: string;
    evidence_image_ids: ImageId[];
  }): Promise<ApiResponse<VerificationAppealSubmitted>> {
    await delay();
    if (getMockEmailAddressError(payload.email) !== null) {
      throw new Error('invalid_params');
    }
    if (payload.description.trim().length < 10 || payload.evidence_image_ids.length === 0) {
      throw new Error('invalid_params');
    }
    if (mockAppeals.some((appeal) => appeal.status === 'pending')) {
      throw new Error('conflict');
    }
    const now = toUnixTimestamp();
    const created: VerificationAppeal = {
      appeal_id: `appeal_${mockAppeals.length + 1}` as AppealId,
      email: payload.email.trim().toLowerCase(),
      description: payload.description.trim(),
      evidence_image_ids: payload.evidence_image_ids,
      evidence_images: payload.evidence_image_ids.map(getMockImageUrl),
      status: 'pending',
      handled_by_admin_id: null,
      handled_at: null,
      admin_note: null,
      created_at: now,
      updated_at: now,
    };
    mockAppeals.unshift(created);
    return buildResponse(
      {
        appeal_id: created.appeal_id,
        status: 'pending',
        created_at: created.created_at,
      },
      '申诉已提交',
    );
  },
  async getAppealDetail(appealId: AppealId): Promise<ApiResponse<VerificationAppeal>> {
    await delay();
    const appeal = mockAppeals.find((entry) => entry.appeal_id === appealId);
    if (!appeal) {
      throw new Error('not_found');
    }
    return buildResponse(appeal);
  },
  async getLatestAppeal(): Promise<ApiResponse<VerificationAppeal | null>> {
    await delay();
    return buildResponse(mockAppeals[0] ?? null);
  },
  async claimAppeal(appealId: AppealId): Promise<
    ApiResponse<{
      jwt: string;
      expires_in: number;
      user_id: string;
      role: 'user';
      email: string;
      email_verified_at: number;
    }>
  > {
    await delay();
    const appeal = mockAppeals.find((entry) => entry.appeal_id === appealId);
    if (!appeal || appeal.status !== 'approved') {
      throw new Error('conflict');
    }
    const activeUser = getCurrentUser();
    activeUser.auth_role = 'user';
    return buildResponse({
      jwt: `jwt_appeal_${activeUser.user_id}`,
      expires_in: 7200,
      user_id: activeUser.user_id,
      role: 'user',
      email: appeal.email,
      email_verified_at: appeal.handled_at ?? toUnixTimestamp(),
    });
  },
};

export const orderApi = {
  async createOrder(itemId: ItemId): Promise<Result<ApiResponse<OrderDetail>>> {
    await delay();
    const currentUser = getCurrentUser();
    const item = mockItems.find((entry) => entry.item_id === itemId);
    if (!item) {
      return [new Error('item_not_found'), null];
    }
    if (item.seller_id === currentUser.user_id) {
      return [new Error('self_purchase_not_allowed'), null];
    }
    if (item.status === 'reserved') {
      return [new Error('item_already_locked'), null];
    }
    if (item.status !== 'on_sale') {
      return [new Error('item_not_available'), null];
    }
    const now = toUnixTimestamp();
    item.status = 'reserved';
    const created: OrderDetail = {
      order_id: `order_${mockOrders.length + 1}` as OrderId,
      item_id: item.item_id,
      item_name: item.name,
      buyer_id: currentUser.user_id,
      buyer_name: currentUser.nickname,
      seller_id: item.seller_id,
      seller_name: item.seller_name,
      role: 'buyer',
      status: 'pending_payment',
      price: item.price,
      created_at: now,
      updated_at: now,
      item_cover: item.cover,
      item_category: item.category,
      contact: item.contact,
    };
    mockOrders.unshift(created);
    return [null, buildResponse(created, '下单成功')];
  },
  async payOrder(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    await delay();
    const currentUser = getCurrentUser();
    const target = mockOrders.find((order) => order.order_id === orderId);
    if (!target) {
      return [new Error('order_not_found'), null];
    }
    if (target.buyer_id !== currentUser.user_id) {
      return [new Error('forbidden'), null];
    }
    if (target.status !== 'pending_payment') {
      return [new Error('invalid_order_status'), null];
    }
    const wallet = mockWallets[currentUser.user_id];
    if (!wallet) {
      return [new Error('wallet_not_found'), null];
    }
    if (wallet.status !== 'active') {
      return [new Error('wallet_unavailable'), null];
    }
    if (Number(wallet.available_balance) < Number(target.price)) {
      return [new Error('insufficient_balance'), null];
    }
    wallet.available_balance = (Number(wallet.available_balance) - Number(target.price)).toFixed(2);
    const item = mockItems.find((entry) => entry.item_id === target.item_id);
    if (item) {
      item.status = 'trading';
    }
    target.status = 'escrowed';
    target.updated_at = toUnixTimestamp();
    return [null, buildResponse(target, '模拟付款成功，平台托管中')];
  },
  async getOrders(role: 'buyer' | 'seller', params?: { status?: string; page?: number; page_size?: number }): Promise<ApiResponse<PagedList<OrderSummary>>> {
    await delay();
    const currentUser = getCurrentUser();
    const statusFilter = params?.status;
    let allOrders = mockOrders;
    if (statusFilter === 'disputed') {
      allOrders = [...mockOrders, ...mockDisputedOrders];
    }
    const list = allOrders
      .filter((order) => {
        if (role === 'buyer' ? order.buyer_id !== currentUser.user_id : order.seller_id !== currentUser.user_id) return false;
        if (statusFilter && order.status !== statusFilter) return false;
        return true;
      })
      .map((order) => toOrderSummary(order, role));
    return buildResponse(paginate(list, params?.page, params?.page_size));
  },
  async getOrderDetail(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    await delay();
    const target = mockOrders.find((order) => order.order_id === orderId);
    if (!target) {
      return [new Error('order_not_found'), null];
    }
    return [null, buildResponse(target)];
  },
  async cancelOrder(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    await delay();
    const currentUser = getCurrentUser();
    const target = mockOrders.find((order) => order.order_id === orderId);
    if (!target) {
      return [new Error('order_not_found'), null];
    }
    // Both buyer and seller can cancel
    if (target.buyer_id !== currentUser.user_id && target.seller_id !== currentUser.user_id) {
      return [new Error('forbidden'), null];
    }
    // shipped: only seller can cancel
    if (target.status === 'shipped' && target.buyer_id === currentUser.user_id) {
      return [new Error('forbidden'), null];
    }
    // Allow cancel from pending_payment, escrowed, shipped
    const allowedStatuses = ['pending_payment', 'escrowed', 'shipped'];
    if (!allowedStatuses.includes(target.status)) {
      return [new Error('invalid_order_status'), null];
    }

    const item = mockItems.find((entry) => entry.item_id === target.item_id);
    if (target.status === 'escrowed' || target.status === 'shipped') {
      // Refund: restore buyer wallet balance
      const buyerWallet = mockWallets[target.buyer_id];
      if (buyerWallet) {
        buyerWallet.available_balance = (
          Number(buyerWallet.available_balance) + Number(target.price)
        ).toFixed(2);
      }
      target.status = 'refunded';
      if (item) {
        item.status = 'on_sale';
      }
    } else {
      // pending_payment
      target.status = 'cancelled';
      if (item) {
        item.status = 'on_sale';
      }
    }
    target.updated_at = toUnixTimestamp();
    return [null, buildResponse(target, target.status === 'refunded' ? '已退款' : '订单已取消')];
  },
  async shipOrder(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    await delay();
    const currentUser = getCurrentUser();
    const target = mockOrders.find((order) => order.order_id === orderId);
    if (!target) {
      return [new Error('order_not_found'), null];
    }
    if (target.seller_id !== currentUser.user_id) {
      return [new Error('forbidden'), null];
    }
    if (target.status !== 'escrowed') {
      return [new Error('invalid_order_status'), null];
    }
    target.status = 'shipped';
    target.updated_at = toUnixTimestamp();
    return [null, buildResponse(target, '已确认交付')];
  },
  async confirmReceipt(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    await delay();
    const currentUser = getCurrentUser();
    const target = mockOrders.find((order) => order.order_id === orderId);
    if (!target) {
      return [new Error('order_not_found'), null];
    }
    if (target.buyer_id !== currentUser.user_id) {
      return [new Error('forbidden'), null];
    }
    if (target.status !== 'shipped') {
      return [new Error('invalid_order_status'), null];
    }
    // Settle to seller wallet
    const sellerWallet = mockWallets[target.seller_id];
    if (sellerWallet) {
      sellerWallet.available_balance = (
        Number(sellerWallet.available_balance) + Number(target.price)
      ).toFixed(2);
    }
    target.status = 'completed';
    target.updated_at = toUnixTimestamp();
    const item = mockItems.find((entry) => entry.item_id === target.item_id);
    if (item) {
      item.status = 'sold';
    }
    return [null, buildResponse(target, '已确认收货')];
  },
  async getWallet(): Promise<Result<ApiResponse<WalletBalance>>> {
    await delay();
    const currentUser = getCurrentUser();
    const wallet = mockWallets[currentUser.user_id];
    if (!wallet) {
      return [new Error('wallet_not_found'), null];
    }
    return [
      null,
      buildResponse({
        user_id: currentUser.user_id,
        available_balance: wallet.available_balance,
        frozen_balance: wallet.frozen_balance,
        status: wallet.status,
      }),
    ];
  },
  async getWalletTransactions(params?: {
    type?: string;
    page?: number;
    page_size?: number;
  }): Promise<Result<ApiResponse<PagedList<WalletTransaction>>>> {
    await delay();
    const currentUser = getCurrentUser();
    const allTxs = mockWalletTransactions[currentUser.user_id] ?? [];
    const page = params?.page ?? 1;
    const pageSize = params?.page_size ?? 20;
    let filtered = allTxs;
    if (params?.type) {
      filtered = filtered.filter((tx) => tx.type === params.type);
    }
    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize);
    const start = (page - 1) * pageSize;
    const list = filtered.slice(start, start + pageSize);
    return [
      null,
      buildResponse({
        list,
        pagination: { page, page_size: pageSize, total, total_pages: totalPages },
      }),
    ];
  },
};

export const sellerApi = {
  async getStats(): Promise<
    [null, ApiResponse<import('@/types/models').SellerStats>]
  > {
    await delay();
    const items = mockItems.filter((item) => item.status === 'on_sale');
    const soldItems = mockItems.filter((item) => item.status === 'sold');
    const gmv = soldItems
      .reduce((sum, item) => sum + Number(item.price), 0)
      .toFixed(2);
    return [
      null,
      buildResponse({
        on_sale_count: items.length,
        off_shelf_count: mockItems.filter((item) => item.status === 'off_shelf').length,
        completed_order_count: mockOrders.filter((o) => o.status === 'completed').length,
        total_gmv: gmv,
        in_progress_order_count: mockOrders.filter(
          (o) => o.status === 'pending_payment' || o.status === 'escrowed' || o.status === 'shipped',
        ).length,
      }),
    ];
  },
};

/* eslint-disable no-unused-vars */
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
  async logout(): Promise<ApiResponse<null>> {
    await delay();
    return buildResponse(null, '已退出');
  },
  async getProfile(): Promise<ApiResponse<typeof mockAdminProfile>> {
    await delay();
    return buildResponse(mockAdminProfile);
  },
  async changePassword(_payload: {
    old_password: string;
    new_password: string;
  }): Promise<ApiResponse<null>> {
    await delay();
    return buildResponse(null, '密码已修改');
  },
  async registerAdmin(_payload: {
    username: string;
    password: string;
  }): Promise<ApiResponse<{ admin_id: number; username: string; created_at: number }>> {
    await delay();
    return buildResponse(
      { admin_id: 2, username: _payload.username, created_at: Date.now() },
      '管理员已创建',
    );
  },
  async deleteAdmin(_adminId: string): Promise<ApiResponse<null>> {
    await delay();
    return buildResponse(null, '管理员已删除');
  },
  async getUsers(_query?: {
    status?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminUserSummary>>> {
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
  async banUser(
    userId: string,
    _payload: { reason: string; duration: number },
  ): Promise<ApiResponse<{ user_id: number; status: 'banned'; banned_until: number | null }>> {
    await delay();
    const target = mockUsers.find((user) => user.user_id === userId);
    if (target) target.status = 'banned';
    return buildResponse({
      user_id: Number(userId),
      status: 'banned' as const,
      banned_until: _payload.duration === -1 ? null : Date.now() + _payload.duration * 86400,
    });
  },
  async unbanUser(userId: string): Promise<ApiResponse<{ user_id: number; status: 'active' }>> {
    await delay();
    const target = mockUsers.find((user) => user.user_id === userId);
    if (target) target.status = 'active';
    return buildResponse({ user_id: Number(userId), status: 'active' as const });
  },
  async getUserPunishments(
    userId: string,
    _query?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<AdminPunishment>>> {
    await delay();
    const list = mockPunishments[userId] ?? [];
    return buildResponse(paginate(list));
  },
  async getUserItems(
    _userId: string,
    _query?: { status?: string; keyword?: string; page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<AdminItemSummary>>> {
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
  async getUserOrders(
    _userId: string,
    _query?: { role?: string; page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<import('@/types/models').AdminUserOrderSummary>>> {
    await delay();
    const list = mockOrders.map((order) => ({
      order_id: order.order_id,
      item_id: order.item_id,
      item_name: order.item_name,
      role: 'buyer' as const,
      status: order.status,
      price: order.price,
      created_at: order.created_at,
    }));
    return buildResponse(paginate(list));
  },
  async getItems(_query?: {
    status?: string;
    category?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminItemSummary>>> {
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
  async getItemDetail(
    itemId: string,
  ): Promise<ApiResponse<import('@/types/models').AdminItemDetail>> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId) ?? mockItems[0];
    const result: import('@/types/models').AdminItemDetail = {
      item_id: target.item_id,
      name: target.name,
      status: target.status,
      review_status: target.review_status,
      category: target.category,
      price: target.price,
      created_at: target.created_at,
      seller_id: '1' as import('@/types/models').UserId,
      description: 'mock description',
      images: [],
      condition: target.condition,
      reviewed_by_admin_id: null,
    };
    return buildResponse(result);
  },
  async reviewItem(
    itemId: string,
    payload: { action: 'approve' | 'reject'; reason?: string },
  ): Promise<ApiResponse<null>> {
    await delay();
    updateItemReviewStatus(
      itemId as ItemId,
      payload.action === 'approve' ? 'approved' : 'rejected',
    );
    return buildResponse(null, '审核已提交');
  },
  async offShelfItem(itemId: string, _reason?: string): Promise<ApiResponse<null>> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (target) target.status = 'off_shelf';
    return buildResponse(null, '商品已下架');
  },
  async restoreItem(itemId: string): Promise<ApiResponse<null>> {
    await delay();
    const target = mockItems.find((item) => item.item_id === itemId);
    if (target && target.review_status !== 'rejected') target.status = 'on_sale';
    return buildResponse(null, '商品已恢复');
  },
  async getOrders(_query?: {
    status?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminOrderSummary>>> {
    await delay();
    const list = mockOrders.map((order) => ({
      order_id: order.order_id,
      item_id: order.item_id,
      item_name: order.item_name,
      buyer_id: order.buyer_id,
      seller_id: order.seller_id,
      status: order.status,
      price: order.price,
      created_at: order.created_at,
    }));
    return buildResponse(paginate(list));
  },
  async getOrderDetail(
    orderId: string,
  ): Promise<ApiResponse<import('@/types/models').AdminOrderDetail>> {
    await delay();
    const target = mockOrders.find((order) => order.order_id === orderId) ?? mockOrders[0];
    const result: import('@/types/models').AdminOrderDetail = {
      order_id: target.order_id,
      item_id: target.item_id,
      item_name: target.item_name,
      buyer_id: '2' as import('@/types/models').UserId,
      seller_id: '1' as import('@/types/models').UserId,
      status: target.status,
      price: target.price,
      created_at: target.created_at,
      end_reason: null,
      closed_by_admin_id: null,
    };
    return buildResponse(result);
  },
  async closeOrder(orderId: string, _reason: string): Promise<ApiResponse<null>> {
    await delay();
    const target = mockOrders.find((order) => order.order_id === orderId);
    if (target) target.status = 'closed';
    const item = mockItems.find((entry) => entry.item_id === target?.item_id);
    if (item) item.status = 'on_sale';
    return buildResponse(null, '订单已关闭');
  },
  async getReports(_query?: {
    status?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<import('@/types/models').AdminReportSummary>>> {
    await delay();
    return buildResponse(paginate([]));
  },
  async getReportDetail(
    reportId: string,
  ): Promise<ApiResponse<import('@/types/models').AdminReportDetail>> {
    await delay();
    const result: import('@/types/models').AdminReportDetail = {
      report_id: reportId as import('@/types/models').ReportId,
      item_id: '1' as import('@/types/models').ItemId,
      item_name: 'mock item',
      reporter_id: '2' as import('@/types/models').UserId,
      reporter_nickname: 'mock reporter',
      reason: 'mock reason',
      status: 'pending' as const,
      created_at: Date.now(),
      handled_by_admin_id: null,
      handled_at: null,
      admin_note: null,
      updated_at: Date.now(),
    };
    return buildResponse(result);
  },
  async handleReport(
    _reportId: string,
    _payload: { action: 'accept' | 'reject'; note?: string },
  ): Promise<ApiResponse<null>> {
    await delay();
    return buildResponse(null, '举报已处理');
  },
  async getAppeals(_query?: {
    status?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<import('@/types/models').AdminAppealSummary>>> {
    await delay();
    return buildResponse(paginate([]));
  },
  async getAppealDetail(
    appealId: string,
  ): Promise<ApiResponse<import('@/types/models').AdminAppealDetail>> {
    await delay();
    const result: import('@/types/models').AdminAppealDetail = {
      appeal_id: appealId as import('@/types/models').AppealId,
      user_id: '1' as import('@/types/models').UserId,
      user_nickname: 'mock user',
      email: 'mock@example.com',
      status: 'pending' as const,
      created_at: Date.now(),
      description: 'mock description',
      evidence_image_ids: [],
      evidence_images: [],
      handled_by_admin_id: null,
      handled_at: null,
      admin_note: null,
      updated_at: Date.now(),
    };
    return buildResponse(result);
  },
  async handleAppeal(
    _appealId: string,
    _payload: { action: 'approve' | 'reject'; admin_note?: string },
  ): Promise<ApiResponse<null>> {
    await delay();
    return buildResponse(null, '申诉已处理');
  },
  async getOperationLogs(_query?: {
    action?: string;
    target_type?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<import('@/types/models').AdminOperationLog>>> {
    await delay();
    return buildResponse(paginate([]));
  },
  async getOverview(range: {
    start_date: number;
    end_date: number;
  }): Promise<ApiResponse<ReturnType<typeof toAdminOverview>>> {
    void range;
    await delay();
    return buildResponse(toAdminOverview());
  },
  async getTrends(_query: {
    metric: string;
    granularity: string;
    start_date: number;
    end_date: number;
  }): Promise<ApiResponse<import('@/types/models').AdminTrendPoint[]>> {
    await delay();
    return buildResponse([]);
  },
  async getCategories(_query: {
    start_date: number;
    end_date: number;
    limit?: number;
  }): Promise<ApiResponse<import('@/types/models').AdminCategoryStat[]>> {
    await delay();
    return buildResponse([]);
  },
  async getUserWallet(userId: number): Promise<ApiResponse<AdminWalletBalance>> {
    await delay();
    const uid = String(userId);
    const wallet = mockWallets[uid] ?? mockWallets[Object.keys(mockWallets)[0] ?? ''];
    if (!wallet) return buildResponse({ available_balance: '0.00', frozen_balance: '0.00', status: 'active' });
    return buildResponse({
      available_balance: wallet.available_balance,
      frozen_balance: wallet.frozen_balance,
      status: wallet.status,
    });
  },
  async getUserWalletTransactions(
    userId: number,
    params?: { type?: string; order_id?: number; page?: number; page_size?: number },
  ): Promise<ApiResponse<import('@/types/api').PagedList<AdminWalletTransaction>>> {
    await delay();
    const uid = String(userId);
    const allTxs = mockWalletTransactions[uid] ?? [];
    const page = params?.page ?? 1;
    const pageSize = params?.page_size ?? 20;
    let filtered = allTxs;
    if (params?.type) filtered = filtered.filter((tx) => tx.type === params.type);
    if (params?.order_id) filtered = filtered.filter((tx) => tx.order_id === params.order_id);
    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize);
    const start = (page - 1) * pageSize;
    const list: AdminWalletTransaction[] = filtered.slice(start, start + pageSize).map((tx) => ({
      transaction_id: tx.id,
      type: tx.type,
      amount: tx.amount,
      balance_after: tx.balance_after,
      reason: tx.reason,
      order_id: tx.order_id,
      created_at: tx.created_at,
    }));
    return buildResponse({ list, pagination: { page, page_size: pageSize, total, total_pages: totalPages } });
  },
  async adjustWallet(
    userId: number,
    payload: AdminWalletAdjustInput,
  ): Promise<ApiResponse<AdminWalletAdjustResult>> {
    await delay();
    const uid = String(userId);
    const wallet = mockWallets[uid];
    if (!wallet) return { code: 404, message: 'not_found', data: {} as AdminWalletAdjustResult, request_id: '' };
    const prevBalance = wallet.available_balance;
    const adjustAmount = Number(payload.amount);
    const newBalance = (Number(prevBalance) + adjustAmount).toFixed(2);
    wallet.available_balance = newBalance;
    // Record transaction
    const txs = mockWalletTransactions[uid] ?? [];
    txs.push({
      id: Date.now(),
      wallet_user_id: userId,
      order_id: null,
      type: 'admin_adjust',
      amount: payload.amount,
      balance_after: newBalance,
      reason: payload.reason,
      created_at: toUnixTimestamp(),
    });
    return buildResponse({
      previous_balance: prevBalance,
      new_balance: newBalance,
      adjust_amount: payload.amount,
    });
  },

  // ─── Dispute management ────────────────────────────────────────────
  async markDisputed(
    orderId: string,
    reason: string,
  ): Promise<ApiResponse<import('@/types/models').AdminOrderDetail>> {
    await delay();
    const order = mockOrders.find((o) => o.order_id === orderId);
    if (!order) return { code: 404, message: 'not_found', data: {} as import('@/types/models').AdminOrderDetail, request_id: '' };
    order.status = 'disputed';
    return buildResponse({
      order_id: order.order_id as import('@/types/models').OrderId,
      item_id: order.item_id,
      item_name: order.item_name,
      buyer_id: order.buyer_id,
      seller_id: order.seller_id,
      status: 'disputed' as const,
      price: order.price,
      created_at: order.created_at,
      end_reason: null,
      closed_by_admin_id: null,
    });
  },
  async resolveDispute(
    orderId: string,
    payload: {
      dispute_result: 'rejected_continue' | 'complete_order' | 'refund_buyer' | 'platform_closed';
      admin_note?: string;
      fund_action?: 'refund_buyer' | 'complete_order';
    },
  ): Promise<ApiResponse<import('@/types/models').AdminOrderDetail>> {
    await delay();
    const order = mockOrders.find((o) => o.order_id === orderId);
    if (!order) return { code: 404, message: 'not_found', data: {} as import('@/types/models').AdminOrderDetail, request_id: '' };
    const statusMap: Record<string, string> = {
      rejected_continue: 'escrowed',
      complete_order: 'completed',
      refund_buyer: 'refunded',
      platform_closed: 'closed',
    };
    order.status = statusMap[payload.dispute_result] ?? 'closed';
    return buildResponse({
      order_id: order.order_id as import('@/types/models').OrderId,
      item_id: order.item_id,
      item_name: order.item_name,
      buyer_id: order.buyer_id,
      seller_id: order.seller_id,
      status: order.status as import('@/types/models').OrderStatus,
      price: order.price,
      created_at: order.created_at,
      end_reason: payload.admin_note ?? null,
      closed_by_admin_id: null,
    });
  },

  // ─── Review management ─────────────────────────────────────────────
  async getReviews(_params?: {
    status?: 'normal' | 'hidden';
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<unknown>>> {
    await delay();
    return buildResponse({ list: [], pagination: { page: 1, page_size: 20, total: 0, total_pages: 0 } });
  },
  async hideReview(_reviewId: number, _reason?: string): Promise<ApiResponse<null>> {
    await delay();
    return buildResponse(null);
  },
  async restoreReview(_reviewId: number): Promise<ApiResponse<null>> {
    await delay();
    return buildResponse(null);
  },

  // ─── Conversation management ───────────────────────────────────────
  async listOrderConversations(
    _orderId: number,
    _params?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<unknown>>> {
    await delay();
    return buildResponse({ list: [], pagination: { page: 1, page_size: 20, total: 0, total_pages: 0 } });
  },
  async listConversationMessages(
    _orderId: number,
    _conversationId: number,
    _params?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<unknown>>> {
    await delay();
    return buildResponse({ list: [], pagination: { page: 1, page_size: 50, total: 0, total_pages: 0 } });
  },
  async hideMessage(
    _orderId: number,
    _conversationId: number,
    _messageId: number,
    _reason?: string,
  ): Promise<ApiResponse<null>> {
    await delay();
    return buildResponse(null);
  },
};

// ─── 会话与消息 ────────────────────────────────────────────────────────

const mockConversations: import('@/types/models').ConversationSummary[] = [];
const mockMessages: Record<number, import('@/types/models').MessageItem[]> = {};

export const conversationApi = {
  async listConversations(): Promise<ApiResponse<{ list: import('@/types/models').ConversationSummary[]; pagination: import('@/types/api').Pagination }>> {
    await delay();
    return buildResponse({ list: mockConversations, pagination: { page: 1, page_size: 20, total: mockConversations.length, total_pages: 1 } });
  },
  async getMessages(conversationId: number): Promise<ApiResponse<{ list: import('@/types/models').MessageItem[]; pagination: import('@/types/api').Pagination }>> {
    await delay();
    const msgs = mockMessages[conversationId] ?? [];
    return buildResponse({ list: msgs, pagination: { page: 1, page_size: 50, total: msgs.length, total_pages: 1 } });
  },
  async sendMessage(conversationId: number, kind: 'text' | 'image', content?: string, imageId?: number): Promise<ApiResponse<import('@/types/models').MessageItem>> {
    await delay();
    const msg: import('@/types/models').MessageItem = {
      message_id: Date.now(),
      conversation_id: conversationId,
      sender_id: 0,
      kind,
      content: content ?? null,
      image_url:
        kind === 'image' && imageId !== undefined
          ? getMockChatImageUrl(imageId)
          : null,
      system_event: null,
      order_id: null,
      created_at: Math.floor(Date.now() / 1000),
    };
    if (!mockMessages[conversationId]) mockMessages[conversationId] = [];
    mockMessages[conversationId]!.push(msg);
    return buildResponse(msg);
  },
  async startConversation(peerUserId: number, itemId?: number): Promise<ApiResponse<import('@/types/models').ConversationSummary>> {
    await delay();
    const id = Date.now();
    const summary: import('@/types/models').ConversationSummary = {
      conversation_id: id,
      peer: { user_id: peerUserId, nickname: `用户${peerUserId}`, avatar: null },
      item: itemId ? { item_id: itemId, name: '商品名称', price: '0.00', cover_image: null } : null,
      last_message: null,
      unread_count: 0,
      last_message_at: Math.floor(Date.now() / 1000),
    };
    return buildResponse(summary);
  },
  async markRead(_conversationId: number): Promise<ApiResponse<null>> {
    await delay();
    return buildResponse(null);
  },
};

// ─── 用户举报 ──────────────────────────────────────────────────────────

export const reportApi = {
  async submitReport(
    itemId: ItemId,
    data: { reason: string; report_type?: string; evidence_image_ids?: number[] },
  ): Promise<ApiResponse<ReportSubmitted>> {
    await delay();
    void data;
    const currentUser = getCurrentUser();
    void currentUser;
    // 检查重复 pending 举报
    const existing = mockReports.find(
      (r) => r.item_id === itemId && r.status === 'pending',
    );
    if (existing) {
      throw new Error('conflict');
    }
    const now = toUnixTimestamp();
    const created: ReportSubmitted = {
      report_id: `report_${mockReports.length + 1}` as ReportId,
      status: 'pending',
      created_at: now,
    };
    // 推入 mockReports 以便列表查询可见
    const targetItem = mockItems.find((it) => it.item_id === itemId);
    mockReports.unshift({
      report_id: created.report_id,
      item_id: itemId,
      item_name: targetItem?.name ?? '(商品已下架)',
      reason: data.reason,
      report_type: (data.report_type as ReportType) ?? null,
      status: 'pending',
      created_at: now,
    });
    return buildResponse(created, '举报已提交');
  },
  async getMyReports(params?: {
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<MyReport>>> {
    await delay();
    return buildResponse(paginate(mockReports, params?.page, params?.page_size));
  },
};
