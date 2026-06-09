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
export type DeliveryMethod = 'mail' | 'self_pickup';
export type ShippingFeeType = 'free_shipping' | 'paid_shipping' | 'no_shipping';

export type UserId = string & { readonly __brand: 'UserId' };
export type ItemId = string & { readonly __brand: 'ItemId' };
export type OrderId = string & { readonly __brand: 'OrderId' };
export type AdminId = string & { readonly __brand: 'AdminId' };
export type ImageId = number & { readonly __brand: 'ImageId' };
export type AppealId = string & { readonly __brand: 'AppealId' };
export type AppealStatus = 'pending' | 'approved' | 'rejected';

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
};

export type ItemForm = {
  item_id?: ItemId;
  name: string;
  category: string;
  condition: string;
  price: number;
  description: string;
  images: ItemFormImage[];
  delivery_method: DeliveryMethod;
  shipping_fee_type: ShippingFeeType;
  location: string;
  latitude: number | null;
  longitude: number | null;
  address_detail: string;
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
