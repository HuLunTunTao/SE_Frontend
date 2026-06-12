import { request } from '@/services/request';
import { useAppStore } from '@/store/app';
import type { ApiResponse, Result } from '@/types/api';
import type {
  AdminAppealDetail,
  AdminAppealSummary,
  AdminCategoryStat,
  AdminId,
  AdminItemDetail,
  AdminItemSummary,
  AdminOperationLog,
  AdminOrderDetail,
  AdminOrderSummary,
  AdminOverview,
  AdminProfile,
  AdminPunishment,
  AdminReportDetail,
  AdminReportSummary,
  AdminSession,
  AdminTrendPoint,
  AdminUserDetail,
  AdminUserOrderSummary,
  AdminUserSummary,
  AdminWalletAdjustInput,
  AdminWalletAdjustResult,
  AdminWalletBalance,
  AdminWalletTransaction,
  AppealId,
  AppealStatus,
  AuthSession,
  ImageId,
  ItemCondition,
  ItemDetail,
  ItemFilter,
  ItemForm,
  ItemId,
  ItemSummary,
  LogId,
  OrderId,
  OrderStatus,
  OrderDetail,
  OrderSummary,
  PasswordLoginPayload,
  ReportId,
  ReportStatus,
  ReportType,
  MyReport,
  ReportSubmitted,
  SmsLoginPayload,
  SellerStats,
  UserId,
  UserProfile,
  UserProfileUpdatePayload,
  UserStatus,
  VerificationAppeal,
  VerificationAppealSubmitted,
  WalletBalance,
  WalletTransaction,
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
  email: string | null;
  email_verified: boolean;
  status: 'active' | 'banned';
  banned_reason: string | null;
  banned_until: number | null;
  created_at: number;
  last_login_at: number | null;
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

type OrderCreatedResponse = {
  order_id: number;
};

// 后端订单列表/详情返回形状 (MyOrderListItemDto / MyOrderDetailDto)
type OrderApiCounterpartyResponse = {
  user_id: number;
  nickname: string;
  contact: string | null;
};

type OrderApiOrderListItemResponse = {
  order_id: number;
  item_id: number;
  item_name: string;
  item_cover: string | null;
  price: string;
  role: 'buyer' | 'seller';
  counterparty: OrderApiCounterpartyResponse;
  status: OrderStatus;
  created_at: number;
  updated_at: number;
};

type OrderApiOrderDetailResponse = OrderApiOrderListItemResponse & {
  end_reason: string | null;
  item_category: string;
  paid_at: number | null;
  payment_txn_id: string | null;
  refunded_at: number | null;
  quantity: number;
  proposed_price: string | null;
  bargain_note: string | null;
  handover_method: string | null;
  handover_location: string | null;
  remark: string | null;
  seller_note: string | null;
  shipped_at: number | null;
  shipping_method: string | null;
  shipping_location: string | null;
  shipping_note: string | null;
  shipping_evidence_image_ids: number[];
  dispute_reason: string | null;
  dispute_description: string | null;
  dispute_evidence_image_ids: number[];
  dispute_result: string | null;
  escrow_amount: string | null;
  escrow_status: string | null;
};

// 后端返回 counterparty (对方)，前端类型使用 buyer_id/seller_id 扁平字段。
// 映射规则：role=buyer 时 counterparty 是卖家；role=seller 时 counterparty 是买家。
function toOrderSummary(item: OrderApiOrderListItemResponse): OrderSummary {
  return {
    order_id: String(item.order_id) as OrderId,
    item_id: String(item.item_id) as ItemId,
    item_name: item.item_name,
    buyer_id: (item.role === 'buyer' ? '' : String(item.counterparty.user_id)) as UserId,
    buyer_name: item.role === 'buyer' ? '' : item.counterparty.nickname,
    seller_id: (item.role === 'seller' ? '' : String(item.counterparty.user_id)) as UserId,
    seller_name: item.role === 'seller' ? '' : item.counterparty.nickname,
    role: item.role,
    status: item.status,
    price: item.price,
    created_at: item.created_at,
    updated_at: item.updated_at,
  };
}

function toOrderDetail(item: OrderApiOrderDetailResponse): OrderDetail {
  return {
    ...toOrderSummary(item),
    item_cover: item.item_cover ?? '',
    item_category: item.item_category,
    contact: item.counterparty.contact,
    quantity: item.quantity,
    proposed_price: item.proposed_price,
    bargain_note: item.bargain_note,
    handover_method: item.handover_method,
    handover_location: item.handover_location,
    remark: item.remark,
    seller_note: item.seller_note,
    shipped_at: item.shipped_at,
    shipping_method: item.shipping_method,
    shipping_location: item.shipping_location,
    shipping_note: item.shipping_note,
    shipping_evidence_image_ids: item.shipping_evidence_image_ids,
    end_reason: item.end_reason,
    dispute_reason: item.dispute_reason,
    dispute_description: item.dispute_description,
    dispute_evidence_image_ids: item.dispute_evidence_image_ids,
    dispute_result: item.dispute_result,
    escrow_amount: item.escrow_amount,
    escrow_status: item.escrow_status,
    paid_at: item.paid_at,
    payment_txn_id: item.payment_txn_id,
    refunded_at: item.refunded_at,
  };
}

type WalletBalanceResponse = {
  available_balance: string;
  frozen_balance: string;
  status: string;
};

type WalletTransactionResponse = {
  id: number;
  wallet_user_id: number;
  order_id: number | null;
  type: string;
  amount: string;
  balance_after: string;
  reason: string | null;
  created_at: number;
};

type BuyerItemListItemResponse = {
  item_id: number;
  name: string;
  category: string;
  condition: string;
  price: string; // "18.50"
  trade_locations?: ItemSummary['trade_locations'];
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
  price: string; // "18.50"
  description: string;
  trade_locations?: ItemSummary['trade_locations'];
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
  gmv: string; // "18.50"
};

type AdminUserSummaryResponse = {
  user_id: number;
  nickname?: string;
  username?: string;
  status: UserStatus;
  created_at: number;
};

type AdminUserDetailResponse = AdminUserSummaryResponse & {
  open_id: string;
  avatar: string | null;
  contact: string | null;
  banned_reason: string | null;
  banned_until: number | null;
  last_login_at: number | null;
  updated_at: number | null;
  on_sale_amount: number;
  sold_amount: number;
  total_sales: string; // "18.50"
};

type AdminItemSummaryResponse = {
  item_id: number;
  name: string;
  status: ItemSummary['status'];
  price: string; // "18.50"
  created_at: number;
  category?: string;
};

type AdminOrderSummaryResponse = {
  order_id: number;
  item_id: number;
  item_name: string;
  buyer_id: number;
  seller_id: number;
  status: AdminOrderSummary['status'];
  price: string; // "18.50"
  created_at: number;
  escrow_status: string | null;
};

type AdminPunishmentResponse = {
  punishment_id: number;
  reason: string;
  duration: number;
  created_at: number;
};

type AdminItemDetailResponse = {
  item_id: number;
  name: string;
  status: ItemDetail['status'];
  price: string; // "18.50"
  created_at: number;
  seller_id: number;
  category: string;
  description: string;
  images: string[];
  condition: string;
  reviewed_by_admin_id: number | null;
};

type AdminOrderDetailResponse = {
  order_id: number;
  item_id: number;
  item_name: string;
  buyer_id: number;
  seller_id: number;
  status: AdminOrderSummary['status'];
  price: string; // "18.50"
  created_at: number;
  end_reason: string | null;
  closed_by_admin_id: number | null;
  escrow_status?: string | null;
  escrow_amount?: string | null;
  buyer_nickname?: string;
  seller_nickname?: string;
};

type AdminUserOrderListItemResponse = {
  order_id: number;
  item_id: number;
  item_name: string;
  role: 'buyer' | 'seller';
  status: AdminOrderSummary['status'];
  price: string; // "18.50"
  created_at: number;
};

type ReportListItemResponse = {
  report_id: number;
  item_id: number;
  item_name: string;
  reporter_id: number;
  reporter_nickname: string;
  reason: string;
  status: ReportStatus;
  created_at: number;
};

type ReportDetailResponse = ReportListItemResponse & {
  handled_by_admin_id: number | null;
  handled_at: number | null;
  admin_note: string | null;
  updated_at: number;
};

type AppealListItemResponse = {
  appeal_id: number;
  user_id: number;
  user_nickname: string;
  email: string;
  status: AppealStatus;
  created_at: number;
};

type AppealDetailResponse = AppealListItemResponse & {
  description: string;
  evidence_image_ids: number[];
  evidence_images: string[];
  handled_by_admin_id: number | null;
  handled_at: number | null;
  admin_note: string | null;
  updated_at: number;
};

type OperationLogResponse = {
  log_id: number;
  admin_id: number;
  operation: string;
  target_type: string;
  target_id: number;
  meta: Record<string, unknown> | null;
  created_at: number;
};

type TrendPointResponse = {
  ts: number;
  value: number;
};

type CategoryStatResponse = {
  category: string;
  item_count: number;
  gmv: string; // "18.50"
};

type MyItemListItemResponse = {
  item_id: number;
  name: string;
  category: string;
  condition: string;
  price: string; // "18.50"
  trade_locations?: ItemSummary['trade_locations'];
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
  price: string; // "18.50"
  description: string;
  trade_locations?: ItemSummary['trade_locations'];
  images: string[];
  image_ids: number[];
  status: ItemDetail['status'];
  off_shelf_reason: string | null;
  off_shelf_previous_status: ItemStatus | null;
  reviewed_by_admin_id: number | null;
  template_fields?: Record<string, unknown> | null;
  custom_fields?: Record<string, unknown> | null;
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
  email: profile.email,
  email_verified: profile.email_verified,
  roles: role === 'user' ? ['buyer', 'seller'] : ['buyer'],
  auth_role: role,
  status: profile.status,
  banned_reason: profile.banned_reason,
  banned_until: profile.banned_until,
  created_at: profile.created_at,
  last_login_at: profile.last_login_at,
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
  open_id: user.open_id,
  avatar: user.avatar,
  contact: user.contact,
  banned_reason: user.banned_reason,
  banned_until: user.banned_until,
  last_login_at: user.last_login_at,
  updated_at: user.updated_at,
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
  buyer_id: String(order.buyer_id) as UserId,
  seller_id: String(order.seller_id) as UserId,
  status: order.status,
  price: order.price,
  created_at: order.created_at,
  escrow_status: order.escrow_status ?? null,
});

const toAdminPunishment = (record: AdminPunishmentResponse): AdminPunishment => ({
  punishment_id: String(record.punishment_id),
  reason: record.reason,
  duration: record.duration,
  created_at: record.created_at,
});

const toAdminItemDetail = (item: AdminItemDetailResponse): AdminItemDetail => ({
  ...toAdminItemSummary({
    item_id: item.item_id,
    name: item.name,
    status: item.status,
    price: item.price,
    created_at: item.created_at,
  }),
  seller_id: String(item.seller_id) as UserId,
  category: item.category,
  description: item.description,
  images: item.images,
  condition: item.condition as ItemCondition,
  reviewed_by_admin_id:
    item.reviewed_by_admin_id === null ? null : (String(item.reviewed_by_admin_id) as AdminId),
});

const toAdminOrderDetail = (order: AdminOrderDetailResponse): AdminOrderDetail => ({
  ...toAdminOrderSummary({
    order_id: order.order_id,
    item_id: order.item_id,
    item_name: order.item_name,
    buyer_id: order.buyer_id,
    seller_id: order.seller_id,
    status: order.status,
    price: order.price,
    created_at: order.created_at,
    escrow_status: order.escrow_status ?? null,
  }),
  end_reason: order.end_reason,
  closed_by_admin_id:
    order.closed_by_admin_id === null ? null : (String(order.closed_by_admin_id) as AdminId),
  escrow_amount: order.escrow_amount ?? null,
  buyer_nickname: order.buyer_nickname ?? '',
  seller_nickname: order.seller_nickname ?? '',
});

const toAdminUserOrderSummary = (order: AdminUserOrderListItemResponse): AdminUserOrderSummary => ({
  order_id: String(order.order_id) as OrderId,
  item_id: String(order.item_id) as ItemId,
  item_name: order.item_name,
  role: order.role,
  status: order.status,
  price: order.price,
  created_at: order.created_at,
});

const toAdminReportSummary = (report: ReportListItemResponse): AdminReportSummary => ({
  report_id: String(report.report_id) as ReportId,
  item_id: String(report.item_id) as ItemId,
  item_name: report.item_name,
  reporter_id: String(report.reporter_id) as UserId,
  reporter_nickname: report.reporter_nickname,
  reason: report.reason,
  status: report.status,
  created_at: report.created_at,
});

const toAdminReportDetail = (report: ReportDetailResponse): AdminReportDetail => ({
  ...toAdminReportSummary(report),
  handled_by_admin_id:
    report.handled_by_admin_id === null ? null : (String(report.handled_by_admin_id) as AdminId),
  handled_at: report.handled_at,
  admin_note: report.admin_note,
  updated_at: report.updated_at,
});

const toAdminAppealSummary = (appeal: AppealListItemResponse): AdminAppealSummary => ({
  appeal_id: String(appeal.appeal_id) as AppealId,
  user_id: String(appeal.user_id) as UserId,
  user_nickname: appeal.user_nickname,
  email: appeal.email,
  status: appeal.status,
  created_at: appeal.created_at,
});

const toAdminAppealDetail = (appeal: AppealDetailResponse): AdminAppealDetail => ({
  ...toAdminAppealSummary(appeal),
  description: appeal.description,
  evidence_image_ids: appeal.evidence_image_ids.map((id) => id as ImageId),
  evidence_images: appeal.evidence_images,
  handled_by_admin_id:
    appeal.handled_by_admin_id === null ? null : (String(appeal.handled_by_admin_id) as AdminId),
  handled_at: appeal.handled_at,
  admin_note: appeal.admin_note,
  updated_at: appeal.updated_at,
});

const toAdminOperationLog = (log: OperationLogResponse): AdminOperationLog => ({
  log_id: String(log.log_id) as LogId,
  admin_id: String(log.admin_id) as AdminId,
  operation: log.operation,
  target_type: log.target_type,
  target_id: log.target_id,
  meta: log.meta,
  created_at: log.created_at,
});

const toAdminTrendPoint = (point: TrendPointResponse): AdminTrendPoint => ({
  ts: point.ts,
  value: point.value,
});

const toAdminCategoryStat = (stat: CategoryStatResponse): AdminCategoryStat => ({
  category: stat.category,
  item_count: stat.item_count,
  gmv: stat.gmv,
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
  async loginWithDevIdentity(
    payload: number | { user_id?: number; username?: string; password?: string },
  ): Promise<ApiResponse<AuthSession>> {
    const data = typeof payload === 'number' ? { user_id: payload } : payload;
    const loginResponse = await request<LoginResponse>({
      url: '/user/dev-login',
      method: 'POST',
      data,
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
  async loginWithPassword(payload: PasswordLoginPayload): Promise<ApiResponse<AuthSession>> {
    const loginResponse = await request<LoginResponse>({
      url: '/user/dev-login',
      method: 'POST',
      data: { username: payload.username, password: payload.password },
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
      message: '密码登录成功',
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
  async logout(token?: string): Promise<ApiResponse<{ success: boolean }>> {
    return await request<{ success: boolean }>({
      url: '/user/logout',
      method: 'POST',
      ...(token === undefined ? {} : { token }),
      authScope: 'none',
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
  condition: item.condition as ItemCondition,
  price: item.price,
  trade_locations: item.trade_locations ?? [],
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
    trade_locations: item.trade_locations ?? [],
  }),
  description: item.description,
  images: item.images,
  contact: item.seller.contact ?? '',
});

const toItemSummaryFromSeller = (item: MyItemListItemResponse): ItemSummary => ({
  item_id: String(item.item_id) as ItemId,
  seller_id: '' as UserId,
  seller_name: '',
  name: item.name,
  category: item.category,
  condition: item.condition as ItemCondition,
  price: item.price,
  trade_locations: item.trade_locations ?? [],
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
    trade_locations: item.trade_locations ?? [],
  }),
  description: item.description,
  images: item.images,
  image_ids: item.image_ids.map((imageId) => imageId as ImageId),
  contact: '',
  off_shelf_reason: item.off_shelf_reason,
  off_shelf_previous_status: item.off_shelf_previous_status,
  template_fields: item.template_fields,
  custom_fields: item.custom_fields,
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
        condition: filter.condition || null,
        min_price: filter.minPrice !== null ? filter.minPrice.toFixed(2) : null,
        max_price: filter.maxPrice !== null ? filter.maxPrice.toFixed(2) : null,
        sort: filter.sortBy === 'latest' ? 'newest' : filter.sortBy,
        trade_location: filter.tradeLocations.length === 0 ? null : filter.tradeLocations.join(','),
      })}`,
      method: 'GET',
      token: null,
      authScope: 'none',
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toItemSummaryFromBuyer) },
    };
  },
  async getItemDetail(itemId: ItemId): Promise<ApiResponse<ItemDetail>> {
    const response = await request<BuyerItemDetailResponse>({
      url: `/user/items/${String(itemId)}`,
      method: 'GET',
      token: null,
      authScope: 'none',
    });
    return { ...response, data: toItemDetailFromBuyer(response.data) };
  },
  async getSellerItemDetail(itemId: ItemId): Promise<ApiResponse<ItemDetail>> {
    const response = await request<MyItemDetailResponse>({
      url: `/user/my/items/${String(itemId)}`,
      method: 'GET',
    });
    return { ...response, data: toItemDetailFromSeller(response.data) };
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
      trade_locations: form.trade_locations,
    };
    if (form.item_id) {
      await request<{ item_id: number; status: string }>({
        url: `/user/items/${String(form.item_id)}/edit`,
        method: 'POST',
        data: body,
      });
      return await this.getSellerItemDetail(form.item_id);
    }
    const response = await request<{ item_id: number }>({
      url: '/user/items/publish',
      method: 'POST',
      data: body,
    });
    return await this.getSellerItemDetail(String(response.data.item_id) as ItemId);
  },
  async offShelf(itemId: ItemId): Promise<ApiResponse<{ item_id: ItemId }>> {
    const response = await request<{ item_id: number }>({
      url: `/user/items/${String(itemId)}/off_shelf`,
      method: 'POST',
    });
    return { ...response, data: { item_id: String(response.data.item_id) as ItemId } };
  },
};

export const orderApi = {
  async createOrder(itemId: ItemId): Promise<Result<ApiResponse<{ order_id: OrderId }>>> {
    try {
      const response = await request<OrderCreatedResponse>({
        url: '/user/orders/create',
        method: 'POST',
        data: { item_id: Number(itemId) },
      });
      return [
        null,
        {
          ...response,
          data: { order_id: String(response.data.order_id) as OrderId },
        },
      ];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async getWallet(): Promise<Result<ApiResponse<WalletBalance>>> {
    try {
      const response = await request<WalletBalanceResponse>({
        url: '/user/wallet',
        method: 'GET',
      });
      return [
        null,
        {
          ...response,
          data: response.data,
        },
      ];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async getWalletTransactions(params?: {
    type?: string;
    page?: number;
    page_size?: number;
  }): Promise<Result<ApiResponse<PagedList<WalletTransaction>>>> {
    try {
      const response = await request<PagedList<WalletTransactionResponse>>({
        url: '/user/wallet/transactions',
        method: 'GET',
        data: params,
      });
      return [
        null,
        {
          ...response,
          data: {
            list: response.data.list.map((t) => ({
              id: t.id,
              wallet_user_id: t.wallet_user_id,
              order_id: t.order_id,
              type: t.type as WalletTransaction['type'],
              amount: t.amount,
              balance_after: t.balance_after,
              reason: t.reason,
              created_at: t.created_at,
            })),
            pagination: response.data.pagination,
          },
        },
      ];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async payOrder(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    try {
      const response = await request<OrderApiOrderDetailResponse>({
        url: `/user/orders/${String(orderId)}/pay`,
        method: 'POST',
      });
      return [null, { ...response, data: toOrderDetail(response.data) }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async getOrders(role: 'buyer' | 'seller', params?: { status?: string; page?: number; page_size?: number }): Promise<ApiResponse<PagedList<OrderSummary>>> {
    const response = await request<PagedList<OrderApiOrderListItemResponse>>({
      url: '/user/my/orders',
      method: 'GET',
      data: { role, ...(params?.status ? { status: params.status } : {}), page: params?.page ?? 1, page_size: params?.page_size ?? 20 },
    });
    return {
      ...response,
      data: {
        list: response.data.list.map(toOrderSummary),
        pagination: response.data.pagination,
      },
    };
  },
  async getOrderDetail(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    try {
      const response = await request<OrderApiOrderDetailResponse>({
        url: `/user/orders/${String(orderId)}`,
        method: 'GET',
      });
      return [null, { ...response, data: toOrderDetail(response.data) }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async cancelOrder(orderId: OrderId, reason?: string): Promise<Result<ApiResponse<OrderDetail>>> {
    try {
      const response = await request<OrderApiOrderDetailResponse>({
        url: `/user/orders/${String(orderId)}/cancel`,
        method: 'POST',
        data: reason ? { reason } : undefined,
      });
      return [null, { ...response, data: toOrderDetail(response.data) }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async shipOrder(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    try {
      const response = await request<OrderApiOrderDetailResponse>({
        url: `/user/orders/${String(orderId)}/ship`,
        method: 'POST',
      });
      return [null, { ...response, data: toOrderDetail(response.data) }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async confirmReceipt(orderId: OrderId): Promise<Result<ApiResponse<OrderDetail>>> {
    try {
      const response = await request<OrderApiOrderDetailResponse>({
        url: `/user/orders/${String(orderId)}/confirm_receipt`,
        method: 'POST',
      });
      return [null, { ...response, data: toOrderDetail(response.data) }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async dispute(
    orderId: OrderId,
    data: { dispute_reason: string; description?: string; evidence_image_ids?: number[] },
  ): Promise<Result<ApiResponse<OrderDetail>>> {
    try {
      const response = await request<OrderApiOrderDetailResponse>({
        url: `/user/orders/${String(orderId)}/dispute`,
        method: 'POST',
        data,
      });
      return [null, { ...response, data: toOrderDetail(response.data) }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async submitReview(
    orderId: OrderId,
    data: { description_score: number; communication_score: number; fulfillment_score: number; content: string },
  ): Promise<Result<ApiResponse<unknown>>> {
    try {
      const response = await request<unknown>({
        url: `/user/orders/${String(orderId)}/review`,
        method: 'POST',
        data,
      });
      return [null, response];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
  async listMyReviews(params?: { page?: number; page_size?: number }): Promise<ApiResponse<PagedList<unknown>>> {
    const response = await request<PagedList<unknown>>({
      url: '/user/my/reviews',
      method: 'GET',
      data: params,
    });
    return response;
  },
};

type SellerStatsResponse = {
  on_sale_count: number;
  off_shelf_count: number;
  completed_order_count: number;
  total_gmv: string;
  in_progress_order_count: number;
};

export const sellerApi = {
  async getStats(): Promise<Result<ApiResponse<SellerStats>>> {
    try {
      const response = await request<SellerStatsResponse>({
        url: '/user/my/statistics',
        method: 'GET',
      });
      return [null, { ...response, data: response.data }];
    } catch (error) {
      return [error instanceof Error ? error : new Error('network_error'), null];
    }
  },
};

export const adminApi = {
  // ─── Auth & session ────────────────────────────────────────────────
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
  async logout(): Promise<ApiResponse<null>> {
    try {
      return await request<null>({
        url: '/admin/logout',
        method: 'POST',
        token: getAdminToken(),
      });
    } catch {
      return { code: 200, message: 'ok', request_id: buildRequestId(), data: null };
    }
  },
  async getProfile(): Promise<ApiResponse<AdminProfile>> {
    const response = await request<AdminProfileResponse>({
      url: '/admin/profile',
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminProfile(response.data) };
  },
  async changePassword(payload: {
    old_password: string;
    new_password: string;
  }): Promise<ApiResponse<null>> {
    return await request<null>({
      url: '/admin/change_password',
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },
  async registerAdmin(payload: {
    username: string;
    password: string;
  }): Promise<ApiResponse<{ admin_id: number; username: string; created_at: number }>> {
    return await request<{ admin_id: number; username: string; created_at: number }>({
      url: '/admin/register',
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },
  async deleteAdmin(adminId: AdminId): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/${String(adminId)}/delete`,
      method: 'POST',
      token: getAdminToken(),
    });
  },

  // ─── Users ─────────────────────────────────────────────────────────
  async getUsers(query?: {
    status?: UserStatus;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminUserSummary>>> {
    const response = await request<PagedList<AdminUserSummaryResponse>>({
      url: `/admin/users${buildQuery({
        status: query?.status ?? null,
        keyword: query?.keyword ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminUserSummary) },
    };
  },
  async getUserDetail(userId: UserId): Promise<ApiResponse<AdminUserDetail>> {
    const response = await request<AdminUserDetailResponse>({
      url: `/admin/users/${String(userId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminUserDetail(response.data) };
  },
  async banUser(
    userId: UserId,
    payload: { reason: string; duration: number },
  ): Promise<ApiResponse<{ user_id: number; status: 'banned'; banned_until: number | null }>> {
    return await request<{ user_id: number; status: 'banned'; banned_until: number | null }>({
      url: `/admin/users/${String(userId)}/ban`,
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },
  async unbanUser(userId: UserId): Promise<ApiResponse<{ user_id: number; status: 'active' }>> {
    return await request<{ user_id: number; status: 'active' }>({
      url: `/admin/users/${String(userId)}/unban`,
      method: 'POST',
      token: getAdminToken(),
    });
  },
  async getUserPunishments(
    userId: UserId,
    query?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<AdminPunishment>>> {
    const response = await request<PagedList<AdminPunishmentResponse>>({
      url: `/admin/users/${String(userId)}/punishments${buildQuery({
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminPunishment) },
    };
  },
  async getUserItems(
    userId: UserId,
    query?: { status?: string; keyword?: string; page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<AdminItemSummary>>> {
    const response = await request<PagedList<AdminItemSummaryResponse>>({
      url: `/admin/users/${String(userId)}/items${buildQuery({
        status: query?.status ?? null,
        keyword: query?.keyword ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminItemSummary) },
    };
  },
  async getUserOrders(
    userId: UserId,
    query?: { role?: string; page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<AdminUserOrderSummary>>> {
    const response = await request<PagedList<AdminUserOrderListItemResponse>>({
      url: `/admin/users/${String(userId)}/orders${buildQuery({
        role: query?.role ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminUserOrderSummary) },
    };
  },

  // ─── Items ─────────────────────────────────────────────────────────
  async getItems(query?: {
    status?: string;
    category?: string;
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminItemSummary>>> {
    const response = await request<PagedList<AdminItemSummaryResponse>>({
      url: `/admin/items${buildQuery({
        status: query?.status ?? null,
        category: query?.category ?? null,
        keyword: query?.keyword ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminItemSummary) },
    };
  },
  async getItemDetail(itemId: ItemId): Promise<ApiResponse<AdminItemDetail>> {
    const response = await request<AdminItemDetailResponse>({
      url: `/admin/items/${String(itemId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminItemDetail(response.data) };
  },
  async reviewItem(
    itemId: ItemId,
    payload: { action: 'approve' | 'reject'; reason?: string },
  ): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/items/${String(itemId)}/review`,
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },
  async offShelfItem(itemId: ItemId, reason?: string): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/items/${String(itemId)}/off_shelf`,
      method: 'POST',
      data: { reason },
      token: getAdminToken(),
    });
  },
  async restoreItem(itemId: ItemId): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/items/${String(itemId)}/restore`,
      method: 'POST',
      token: getAdminToken(),
    });
  },

  // ─── Orders ────────────────────────────────────────────────────────
  async getOrders(query?: {
    status?: OrderStatus | 'all';
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminOrderSummary>>> {
    const response = await request<PagedList<AdminOrderSummaryResponse>>({
      url: `/admin/orders${buildQuery({
        status: query?.status ?? null,
        keyword: query?.keyword ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminOrderSummary) },
    };
  },
  async getOrderDetail(orderId: OrderId): Promise<ApiResponse<AdminOrderDetail>> {
    const response = await request<AdminOrderDetailResponse>({
      url: `/admin/orders/${String(orderId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminOrderDetail(response.data) };
  },
  async closeOrder(orderId: OrderId, reason: string): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/orders/${String(orderId)}/close`,
      method: 'POST',
      data: { reason },
      token: getAdminToken(),
    });
  },

  // ─── Reports ───────────────────────────────────────────────────────
  async getReports(query?: {
    status?: ReportStatus | 'all';
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminReportSummary>>> {
    const response = await request<PagedList<ReportListItemResponse>>({
      url: `/admin/reports${buildQuery({
        status: query?.status ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminReportSummary) },
    };
  },
  async getReportDetail(reportId: ReportId): Promise<ApiResponse<AdminReportDetail>> {
    const response = await request<ReportDetailResponse>({
      url: `/admin/reports/${String(reportId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminReportDetail(response.data) };
  },
  async handleReport(
    reportId: ReportId,
    payload: { action: 'accept' | 'reject'; note?: string },
  ): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/reports/${String(reportId)}/handle`,
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },

  // ─── Appeals ───────────────────────────────────────────────────────
  async getAppeals(query?: {
    status?: AppealStatus | 'all';
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminAppealSummary>>> {
    const response = await request<PagedList<AppealListItemResponse>>({
      url: `/admin/appeals${buildQuery({
        status: query?.status ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminAppealSummary) },
    };
  },
  async getAppealDetail(appealId: AppealId): Promise<ApiResponse<AdminAppealDetail>> {
    const response = await request<AppealDetailResponse>({
      url: `/admin/appeals/${String(appealId)}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: toAdminAppealDetail(response.data) };
  },
  async handleAppeal(
    appealId: AppealId,
    payload: { action: 'approve' | 'reject'; admin_note?: string },
  ): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/appeals/${String(appealId)}/handle`,
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
  },

  // ─── Operation logs ────────────────────────────────────────────────
  async getOperationLogs(query?: {
    action?: string;
    target_type?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<AdminOperationLog>>> {
    const response = await request<PagedList<OperationLogResponse>>({
      url: `/admin/operation_logs${buildQuery({
        action: query?.action ?? null,
        target_type: query?.target_type ?? null,
        page: query?.page ?? null,
        page_size: query?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toAdminOperationLog) },
    };
  },

  // ─── Statistics ────────────────────────────────────────────────────
  async getOverview(range: {
    start_date: number;
    end_date: number;
  }): Promise<ApiResponse<AdminOverview>> {
    const response = await request<AdminOverviewResponse>({
      url: `/admin/statistics/overview${buildQuery({
        start_date: range.start_date,
        end_date: range.end_date,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: response.data };
  },
  async getTrends(query: {
    metric: 'new_users' | 'new_items' | 'completed_orders' | 'gmv';
    granularity: 'day' | 'week' | 'month';
    start_date: number;
    end_date: number;
  }): Promise<ApiResponse<AdminTrendPoint[]>> {
    const response = await request<TrendPointResponse[]>({
      url: `/admin/statistics/trends${buildQuery({
        metric: query.metric,
        granularity: query.granularity,
        start_date: query.start_date,
        end_date: query.end_date,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: response.data.map(toAdminTrendPoint) };
  },
  async getCategories(query: {
    start_date: number;
    end_date: number;
    limit?: number;
  }): Promise<ApiResponse<AdminCategoryStat[]>> {
    const response = await request<CategoryStatResponse[]>({
      url: `/admin/statistics/categories${buildQuery({
        start_date: query.start_date,
        end_date: query.end_date,
        limit: query.limit ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
    return { ...response, data: response.data.map(toAdminCategoryStat) };
  },
  // ─── Wallet management ──────────────────────────────────────────
  async getUserWallet(userId: number): Promise<ApiResponse<AdminWalletBalance>> {
    const response = await request<AdminWalletBalance>({
      url: `/admin/users/${userId}/wallet`,
      method: 'GET',
      token: getAdminToken(),
    });
    return response;
  },
  async getUserWalletTransactions(
    userId: number,
    params?: { type?: string; order_id?: number; page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<AdminWalletTransaction>>> {
    const response = await request<PagedList<AdminWalletTransaction>>({
      url: `/admin/users/${userId}/wallet/transactions`,
      method: 'GET',
      data: params as Record<string, unknown>,
      token: getAdminToken(),
    });
    return response;
  },
  async adjustWallet(
    userId: number,
    payload: AdminWalletAdjustInput,
  ): Promise<ApiResponse<AdminWalletAdjustResult>> {
    const response = await request<AdminWalletAdjustResult>({
      url: `/admin/users/${userId}/wallet/adjust`,
      method: 'POST',
      data: payload as unknown as Record<string, unknown>,
      token: getAdminToken(),
    });
    return response;
  },

  // ─── Dispute management ────────────────────────────────────────────
  async markDisputed(
    orderId: OrderId,
    reason: string,
  ): Promise<ApiResponse<AdminOrderDetail>> {
    const response = await request<AdminOrderDetailResponse>({
      url: `/admin/orders/${String(orderId)}/mark_disputed`,
      method: 'POST',
      data: { reason },
      token: getAdminToken(),
    });
    return { ...response, data: toAdminOrderDetail(response.data) };
  },
  async resolveDispute(
    orderId: OrderId,
    payload: {
      dispute_result: 'rejected_continue' | 'complete_order' | 'refund_buyer' | 'platform_closed';
      admin_note?: string;
      fund_action?: 'refund_buyer' | 'complete_order';
    },
  ): Promise<ApiResponse<AdminOrderDetail>> {
    const response = await request<AdminOrderDetailResponse>({
      url: `/admin/orders/${String(orderId)}/resolve_dispute`,
      method: 'POST',
      data: payload,
      token: getAdminToken(),
    });
    return { ...response, data: toAdminOrderDetail(response.data) };
  },

  // ─── Review management ─────────────────────────────────────────────
  async getReviews(params?: {
    status?: 'normal' | 'hidden';
    keyword?: string;
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<unknown>>> {
    return await request<PagedList<unknown>>({
      url: `/admin/reviews${buildQuery({
        status: params?.status ?? null,
        keyword: params?.keyword ?? null,
        page: params?.page ?? null,
        page_size: params?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
  },
  async hideReview(
    reviewId: number,
    reason?: string,
  ): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/reviews/${reviewId}/hide`,
      method: 'POST',
      data: reason ? { reason } : undefined,
      token: getAdminToken(),
    });
  },
  async restoreReview(reviewId: number): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/reviews/${reviewId}/restore`,
      method: 'POST',
      token: getAdminToken(),
    });
  },

  // ─── Conversation management ───────────────────────────────────────
  async listOrderConversations(
    orderId: number,
    params?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<unknown>>> {
    return await request<PagedList<unknown>>({
      url: `/admin/orders/${orderId}/conversations${buildQuery({
        page: params?.page ?? null,
        page_size: params?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
  },
  async listConversationMessages(
    orderId: number,
    conversationId: number,
    params?: { page?: number; page_size?: number },
  ): Promise<ApiResponse<PagedList<unknown>>> {
    return await request<PagedList<unknown>>({
      url: `/admin/orders/${orderId}/conversations/${conversationId}/messages${buildQuery({
        page: params?.page ?? null,
        page_size: params?.page_size ?? null,
      })}`,
      method: 'GET',
      token: getAdminToken(),
    });
  },
  async hideMessage(
    orderId: number,
    conversationId: number,
    messageId: number,
    reason?: string,
  ): Promise<ApiResponse<null>> {
    return await request<null>({
      url: `/admin/orders/${orderId}/conversations/${conversationId}/messages/${messageId}/hide`,
      method: 'POST',
      data: reason ? { reason } : undefined,
      token: getAdminToken(),
    });
  },
};

// ─── 会话与消息 ────────────────────────────────────────────────────────

export const conversationApi = {
  async listConversations(page?: number, pageSize?: number) {
    return request<{ list: import('@/types/models').ConversationSummary[]; pagination: import('@/types/api').Pagination }>({
      url: `/user/conversations${buildQuery({ page: page ?? 1, page_size: pageSize ?? 20 })}`,
      method: 'GET',
    });
  },
  async getMessages(conversationId: number, page?: number, pageSize?: number) {
    return request<{ list: import('@/types/models').MessageItem[]; pagination: import('@/types/api').Pagination }>({
      url: `/user/conversations/${conversationId}/messages${buildQuery({ page: page ?? 1, page_size: pageSize ?? 50 })}`,
      method: 'GET',
    });
  },
  async sendMessage(conversationId: number, kind: 'text' | 'image', content?: string, imageId?: number) {
    const body: Record<string, unknown> = { kind };
    if (kind === 'text') body.content = content;
    if (kind === 'image') body.image_id = imageId;
    return request<import('@/types/models').MessageItem>({
      url: `/user/conversations/${conversationId}/messages`,
      method: 'POST',
      data: body,
    });
  },
  async startConversation(peerUserId: number, itemId?: number) {
    const body: Record<string, unknown> = { peer_user_id: peerUserId };
    if (itemId) body.item_id = itemId;
    return request<import('@/types/models').ConversationSummary>({
      url: '/user/conversations/start',
      method: 'POST',
      data: body,
    });
  },
  async markRead(conversationId: number) {
    return request<null>({
      url: `/user/conversations/${conversationId}/read`,
      method: 'POST',
    });
  },
};

// ─── 用户举报 ──────────────────────────────────────────────────────────

type MyReportResponse = {
  report_id: number;
  item_id: number;
  item_name: string;
  reason: string;
  report_type: string | null;
  status: ReportStatus;
  created_at: number;
};

type ReportSubmittedResponse = {
  report_id: number;
  item_id: number;
  report_type: string | null;
  status: Extract<ReportStatus, 'pending'>;
  created_at: number;
};

const toMyReport = (r: MyReportResponse): MyReport => ({
  report_id: String(r.report_id) as ReportId,
  item_id: String(r.item_id) as ItemId,
  item_name: r.item_name,
  reason: r.reason,
  report_type: r.report_type as ReportType | null,
  status: r.status,
  created_at: r.created_at,
});

const toReportSubmitted = (r: ReportSubmittedResponse): ReportSubmitted => ({
  report_id: String(r.report_id) as ReportId,
  status: r.status,
  created_at: r.created_at,
});

export const reportApi = {
  async submitReport(
    itemId: ItemId,
    data: { reason: string; report_type?: string; evidence_image_ids?: number[] },
  ): Promise<ApiResponse<ReportSubmitted>> {
    const response = await request<ReportSubmittedResponse>({
      url: `/user/items/${String(itemId)}/report`,
      method: 'POST',
      data,
    });
    return { ...response, data: toReportSubmitted(response.data) };
  },
  async getMyReports(params?: {
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<MyReport>>> {
    const response = await request<PagedList<MyReportResponse>>({
      url: '/user/my/reports',
      method: 'GET',
      data: params as Record<string, unknown>,
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toMyReport) },
    };
  },
};
