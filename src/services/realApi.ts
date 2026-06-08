import { request } from '@/services/request';
import { useAppStore } from '@/store/app';
import type { ApiResponse } from '@/types/api';
import type {
  AuthSession,
  ImageId,
  ItemDetail,
  ItemFilter,
  ItemForm,
  ItemId,
  ItemSummary,
  PasswordLoginPayload,
  SmsLoginPayload,
  UserId,
  UserProfile,
  UserProfileUpdatePayload,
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
