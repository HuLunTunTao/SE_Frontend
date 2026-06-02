export type UserRole = 'buyer' | 'seller' | 'admin';
export type UserStatus = 'active' | 'banned';
export type ItemStatus = 'on_sale' | 'trading' | 'sold' | 'off_shelf';
export type OrderStatus = 'pending' | 'trading' | 'completed' | 'closed';
export type ReviewStatus = 'pending_review' | 'approved' | 'rejected';
export type DeliveryMethod = 'mail' | 'self_pickup';
export type ShippingFeeType = 'free_shipping' | 'paid_shipping' | 'no_shipping';
export type NotificationType = 'order' | 'system';
export type NotificationStatus = 'unread' | 'read';

export type UserId = string & { readonly __brand: 'UserId' };
export type ItemId = string & { readonly __brand: 'ItemId' };
export type OrderId = string & { readonly __brand: 'OrderId' };
export type AdminId = string & { readonly __brand: 'AdminId' };

export type AuthRole = 'guest' | 'user';

export type UserProfile = {
  user_id: UserId;
  open_id: string;
  nickname: string;
  avatar: string;
  contact: string;
  roles: UserRole[];
  status: UserStatus;
  role?: AuthRole;
  email?: string;
  banned_reason?: string | null;
  banned_until?: number | null;
  last_login_at?: number;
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
  cover: string;
  status: ItemStatus;
  review_status: ReviewStatus;
  created_at: number;
};

export type ItemDetail = ItemSummary & {
  description: string;
  images: string[];
  contact: string;
  delivery_method: DeliveryMethod;
  shipping_fee_type: ShippingFeeType;
  location: string;
  latitude: number | null;
  longitude: number | null;
  address_detail: string;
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
  paid_at?: number | null;
  refunded_at?: number | null;
};

export type NotificationItem = {
  id: string;
  type: NotificationType;
  title: string;
  content: string;
  related_order_id: OrderId | null;
  related_item_id: ItemId | null;
  created_at: number;
  status: NotificationStatus;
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
  banned_reason: string | null;
  banned_until: number | null;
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
};

export type UserLoginResponse = {
  jwt: string;
  expires_in: number;
  user_id: number;
  is_new_user: boolean;
  role: AuthRole;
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
};

export type ItemForm = {
  item_id?: ItemId;
  name: string;
  category: string;
  condition: string;
  price: number;
  description: string;
  images: string[];
  delivery_method: DeliveryMethod;
  shipping_fee_type: ShippingFeeType;
  location: string;
  latitude: number | null;
  longitude: number | null;
  address_detail: string;
};

export type LocationCandidate = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

export type BuyerOrderAction = 'complete' | 'pay';
export type SellerOrderAction = 'confirm' | 'cancel';

export type EmailSendCodeResponse = {
  email: string;
  cooldown_seconds: number;
  expires_in: number;
};

export type EmailVerifyResponse = {
  jwt: string;
  expires_in: number;
  user_id: number;
  role: AuthRole;
  email: string;
  email_verified_at: number;
};

export type ImageUploadResponse = {
  image_id: number;
  url: string;
  mime: string;
  size: number;
};

export type SellerStatistics = {
  on_sale_count: number;
  off_shelf_count: number;
  completed_order_count: number;
  total_gmv: number;
  in_progress_order_count: number;
};

export type ReportStatus = 'pending' | 'accepted' | 'rejected';

export type ReportItem = {
  report_id: number;
  item_id: number;
  item_name: string;
  reporter_id: number;
  reporter_nickname: string;
  reason: string;
  status: ReportStatus;
  created_at: number;
};

export type ReportDetail = ReportItem & {
  handler_id?: number;
  handler_note?: string;
  handled_at?: number;
};

export type ReportHandleAction = 'accept' | 'reject';

export type ReportFilter = {
  status?: ReportStatus;
  page?: number;
  page_size?: number;
};

export type OperationLog = {
  log_id: number;
  admin_id: number;
  admin_username: string;
  action: string;
  target_type: string;
  target_id: number;
  meta?: Record<string, unknown>;
  created_at: number;
};

export type OperationLogFilter = {
  action?: string;
  target_type?: string;
  page?: number;
  page_size?: number;
};

export type TrendMetric = 'new_users' | 'new_items' | 'completed_orders' | 'gmv';
export type TrendGranularity = 'day' | 'week' | 'month';

export type TrendPoint = {
  ts: number;
  value: number;
};

export type CategoryStat = {
  category: string;
  item_count: number;
  gmv: number;
};
