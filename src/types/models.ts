export type UserRole = 'buyer' | 'seller';
export type UserAuthRole = 'guest' | 'user';
export type UserStatus = 'active' | 'banned';
export type ItemStatus =
  | 'pending_review'
  | 'on_sale'
  | 'reserved'
  | 'trading'
  | 'sold'
  | 'off_shelf'
  | 'rejected';
export type OrderStatus =
  | 'pending_payment'
  | 'escrowed'
  | 'shipped'
  | 'disputed'
  | 'completed'
  | 'cancelled'
  | 'refunded'
  | 'closed';
export type ReviewStatus = 'pending_review' | 'approved' | 'rejected';
export type ItemCondition =
  | 'brand_new'
  | 'like_new'
  | 'lightly_used'
  | 'visibly_used'
  | 'defective';
export type TradeLocation =
  | 'east_campus'
  | 'west_campus'
  | 'online'
  | 'peili'
  | 'yantai'
  | 'sanya'
  | 'other';

export type UserId = string & { readonly __brand: 'UserId' };
export type ItemId = string & { readonly __brand: 'ItemId' };
export type OrderId = string & { readonly __brand: 'OrderId' };
export type ImageId = number & { readonly __brand: 'ImageId' };
export type AppealId = string & { readonly __brand: 'AppealId' };
export type ReportId = string & { readonly __brand: 'ReportId' };
export type LogId = string & { readonly __brand: 'LogId' };
export type AppealStatus = 'pending' | 'approved' | 'rejected';
export type ReportStatus = 'pending' | 'accepted' | 'rejected';

export type UserProfile = {
  user_id: UserId;
  open_id: string;
  nickname: string;
  avatar: string;
  contact: string;
  email: string | null;
  email_verified: boolean;
  roles: UserRole[];
  auth_role?: UserAuthRole;
  status: UserStatus;
  banned_reason: string | null;
  banned_until: number | null;
  created_at: number;
  last_login_at: number | null;
};

export type ItemSummary = {
  item_id: ItemId;
  seller_id: UserId;
  seller_name: string;
  name: string;
  category: string;
  condition: ItemCondition;
  price: string; // "18.50"
  trade_locations: TradeLocation[];
  cover: string;
  status: ItemStatus;
  review_status: ReviewStatus;
  created_at: number;
};

export type ItemDetail = ItemSummary & {
  description: string;
  images: string[];
  image_ids?: ImageId[];
  contact: string;
  template_fields?: Record<string, unknown> | null;
  custom_fields?: Record<string, unknown> | null;
  off_shelf_reason?: string | null;
  off_shelf_previous_status?: ItemStatus | null;
  // 卖家统计
  seller_avatar: string | null;
  seller_avg_rating: number | null;
  seller_completed_order_count: number;
};

export type FavoriteStatusFilter = 'all' | 'on_sale' | 'trading' | 'sold' | 'off_shelf';

export type FavoriteItem = {
  item_id: ItemId;
  name: string;
  price: string;
  cover_image: string | null;
  status: ItemStatus;
  seller_id: UserId;
  seller_nickname: string;
  favorited_at: number;
};

export type OrderSummary = {
  order_id: OrderId;
  item_id: ItemId;
  item_name: string;
  buyer_id: UserId;
  buyer_name: string;
  seller_id: UserId;
  seller_name: string;
  role: 'buyer' | 'seller';
  status: OrderStatus;
  price: string; // "18.50"
  created_at: number;
  updated_at: number;
};

export type OrderDetail = OrderSummary & {
  item_cover: string;
  item_category: string;
  contact: string | null;
  // Spec order fields
  quantity?: number;
  proposed_price?: string | null;
  bargain_note?: string | null;
  handover_method?: string | null;
  handover_location?: string | null;
  remark?: string | null;
  seller_note?: string | null;
  shipped_at?: number | null;
  shipping_method?: string | null;
  shipping_location?: string | null;
  shipping_note?: string | null;
  shipping_evidence_image_ids?: number[];
  end_reason?: string | null;
  dispute_reason?: string | null;
  dispute_description?: string | null;
  dispute_evidence_image_ids?: number[];
  dispute_result?: string | null;
  escrow_amount?: string | null;
  escrow_status?: string | null;
  paid_at?: number | null;
  payment_txn_id?: string | null;
  refunded_at?: number | null;
  // 评价
  review: OrderReview | null;
};

export type OrderReview = {
  review_id: number;
  description_score: number;
  communication_score: number;
  fulfillment_score: number;
  content: string;
  created_at: number;
};

export type WalletBalance = {
  available_balance: string;
  frozen_balance: string;
  status: string;
};

export type WalletTransactionType = 'payment_hold' | 'settlement' | 'refund';

export type WalletTransaction = {
  id: number;
  wallet_user_id: number;
  order_id: number | null;
  type: WalletTransactionType;
  amount: string; // "18.50" 格式
  balance_after: string; // "18.50" 格式
  reason: string | null;
  created_at: number; // Unix 秒
};

export type VerificationAppeal = {
  appeal_id: AppealId;
  email: string;
  description: string;
  evidence_image_ids: ImageId[];
  evidence_images: string[];
  status: AppealStatus;
  handled_by_admin_id: number | null;
  handled_at: number | null;
  admin_note: string | null;
  created_at: number;
  updated_at: number;
};

export type VerificationAppealSubmitted = {
  appeal_id: AppealId;
  status: Extract<AppealStatus, 'pending'>;
  created_at: number;
};

export type LoginPayload = {
  code: string;
};

export type SmsLoginPayload = {
  phone: string;
  code: string;
};

export type AuthSession = {
  jwt: string;
  expires_in: number;
  user: UserProfile;
  is_new_user?: boolean;
  role?: UserAuthRole;
};

export type UserProfileUpdatePayload = {
  nickname: string;
  avatar_image_id?: ImageId | null;
  contact: string;
};

export type ItemFilter = {
  keyword: string;
  category: string;
  condition: string;
  minPrice: number | null;
  maxPrice: number | null;
  sortBy: 'latest' | 'price_asc' | 'price_desc';
  status: ItemStatus | 'all';
  tradeLocations: TradeLocation[];
  page?: number;
};

export type ItemForm = {
  item_id?: ItemId;
  name: string;
  category: string;
  condition: ItemCondition;
  price: string; // "18.50"
  description: string;
  trade_locations: TradeLocation[];
  images: ItemFormImage[];
};

export type ItemFormImage = {
  image_id: ImageId;
  url: string;
  local_path?: string;
};

export type LocationCandidate = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

// ─── User-facing Report types ─────────────────────────────────────────

export type ReportType = 'fraud' | 'prohibited' | 'counterfeit' | 'inappropriate' | 'other';

export type MyReport = {
  report_id: ReportId;
  item_id: ItemId;
  item_name: string;
  reason: string;
  report_type: ReportType | null;
  status: ReportStatus;
  created_at: number;
};

export type ReportSubmitted = {
  report_id: ReportId;
  status: Extract<ReportStatus, 'pending'>;
  created_at: number;
};

export type SellerStats = {
  on_sale_count: number;
  off_shelf_count: number;
  completed_order_count: number;
  total_gmv: string;
  in_progress_order_count: number;
};

// ─── 卖家主页 ────────────────────────────────────────────────────────

export type SellerPublicProfile = {
  user_id: number;
  nickname: string;
  avatar: string | null;
  joined_at: number;
  stats: SellerAggregatedStats;
};

export type SellerAggregatedStats = {
  on_sale_count: number;
  completed_order_count: number;
  avg_rating: number;
  avg_description_score: number;
  avg_communication_score: number;
  avg_fulfillment_score: number;
  total_review_count: number;
};

export type SellerPublicReview = {
  review_id: number;
  buyer: {
    user_id: number;
    nickname: string;
    avatar: string | null;
  };
  description_score: number;
  communication_score: number;
  fulfillment_score: number;
  content: string;
  created_at: number;
};

export type SellerOnSaleItem = {
  item_id: number;
  name: string;
  price: string;
  cover_image: string | null;
  created_at: number;
};

// ─── 消息与会话 ────────────────────────────────────────────────────────

export type MessageKind = 'text' | 'image' | 'system';

export interface ConversationSummary {
  conversation_id: number;
  peer: {
    user_id: number;
    nickname: string;
    avatar: string | null;
  };
  item: {
    item_id: number;
    name: string;
    price: string;
    cover_image: string | null;
  } | null;
  last_message: {
    message_id: number;
    kind: MessageKind;
    content: string | null;
    image_url: string | null;
    sender_id: number;
    system_event: string | null;
    order_id: number | null;
    created_at: number;
  } | null;
  unread_count: number;
  last_message_at: number;
}

export interface MessageItem {
  message_id: number;
  conversation_id: number;
  sender_id: number;
  kind: MessageKind;
  content: string | null;
  image_url: string | null;
  system_event: string | null;
  order_id: number | null;
  created_at: number;
}

// ─── 系统通知（平台 → 用户单向通知）────────────────────────────────────

export interface NotificationItem {
  notification_id: number;
  event: string; // item_approved | item_rejected | item_off_shelf
  content: string;
  item_id: number | null;
  is_read: boolean;
  created_at: number;
}

// ─── AI 会话 ─────────────────────────────────────────────────────────

export type AiMessageStatus = 'pending' | 'completed' | 'failed';

export interface AiConversationSummary {
  id: number;
  title: string;
  status: string;
  last_message_at: number;
  created_at: number;
  updated_at: number;
}

export interface AiMessageItem {
  id: number;
  role: 'user' | 'assistant';
  content_markdown: string;
  status: AiMessageStatus;
  item_cards?: AiItemCard[];
  created_at: number;
}

export interface AiItemCard {
  item_id: number;
  name: string;
  price: string;
  cover_image: string | null;
}

export interface AiSendResult {
  run_id: number;
  user_message_id: number;
  assistant_message: {
    message_id: number;
    content_markdown: string;
    item_cards: AiItemCard[];
    status: string;
  };
}
