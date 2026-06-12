import type {
  AppealStatus,
  ItemDetail,
  ItemStatus,
  ItemSummary,
  AdminOrderSummary,
  OrderStatus,
  ReportStatus,
  UserStatus,
} from '@/types/models';

// ─── Shared helper types ────────────────────────────────────────────────

export type LoginRole = 'guest' | 'user' | 'verified';
export type UserAuthRole = 'guest' | 'user';

// ─── Auth ───────────────────────────────────────────────────────────────

export type LoginResponse = {
  jwt: string;
  expires_in: number;
  user_id: number;
  is_new_user: boolean;
  role: LoginRole;
};

export type UserProfileResponse = {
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

export type EmailSendCodeResponse = {
  email: string;
  cooldown_seconds: number;
  expires_in: number;
};

export type EmailVerifyResponse = {
  jwt: string;
  expires_in: number;
  user_id: number;
  role: 'user';
  email: string;
  email_verified_at: number;
};

// ─── Appeal ─────────────────────────────────────────────────────────────

export type VerificationAppealResponse = {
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

export type VerificationAppealSubmittedResponse = {
  appeal_id: number;
  status: Extract<AppealStatus, 'pending'>;
  created_at: number;
};

// ─── Order ──────────────────────────────────────────────────────────────

export type OrderCreatedResponse = {
  order_id: number;
};

/** 后端订单列表/详情返回形状 (MyOrderListItemDto / MyOrderDetailDto) */
export type OrderApiCounterpartyResponse = {
  user_id: number;
  nickname: string;
  contact: string | null;
};

export type OrderApiOrderListItemResponse = {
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

export type OrderApiOrderDetailResponse = OrderApiOrderListItemResponse & {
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

// ─── Wallet ─────────────────────────────────────────────────────────────

export type WalletBalanceResponse = {
  available_balance: string;
  frozen_balance: string;
  status: string;
};

export type WalletTransactionResponse = {
  id: number;
  wallet_user_id: number;
  order_id: number | null;
  type: string;
  amount: string;
  balance_after: string;
  reason: string | null;
  created_at: number;
};

// ─── Buyer items ────────────────────────────────────────────────────────

export type BuyerItemListItemResponse = {
  item_id: number;
  name: string;
  category: string;
  condition: string;
  price: string;
  trade_locations?: ItemSummary['trade_locations'];
  cover_image: string | null;
  status: ItemSummary['status'];
  seller_id: number;
  seller_nickname: string;
  created_at: number;
};

export type BuyerItemDetailResponse = {
  item_id: number;
  name: string;
  category: string;
  condition: string;
  price: string;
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

// ─── Seller items ───────────────────────────────────────────────────────

export type MyItemListItemResponse = {
  item_id: number;
  name: string;
  category: string;
  condition: string;
  price: string;
  trade_locations?: ItemSummary['trade_locations'];
  cover_image: string | null;
  status: ItemSummary['status'];
  created_at: number;
  updated_at: number;
};

export type MyItemDetailResponse = {
  item_id: number;
  name: string;
  category: string;
  condition: string;
  price: string;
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

export type SellerStatsResponse = {
  on_sale_count: number;
  off_shelf_count: number;
  completed_order_count: number;
  total_gmv: string;
  in_progress_order_count: number;
};

// ─── Admin ──────────────────────────────────────────────────────────────

export type AdminProfileResponse = {
  admin_id: number;
  username: string;
  created_at: number;
  last_login_at: number | null;
};

export type AdminLoginResponse = {
  jwt: string;
  expires_in: number;
};

export type AdminOverviewResponse = {
  new_users: number;
  new_items: number;
  completed_orders: number;
  gmv: string;
};

export type AdminUserSummaryResponse = {
  user_id: number;
  nickname?: string;
  username?: string;
  status: UserStatus;
  created_at: number;
};

export type AdminUserDetailResponse = AdminUserSummaryResponse & {
  open_id: string;
  avatar: string | null;
  contact: string | null;
  banned_reason: string | null;
  banned_until: number | null;
  last_login_at: number | null;
  updated_at: number | null;
  on_sale_amount: number;
  sold_amount: number;
  total_sales: string;
};

export type AdminItemSummaryResponse = {
  item_id: number;
  name: string;
  status: ItemSummary['status'];
  price: string;
  created_at: number;
  category?: string;
};

export type AdminOrderSummaryResponse = {
  order_id: number;
  item_id: number;
  item_name: string;
  buyer_id: number;
  seller_id: number;
  status: AdminOrderSummary['status'];
  price: string;
  created_at: number;
  escrow_status: string | null;
};

export type AdminPunishmentResponse = {
  punishment_id: number;
  reason: string;
  duration: number;
  created_at: number;
};

export type AdminItemDetailResponse = {
  item_id: number;
  name: string;
  status: ItemDetail['status'];
  price: string;
  created_at: number;
  seller_id: number;
  category: string;
  description: string;
  images: string[];
  condition: string;
  reviewed_by_admin_id: number | null;
};

export type AdminOrderDetailResponse = {
  order_id: number;
  item_id: number;
  item_name: string;
  buyer_id: number;
  seller_id: number;
  status: AdminOrderSummary['status'];
  price: string;
  created_at: number;
  end_reason: string | null;
  closed_by_admin_id: number | null;
  escrow_status?: string | null;
  escrow_amount?: string | null;
  buyer_nickname?: string;
  seller_nickname?: string;
};

export type AdminUserOrderListItemResponse = {
  order_id: number;
  item_id: number;
  item_name: string;
  role: 'buyer' | 'seller';
  status: AdminOrderSummary['status'];
  price: string;
  created_at: number;
};

export type ReportListItemResponse = {
  report_id: number;
  item_id: number;
  item_name: string;
  reporter_id: number;
  reporter_nickname: string;
  reason: string;
  status: ReportStatus;
  created_at: number;
};

export type ReportDetailResponse = ReportListItemResponse & {
  handled_by_admin_id: number | null;
  handled_at: number | null;
  admin_note: string | null;
  updated_at: number;
};

export type AppealListItemResponse = {
  appeal_id: number;
  user_id: number;
  user_nickname: string;
  email: string;
  status: AppealStatus;
  created_at: number;
};

export type AppealDetailResponse = AppealListItemResponse & {
  description: string;
  evidence_image_ids: number[];
  evidence_images: string[];
  handled_by_admin_id: number | null;
  handled_at: number | null;
  admin_note: string | null;
  updated_at: number;
};

export type OperationLogResponse = {
  log_id: number;
  admin_id: number;
  operation: string;
  target_type: string;
  target_id: number;
  meta: Record<string, unknown> | null;
  created_at: number;
};

export type TrendPointResponse = {
  ts: number;
  value: number;
};

export type CategoryStatResponse = {
  category: string;
  item_count: number;
  gmv: string;
};

// ─── Reports ────────────────────────────────────────────────────────────

export type MyReportResponse = {
  report_id: number;
  item_id: number;
  item_name: string;
  reason: string;
  report_type: string | null;
  status: ReportStatus;
  created_at: number;
};

export type ReportSubmittedResponse = {
  report_id: number;
  item_id: number;
  report_type: string | null;
  status: Extract<ReportStatus, 'pending'>;
  created_at: number;
};
