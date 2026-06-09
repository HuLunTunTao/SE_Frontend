import { request } from '@/services/request';
import { useAppStore } from '@/store/app';
import type { ApiResponse } from '@/types/api';
import type {
  AuthSession,
  AdminId,
  AdminItemSummary,
  AdminOrderSummary,
  AdminOverview,
  AdminProfile,
  AdminPunishment,
  AdminSession,
  AdminUserDetail,
  AdminUserSummary,
  AppealId,
  AppealStatus,
  ImageId,
  ItemDetail,
  ItemFilter,
  ItemForm,
  ItemId,
  ItemSummary,
  OrderId,
  PasswordLoginPayload,
  SmsLoginPayload,
  UserId,
  UserProfile,
  UserProfileUpdatePayload,
  UserStatus,
  VerificationAppeal,
  VerificationAppealSubmitted,
} from '@/types/models';
import { buildRequestId } from '@/utils/format';
import type { PagedList } from '@/types/api';

type LoginRole = 'guest' | 'user' | 'verified';
type UserAuthRole = 'guest' | 'user';

type LoginResponse = {
  jwt: string;
  expires_in: number;
  user_id: number;
  is_new_user: boolean;
  role: LoginRole;
};

type UserProfileResponse = {
  user_id: number;
  nickname: string;
  avatar: string | null;
  contact: string | null;
  status: 'active' | 'banned';
  created_at: number;
};

type EmailSendCodeResponse = {
  email: string;
  cooldown_seconds: number;
  expires_in: number;
};

type EmailVerifyResponse = {
  jwt: string;
  expires_in: number;
  user_id: number;
  role: 'user';
  email: string;
  email_verified_at: number;
};

type VerificationAppealResponse = {
  appeal_id: number;
  email: string;
  description: string;
  evidence_image_ids: number[];
  evidence_images: string[];
  status: AppealStatus;
  handled_by_admin_id: number | null;
  handled_at: number | null;
  admin_note: string | null;
  created_at: number;
  updated_at: number;
};

type VerificationAppealSubmittedResponse = {
  appeal_id: number;
  status: Extract<AppealStatus, 'pending'>;
  created_at: number;
};

type BuyerItemListItemResponse = {
  item_id: number;
  name: string;
  category: string;
  condition: string;
  price: number;
  cover_image: string | null;
  status: ItemSummary['status'];
  seller_id: number;
  seller_nickname: string;
  created_at: number;
};

type BuyerItemDetailResponse = {
  item_id: number;
  name: string;
  category: string;
  condition: string;
  price: number;
  description: string;
  images: string[];
  status: ItemDetail['status'];
  seller: {
    user_id: number;
    nickname: string;
    avatar: string | null;
    contact: string | null;
  };
  created_at: number;
  updated_at: number;
};

type AdminProfileResponse = {
  admin_id: number;
  username: string;
  created_at: number;
  last_login_at: number | null;
};

type AdminLoginResponse = {
  jwt: string;
  expires_in: number;
};

type AdminOverviewResponse = {
  new_users: number;
  new_items: number;
  completed_orders: number;
  gmv: number;
};

type AdminUserSummaryResponse = {
  user_id: number;
  nickname?: string;
  username?: string;
  status: UserStatus;
  created_at: number;
};

type AdminUserDetailResponse = AdminUserSummaryResponse & {
  banned_reason: string | null;
  banned_until: number | null;
  on_sale_amount: number;
  sold_amount: number;
  total_sales: number;
};

type AdminItemSummaryResponse = {
  item_id: number;
  name: string;
  status: ItemSummary['status'];
  price: number;
  created_at: number;
  category?: string;
};

type AdminOrderSummaryResponse = {
  order_id: number;
  item_id: number;
  item_name: string;
  status: AdminOrderSummary['status'];
  price: number;
  created_at: number;
};

type AdminPunishmentResponse = {
  punishment_id: number;
  reason: string;
  duration: number;
  created_at: number;
};

type MyItemListItemResponse = {
  item_id: number;
  name: string;
  category: string;
  condition: string;
  price: number;
  cover_image: string | null;
  status: ItemSummary['status'];
  created_at: number;
  updated_at: number;
};

type MyItemDetailResponse = {
  item_id: number;
  name: string;
  category: string;
  condition: string;
  price: number;
  description: string;
  images: string[];
  image_ids: number[];
  status: ItemDetail['status'];
  reviewed_by_admin_id: number | null;
  created_at: number;
  updated_at: number;
};

const normalizeRole = (role: LoginRole): UserAuthRole => (role === 'verified' ? 'user' : role);

const toUserProfile = (profile: UserProfileResponse, role: UserAuthRole): UserProfile => ({
  user_id: String(profile.user_id) as UserId,
  open_id: '',
  nickname: profile.nickname,
  avatar: profile.avatar ?? '',
  contact: profile.contact ?? '',
  roles: role === 'user' ? ['buyer', 'seller'] : ['buyer'],
  status: profile.status,
  created_at: profile.created_at,
  auth_role: role,
});

const toAppeal = (appeal: VerificationAppealResponse): VerificationAppeal => ({
  appeal_id: String(appeal.appeal_id) as AppealId,
  email: appeal.email,
  description: appeal.description,
  evidence_image_ids: appeal.evidence_image_ids.map((imageId) => imageId as ImageId),
  evidence_images: appeal.evidence_images,
  status: appeal.status,
  handled_by_admin_id:
    appeal.handled_by_admin_id === null ? null : (String(appeal.handled_by_admin_id) as AdminId),
  handled_at: appeal.handled_at,
  admin_note: appeal.admin_note,
  created_at: appeal.created_at,
  updated_at: appeal.updated_at,
});

const toSubmittedAppeal = (
  appeal: VerificationAppealSubmittedResponse,
): VerificationAppealSubmitted => ({
  appeal_id: String(appeal.appeal_id) as AppealId,
  status: appeal.status,
  created_at: appeal.created_at,
});

const getAdminToken = (): string => useAppStore().adminToken;

const toAdminProfile = (profile: AdminProfileResponse): AdminProfile => ({
  admin_id: String(profile.admin_id) as AdminId,
  username: profile.username,
  created_at: profile.created_at,
  last_login_at: profile.last_login_at ?? 0,
});

const toAdminUserSummary = (user: AdminUserSummaryResponse): AdminUserSummary => ({
  user_id: String(user.user_id) as UserId,
  username: user.username ?? user.nickname ?? '',
  status: user.status,
  created_at: user.created_at,
});

const toAdminUserDetail = (user: AdminUserDetailResponse): AdminUserDetail => ({
  ...toAdminUserSummary(user),
  banned_reason: user.banned_reason,
  banned_until: user.banned_until,
  on_sale_amount: user.on_sale_amount,
  sold_amount: user.sold_amount,
  total_sales: user.total_sales,
});

const toAdminItemSummary = (item: AdminItemSummaryResponse): AdminItemSummary => ({
  item_id: String(item.item_id) as ItemId,
  name: item.name,
  status: item.status,
  review_status:
    item.status === 'pending_review'
      ? 'pending_review'
      : item.status === 'rejected'
        ? 'rejected'
        : 'approved',
  category: item.category ?? '',
  price: item.price,
  created_at: item.created_at,
});

const toAdminOrderSummary = (order: AdminOrderSummaryResponse): AdminOrderSummary => ({
  order_id: String(order.order_id) as OrderId,
  item_id: String(order.item_id) as ItemId,
  item_name: order.item_name,
  status: order.status,
  price: order.price,
  created_at: order.created_at,
});

const toAdminPunishment = (record: AdminPunishmentResponse): AdminPunishment => ({
  punishment_id: String(record.punishment_id),
  reason: record.reason,
  duration: record.duration,
  created_at: record.created_at,
});

export const authApi = {
  async loginWithWechat(code: string): Promise<ApiResponse<AuthSession>> {
    const loginResponse = await request<LoginResponse>({
      url: '/user/login',
      method: 'POST',
      data: { code },
      token: null,
    });
    const profileResponse = await request<UserProfileResponse>({
      url: '/user/profile',
      method: 'GET',
      token: loginResponse.data.jwt,
    });
    const role = normalizeRole(loginResponse.data.role);

    return {
      code: 200,
      message: '登录成功',
      request_id: loginResponse.request_id || buildRequestId(),
      data: {
        jwt: loginResponse.data.jwt,
        expires_in: loginResponse.data.expires_in,
        user: toUserProfile(profileResponse.data, role),
        is_new_user: loginResponse.data.is_new_user,
        role,
      },
    };
  },
  async loginWithDevIdentity(userId: number): Promise<ApiResponse<AuthSession>> {
    const loginResponse = await request<LoginResponse>({
      url: '/user/dev-login',
      method: 'POST',
      data: { user_id: userId },
      token: null,
    });
    const profileResponse = await request<UserProfileResponse>({
      url: '/user/profile',
      method: 'GET',
      token: loginResponse.data.jwt,
    });
    const role = normalizeRole(loginResponse.data.role);

    return {
      code: 200,
      message: '开发测试登录成功',
      request_id: loginResponse.request_id || buildRequestId(),
      data: {
        jwt: loginResponse.data.jwt,
        expires_in: loginResponse.data.expires_in,
        user: toUserProfile(profileResponse.data, role),
        is_new_user: loginResponse.data.is_new_user,
        role,
      },
    };
  },
  async loginWithPassword(_payload: PasswordLoginPayload): Promise<ApiResponse<AuthSession>> {
    void _payload;
    throw new Error('unsupported_login_method');
  },
  async sendSmsCode(_phone: string): Promise<ApiResponse<{ expires_in: number }>> {
    void _phone;
    throw new Error('unsupported_login_method');
  },
  async loginWithSms(_payload: SmsLoginPayload): Promise<ApiResponse<AuthSession>> {
    void _payload;
    throw new Error('unsupported_login_method');
  },
  async sendEmailCode(email: string): Promise<ApiResponse<EmailSendCodeResponse>> {
    return await request<EmailSendCodeResponse>({
      url: '/user/email/send-code',
      method: 'POST',
      data: { email },
    });
  },
  async verifyEmailCode(email: string, code: string): Promise<ApiResponse<EmailVerifyResponse>> {
    return await request<EmailVerifyResponse>({
      url: '/user/email/verify',
      method: 'POST',
      data: { email, code },
    });
  },
  async updateProfile(payload: UserProfileUpdatePayload): Promise<ApiResponse<UserProfile>> {
    const response = await request<UserProfileResponse>({
      url: '/user/profile/update',
      method: 'POST',
      data: payload,
    });
    const role = useAppStore().user?.auth_role ?? 'guest';
    return {
      ...response,
      data: toUserProfile(response.data, role),
    };
  },
  async logout(): Promise<ApiResponse<{ success: boolean }>> {
    return await request<{ success: boolean }>({
      url: '/user/logout',
      method: 'POST',
    });
  },
};

export const appealApi = {
  async submitAppeal(payload: {
    email: string;
    description: string;
    evidence_image_ids: ImageId[];
  }): Promise<ApiResponse<VerificationAppealSubmitted>> {
    const response = await request<VerificationAppealSubmittedResponse>({
      url: '/user/appeals',
      method: 'POST',
      data: payload,
    });
    return { ...response, data: toSubmittedAppeal(response.data) };
  },
  async getAppealDetail(appealId: AppealId): Promise<ApiResponse<VerificationAppeal>> {
    const response = await request<VerificationAppealResponse>({
      url: `/user/appeals/${String(appealId)}`,
      method: 'GET',
    });
    return { ...response, data: toAppeal(response.data) };
  },
  async getLatestAppeal(): Promise<ApiResponse<VerificationAppeal | null>> {
    try {
      const response = await request<VerificationAppealResponse>({
        url: '/user/appeals/latest',
        method: 'GET',
      });
      return { ...response, data: toAppeal(response.data) };
    } catch (error) {
      if (error instanceof Error && error.message === 'not_found') {
        return {
          code: 200,
          message: 'ok',
          request_id: buildRequestId(),
          data: null,
        };
      }
      throw error;
    }
  },
  async claimAppeal(appealId: AppealId): Promise<ApiResponse<EmailVerifyResponse>> {
    return await request<EmailVerifyResponse>({
      url: `/user/appeals/${String(appealId)}/claim`,
      method: 'POST',
    });
  },
};

const toItemSummaryFromBuyer = (item: BuyerItemListItemResponse): ItemSummary => ({
  item_id: String(item.item_id) as ItemId,
  seller_id: String(item.seller_id) as UserId,
  seller_name: item.seller_nickname,
  name: item.name,
  category: item.category,
  condition: item.condition,
  price: item.price,
  cover: item.cover_image ?? '',
  status: item.status,
  review_status: 'approved',
  created_at: item.created_at,
});

const toItemDetailFromBuyer = (item: BuyerItemDetailResponse): ItemDetail => ({
  ...toItemSummaryFromBuyer({
    item_id: item.item_id,
    name: item.name,
    category: item.category,
    condition: item.condition,
    price: item.price,
    cover_image: item.images[0] ?? '',
    status: item.status,
    seller_id: item.seller.user_id,
    seller_nickname: item.seller.nickname,
    created_at: item.created_at,
  }),
  description: item.description,
  images: item.images,
  contact: item.seller.contact ?? '',
  delivery_method: 'self_pickup',
  shipping_fee_type: 'no_shipping',
  location: '',
  latitude: null,
  longitude: null,
  address_detail: '',
});

const toItemSummaryFromSeller = (item: MyItemListItemResponse): ItemSummary => ({
  item_id: String(item.item_id) as ItemId,
  seller_id: '' as UserId,
  seller_name: '',
  name: item.name,
  category: item.category,
  condition: item.condition,
  price: item.price,
  cover: item.cover_image ?? '',
  status: item.status,
  review_status: item.status === 'pending_review' ? 'pending_review' : 'approved',
  created_at: item.created_at,
});

const toItemDetailFromSeller = (item: MyItemDetailResponse): ItemDetail => ({
  ...toItemSummaryFromSeller({
    item_id: item.item_id,
    name: item.name,
    category: item.category,
    condition: item.condition,
    price: item.price,
    cover_image: item.images[0] ?? '',
    status: item.status,
    created_at: item.created_at,
    updated_at: item.updated_at,
  }),
  description: item.description,
  images: item.images,
  image_ids: item.image_ids.map((imageId) => imageId as ImageId),
  contact: '',
  delivery_method: 'self_pickup',
  shipping_fee_type: 'no_shipping',
  location: '',
  latitude: null,
  longitude: null,
  address_detail: '',
});

const buildQuery = (params: Record<string, string | number | null>): string => {
  const entries = Object.entries(params).filter(([, value]) => value !== null && value !== '');
  if (entries.length === 0) {
    return '';
  }
  const search = entries
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
  return `?${search}`;
};

export const itemApi = {
  async getItems(filter: ItemFilter): Promise<ApiResponse<PagedList<ItemSummary>>> {
    const response = await request<PagedList<BuyerItemListItemResponse>>({
      url: `/user/items${buildQuery({
        keyword: filter.keyword,
        category: filter.category,
        min_price: filter.minPrice,
        max_price: filter.maxPrice,
        sort: filter.sortBy === 'latest' ? 'newest' : filter.sortBy,
      })}`,
      method: 'GET',
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toItemSummaryFromBuyer) },
    };
  },
  async getItemDetail(itemId: ItemId): Promise<ApiResponse<ItemDetail>> {
    const numericItemId = Number(itemId);
    if (Number.isFinite(numericItemId)) {
      try {
        const sellerResponse = await request<MyItemDetailResponse>({
          url: `/user/my/items/${String(numericItemId)}`,
          method: 'GET',
        });
        return { ...sellerResponse, data: toItemDetailFromSeller(sellerResponse.data) };
      } catch {
        const buyerResponse = await request<BuyerItemDetailResponse>({
          url: `/user/items/${String(numericItemId)}`,
          method: 'GET',
        });
        return { ...buyerResponse, data: toItemDetailFromBuyer(buyerResponse.data) };
      }
    }
    const response = await request<BuyerItemDetailResponse>({
      url: `/user/items/${String(itemId)}`,
      method: 'GET',
    });
    return { ...response, data: toItemDetailFromBuyer(response.data) };
  },
  async getSellerItems(): Promise<ApiResponse<PagedList<ItemSummary>>> {
    const response = await request<PagedList<MyItemListItemResponse>>({
      url: '/user/my/items',
      method: 'GET',
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toItemSummaryFromSeller) },
    };
  },
  async saveItem(form: ItemForm): Promise<ApiResponse<ItemDetail>> {
    const body = {
      name: form.name,
      category: form.category,
      condition: form.condition,
      price: form.price,
      description: form.description,
      image_ids: form.images.map((image) => image.image_id),
    };
    if (form.item_id) {
      await request<{ item_id: number; status: string }>({
        url: `/user/items/${String(form.item_id)}/edit`,
        method: 'POST',
        data: body,
      });
      return await this.getItemDetail(form.item_id);
    }
    const response = await request<{ item_id: number }>({
      url: '/user/items/publish',
      method: 'POST',
      data: body,
    });
    return await this.getItemDetail(String(response.data.item_id) as ItemId);
  },
  async offShelf(itemId: ItemId): Promise<ApiResponse<{ item_id: ItemId }>> {
    const response = await request<{ item_id: number }>({
      url: `/user/items/${String(itemId)}/off_shelf`,
      method: 'POST',
    });
    return { ...response, data: { item_id: String(response.data.item_id) as ItemId } };
  },
};

export const adminApi = {
  async login(username: string, password: string): Promise<ApiResponse<AdminSession>> {
    const loginResponse = await request<AdminLoginResponse>({
      url: '/admin/login',
      method: 'POST',
      data: { username, password },
      token: null,
    });
    const profileResponse = await request<AdminProfileResponse>({
      url: '/admin/profile',
      method: 'GET',
      token: loginResponse.data.jwt,
    });
    return {
      code: 200,
      message: '登录成功',
      request_id: loginResponse.request_id || buildRequestId(),
      data: {
        jwt: loginResponse.data.jwt,
        expires_in: loginResponse.data.expires_in,
        profile: toAdminProfile(profileResponse.data),
      },
    };
  },
  async getOverview(): Promise<ApiResponse<AdminOverview>> {
    const response = await request<AdminOverviewResponse>({
      url: '/admin/statistics/overview',
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: response.data };
  },
  async getUsers(): Promise<ApiResponse<PagedList<AdminUserSummary>>> {
    const response = await request<PagedList<AdminUserSummaryResponse>>({
      url: '/admin/users',
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminUserSummary) },
    };
  },
  async getUserDetail(userId: string): Promise<ApiResponse<AdminUserDetail>> {
    const response = await request<AdminUserDetailResponse>({
      url: `/admin/users/${encodeURIComponent(userId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminUserDetail(response.data) };
  },
  async setUserStatus(userId: string, status: UserStatus): Promise<ApiResponse<AdminUserDetail>> {
    const action = status === 'banned' ? 'ban' : 'unban';
    await request<{ user_id: number; status: UserStatus }>({
      url: `/admin/users/${encodeURIComponent(userId)}/${action}`,
      method: 'POST',
      data: action === 'ban' ? { reason: '管理员手动处理', duration: -1 } : {},
      token: getAdminToken(),
    });
    return await this.getUserDetail(userId);
  },
  async getPunishments(userId: string): Promise<ApiResponse<PagedList<AdminPunishment>>> {
    const response = await request<PagedList<AdminPunishmentResponse>>({
      url: `/admin/users/${encodeURIComponent(userId)}/punishments`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminPunishment) },
    };
  },
  async getItems(): Promise<ApiResponse<PagedList<AdminItemSummary>>> {
    const response = await request<PagedList<AdminItemSummaryResponse>>({
      url: '/admin/items',
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminItemSummary) },
    };
  },
  async reviewItem(
    itemId: ItemId,
    action: 'approve' | 'reject',
  ): Promise<ApiResponse<{ item_id: ItemId }>> {
    await request<null>({
      url: `/admin/items/${String(itemId)}/review`,
      method: 'POST',
      data: { action },
      token: getAdminToken(),
    });
    return {
      code: 200,
      message: '审核已提交',
      request_id: buildRequestId(),
      data: { item_id: itemId },
    };
  },
  async offShelfItem(itemId: ItemId): Promise<ApiResponse<{ item_id: ItemId }>> {
    await request<null>({
      url: `/admin/items/${String(itemId)}/off_shelf`,
      method: 'POST',
      data: { reason: '管理员下架' },
      token: getAdminToken(),
    });
    return {
      code: 200,
      message: '商品已下架',
      request_id: buildRequestId(),
      data: { item_id: itemId },
    };
  },
  async restoreItem(itemId: ItemId): Promise<ApiResponse<{ item_id: ItemId }>> {
    await request<null>({
      url: `/admin/items/${String(itemId)}/restore`,
      method: 'POST',
      token: getAdminToken(),
    });
    return {
      code: 200,
      message: '商品已恢复',
      request_id: buildRequestId(),
      data: { item_id: itemId },
    };
  },
  async getOrders(): Promise<ApiResponse<PagedList<AdminOrderSummary>>> {
    const response = await request<PagedList<AdminOrderSummaryResponse>>({
      url: '/admin/orders',
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminOrderSummary) },
    };
  },
  async closeOrder(orderId: OrderId): Promise<ApiResponse<{ order_id: OrderId }>> {
    await request<null>({
      url: `/admin/orders/${String(orderId)}/close`,
      method: 'POST',
      data: { reason: '管理员关闭订单' },
      token: getAdminToken(),
    });
    return {
      code: 200,
      message: '订单已关闭',
      request_id: buildRequestId(),
      data: { order_id: orderId },
    };
  },
};
