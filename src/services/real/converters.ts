import { useAppStore } from '@/store/app';
import type {
  AppealId,
  ImageId,
  ItemCondition,
  ItemDetail,
  ItemId,
  ItemSummary,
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
  SellerPublicProfile,
} from '@/types/models';

import type {
  BuyerItemDetailResponse,
  BuyerItemListItemResponse,
  LoginRole,
  MyItemDetailResponse,
  MyItemListItemResponse,
  MyReportResponse,
  OrderApiOrderDetailResponse,
  OrderApiOrderListItemResponse,
  ReportSubmittedResponse,
  UserAuthRole,
  UserProfileResponse,
  VerificationAppealResponse,
  VerificationAppealSubmittedResponse,
  SellerPublicProfileResponse,
} from './types';

// ─── Shared utilities ───────────────────────────────────────────────────

export const normalizeRole = (role: LoginRole): UserAuthRole =>
  role === 'verified' ? 'user' : role;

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
  handled_by_admin_id: appeal.handled_by_admin_id,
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
  const store = useAppStore();
  const myId = String(store.user?.user_id ?? '') as UserId;
  const myName = store.user?.nickname ?? '';

  return {
    order_id: String(item.order_id) as OrderId,
    item_id: String(item.item_id) as ItemId,
    item_name: item.item_name,
    buyer_id: (item.role === 'buyer' ? myId : String(item.counterparty.user_id)) as UserId,
    buyer_name: item.role === 'buyer' ? myName : item.counterparty.nickname,
    seller_id: (item.role === 'seller' ? myId : String(item.counterparty.user_id)) as UserId,
    seller_name: item.role === 'seller' ? myName : item.counterparty.nickname,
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
    review: item.review ?? null,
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
  seller_avatar: item.seller.avatar ?? null,
  seller_avg_rating: item.seller_avg_rating ?? null,
  seller_completed_order_count: item.seller_completed_order_count ?? 0,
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
  seller_avatar: null,
  seller_avg_rating: null,
  seller_completed_order_count: 0,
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

// ─── Seller public converter ──────────────────────────────────────────

export const toSellerPublicProfile = (resp: SellerPublicProfileResponse): SellerPublicProfile => ({
  user_id: resp.user_id,
  nickname: resp.nickname,
  avatar: resp.avatar,
  joined_at: resp.joined_at,
  stats: resp.stats,
});
