export type UserRole = 'buyer' | 'seller' | 'admin';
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
export type AdminId = string & { readonly __brand: 'AdminId' };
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
  roles: UserRole[];
  auth_role?: UserAuthRole;
  status: UserStatus;
  created_at: number;
};

export type ItemSummary = {
  item_id: ItemId;
  seller_id: UserId;
  seller_name: string;
  name: string;
  category: string;
  condition: string;
  price: number;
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
  price: number;
  created_at: number;
  updated_at: number;
};

export type OrderDetail = OrderSummary & {
  item_cover: string;
  item_category: string;
  contact: string;
  // Spec order fields (optional for backward compatibility)
  quantity?: number;
  proposed_price?: number | null;
  bargain_note?: string | null;
  handover_method?: string | null;
  handover_location?: string | null;
  remark?: string | null;
  seller_note?: string | null;
  shipped_at?: number | null;
  shipping_method?: string | null;
  shipping_location?: string | null;
  shipping_note?: string | null;
  end_reason?: string | null;
  dispute_reason?: string | null;
  dispute_description?: string | null;
  dispute_result?: string | null;
  paid_at?: number | null;
  refunded_at?: number | null;
};

export type AdminProfile = {
  admin_id: AdminId;
  username: string;
  created_at: number;
  last_login_at: number;
};

export type AdminUserSummary = {
  user_id: UserId;
  username: string;
  status: UserStatus;
  created_at: number;
};

export type AdminUserDetail = AdminUserSummary & {
  open_id: string;
  avatar: string | null;
  contact: string | null;
  banned_reason: string | null;
  banned_until: number | null;
  last_login_at: number | null;
  updated_at: number | null;
  on_sale_amount: number;
  sold_amount: number;
  total_sales: number;
};

export type AdminPunishment = {
  punishment_id: string;
  reason: string;
  duration: number;
  created_at: number;
};

export type AdminItemSummary = {
  item_id: ItemId;
  name: string;
  status: ItemStatus;
  review_status: ReviewStatus;
  category: string;
  price: number;
  created_at: number;
};

export type AdminOrderSummary = {
  order_id: OrderId;
  item_id: ItemId;
  item_name: string;
  status: OrderStatus;
  price: number;
  created_at: number;
};

export type VerificationAppeal = {
  appeal_id: AppealId;
  email: string;
  description: string;
  evidence_image_ids: ImageId[];
  evidence_images: string[];
  status: AppealStatus;
  handled_by_admin_id: AdminId | null;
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

export type AdminOverview = {
  new_users: number;
  new_items: number;
  completed_orders: number;
  gmv: number;
};

export type LoginPayload = {
  code: string;
};

export type PasswordLoginPayload = {
  phone: string;
  password: string;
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

export type AdminSession = {
  jwt: string;
  expires_in: number;
  profile: AdminProfile;
};

export type ItemFilter = {
  keyword: string;
  category: string;
  minPrice: number | null;
  maxPrice: number | null;
  sortBy: 'latest' | 'price_asc' | 'price_desc';
  status: ItemStatus | 'all';
  tradeLocations: TradeLocation[];
};

export type ItemForm = {
  item_id?: ItemId;
  name: string;
  category: string;
  condition: string;
  price: number;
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

// ─── Admin extended types ───────────────────────────────────────────────

export type AdminOperationLog = {
  log_id: LogId;
  admin_id: AdminId;
  operation: string;
  target_type: string;
  target_id: number;
  meta: Record<string, unknown> | null;
  created_at: number;
};

export type AdminReportSummary = {
  report_id: ReportId;
  item_id: ItemId;
  item_name: string;
  reporter_id: UserId;
  reporter_nickname: string;
  reason: string;
  status: ReportStatus;
  created_at: number;
};

export type AdminReportDetail = AdminReportSummary & {
  handled_by_admin_id: AdminId | null;
  handled_at: number | null;
  admin_note: string | null;
  updated_at: number;
};

export type AdminAppealSummary = {
  appeal_id: AppealId;
  user_id: UserId;
  user_nickname: string;
  email: string;
  status: AppealStatus;
  created_at: number;
};

export type AdminAppealDetail = AdminAppealSummary & {
  description: string;
  evidence_image_ids: ImageId[];
  evidence_images: string[];
  handled_by_admin_id: AdminId | null;
  handled_at: number | null;
  admin_note: string | null;
  updated_at: number;
};

export type AdminTrendPoint = {
  ts: number;
  value: number;
};

export type AdminCategoryStat = {
  category: string;
  item_count: number;
  gmv: number;
};

export type AdminItemDetail = AdminItemSummary & {
  seller_id: UserId;
  category: string;
  description: string;
  images: string[];
  condition: string;
  reviewed_by_admin_id: AdminId | null;
};

export type AdminOrderDetail = AdminOrderSummary & {
  buyer_id: UserId;
  seller_id: UserId;
  end_reason: string | null;
  closed_by_admin_id: AdminId | null;
};

export type AdminUserOrderSummary = {
  order_id: OrderId;
  item_id: ItemId;
  item_name: string;
  role: 'buyer' | 'seller';
  status: OrderStatus;
  price: number;
  created_at: number;
};
