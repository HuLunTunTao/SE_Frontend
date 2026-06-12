import { useAppStore } from '@/store/app';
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
  AdminProfile,
  AdminPunishment,
  AdminReportDetail,
  AdminReportSummary,
  AdminTrendPoint,
  AdminUserDetail,
  AdminUserOrderSummary,
  AdminUserSummary,
  AppealId,
  ImageId,
  ItemCondition,
  ItemDetail,
  ItemId,
  ItemSummary,
  LogId,
  OrderDetail,
  OrderId,
  OrderSummary,
  ReportId,
  ReportType,
  MyReport,
  ReportSubmitted,
  UserId,
  UserProfile,
  VerificationAppeal,
  VerificationAppealSubmitted,
} from '@/types/models';

import type {
  AdminItemDetailResponse,
  AdminItemSummaryResponse,
  AdminOrderDetailResponse,
  AdminOrderSummaryResponse,
  AdminProfileResponse,
  AdminPunishmentResponse,
  AdminUserDetailResponse,
  AdminUserOrderListItemResponse,
  AdminUserSummaryResponse,
  AppealDetailResponse,
  AppealListItemResponse,
  BuyerItemDetailResponse,
  BuyerItemListItemResponse,
  CategoryStatResponse,
  LoginRole,
  MyItemDetailResponse,
  MyItemListItemResponse,
  MyReportResponse,
  OperationLogResponse,
  OrderApiOrderDetailResponse,
  OrderApiOrderListItemResponse,
  ReportDetailResponse,
  ReportListItemResponse,
  ReportSubmittedResponse,
  TrendPointResponse,
  UserAuthRole,
  UserProfileResponse,
  VerificationAppealResponse,
  VerificationAppealSubmittedResponse,
} from './types';

// ─── Shared utilities ───────────────────────────────────────────────────

export const normalizeRole = (role: LoginRole): UserAuthRole =>
  role === 'verified' ? 'user' : role;

export const getAdminToken = (): string => useAppStore().adminToken;

export const buildQuery = (params: Record<string, string | number | null>): string => {
  const entries = Object.entries(params).filter(([, value]) => value !== null && value !== '');
  if (entries.length === 0) {
    return '';
  }
  const search = entries
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
  return `?${search}`;
};

// ─── Auth converters ────────────────────────────────────────────────────

export const toUserProfile = (profile: UserProfileResponse, role: UserAuthRole): UserProfile => ({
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

// ─── Appeal converters ──────────────────────────────────────────────────

export const toAppeal = (appeal: VerificationAppealResponse): VerificationAppeal => ({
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

export const toSubmittedAppeal = (
  appeal: VerificationAppealSubmittedResponse,
): VerificationAppealSubmitted => ({
  appeal_id: String(appeal.appeal_id) as AppealId,
  status: appeal.status,
  created_at: appeal.created_at,
});

// ─── Order converters ───────────────────────────────────────────────────

/**
 * 后端返回 counterparty (对方)，前端类型使用 buyer_id/seller_id 扁平字段。
 * 映射规则：role=buyer 时 counterparty 是卖家；role=seller 时 counterparty 是买家。
 */
export function toOrderSummary(item: OrderApiOrderListItemResponse): OrderSummary {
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

export function toOrderDetail(item: OrderApiOrderDetailResponse): OrderDetail {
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

// ─── Item converters ────────────────────────────────────────────────────

export const toItemSummaryFromBuyer = (item: BuyerItemListItemResponse): ItemSummary => ({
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

export const toItemDetailFromBuyer = (item: BuyerItemDetailResponse): ItemDetail => ({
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

export const toItemSummaryFromSeller = (item: MyItemListItemResponse): ItemSummary => ({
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

export const toItemDetailFromSeller = (item: MyItemDetailResponse): ItemDetail => ({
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

// ─── Admin converters ───────────────────────────────────────────────────

export const toAdminProfile = (profile: AdminProfileResponse): AdminProfile => ({
  admin_id: String(profile.admin_id) as AdminId,
  username: profile.username,
  created_at: profile.created_at,
  last_login_at: profile.last_login_at ?? 0,
});

export const toAdminUserSummary = (user: AdminUserSummaryResponse): AdminUserSummary => ({
  user_id: String(user.user_id) as UserId,
  username: user.username ?? user.nickname ?? '',
  status: user.status,
  created_at: user.created_at,
});

export const toAdminUserDetail = (user: AdminUserDetailResponse): AdminUserDetail => ({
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

export const toAdminItemSummary = (item: AdminItemSummaryResponse): AdminItemSummary => ({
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

export const toAdminOrderSummary = (order: AdminOrderSummaryResponse): AdminOrderSummary => ({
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

export const toAdminPunishment = (record: AdminPunishmentResponse): AdminPunishment => ({
  punishment_id: String(record.punishment_id),
  reason: record.reason,
  duration: record.duration,
  created_at: record.created_at,
});

export const toAdminItemDetail = (item: AdminItemDetailResponse): AdminItemDetail => ({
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

export const toAdminOrderDetail = (order: AdminOrderDetailResponse): AdminOrderDetail => ({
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

export const toAdminUserOrderSummary = (
  order: AdminUserOrderListItemResponse,
): AdminUserOrderSummary => ({
  order_id: String(order.order_id) as OrderId,
  item_id: String(order.item_id) as ItemId,
  item_name: order.item_name,
  role: order.role,
  status: order.status,
  price: order.price,
  created_at: order.created_at,
});

export const toAdminReportSummary = (report: ReportListItemResponse): AdminReportSummary => ({
  report_id: String(report.report_id) as ReportId,
  item_id: String(report.item_id) as ItemId,
  item_name: report.item_name,
  reporter_id: String(report.reporter_id) as UserId,
  reporter_nickname: report.reporter_nickname,
  reason: report.reason,
  status: report.status,
  created_at: report.created_at,
});

export const toAdminReportDetail = (report: ReportDetailResponse): AdminReportDetail => ({
  ...toAdminReportSummary(report),
  handled_by_admin_id:
    report.handled_by_admin_id === null ? null : (String(report.handled_by_admin_id) as AdminId),
  handled_at: report.handled_at,
  admin_note: report.admin_note,
  updated_at: report.updated_at,
});

export const toAdminAppealSummary = (appeal: AppealListItemResponse): AdminAppealSummary => ({
  appeal_id: String(appeal.appeal_id) as AppealId,
  user_id: String(appeal.user_id) as UserId,
  user_nickname: appeal.user_nickname,
  email: appeal.email,
  status: appeal.status,
  created_at: appeal.created_at,
});

export const toAdminAppealDetail = (appeal: AppealDetailResponse): AdminAppealDetail => ({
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

export const toAdminOperationLog = (log: OperationLogResponse): AdminOperationLog => ({
  log_id: String(log.log_id) as LogId,
  admin_id: String(log.admin_id) as AdminId,
  operation: log.operation,
  target_type: log.target_type,
  target_id: log.target_id,
  meta: log.meta,
  created_at: log.created_at,
});

export const toAdminTrendPoint = (point: TrendPointResponse): AdminTrendPoint => ({
  ts: point.ts,
  value: point.value,
});

export const toAdminCategoryStat = (stat: CategoryStatResponse): AdminCategoryStat => ({
  category: stat.category,
  item_count: stat.item_count,
  gmv: stat.gmv,
});

// ─── Report converters ──────────────────────────────────────────────────

export const toMyReport = (r: MyReportResponse): MyReport => ({
  report_id: String(r.report_id) as ReportId,
  item_id: String(r.item_id) as ItemId,
  item_name: r.item_name,
  reason: r.reason,
  report_type: r.report_type as ReportType | null,
  status: r.status,
  created_at: r.created_at,
});

export const toReportSubmitted = (r: ReportSubmittedResponse): ReportSubmitted => ({
  report_id: String(r.report_id) as ReportId,
  status: r.status,
  created_at: r.created_at,
});
