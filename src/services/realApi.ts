import { request } from '@/services/request';
import { useAppStore } from '@/store/app';
import type { ApiResponse } from '@/types/api';
import type {
  AuthSession,
  PasswordLoginPayload,
  SmsLoginPayload,
  UserId,
  UserProfile,
  UserProfileUpdatePayload,
} from '@/types/models';
import { buildRequestId } from '@/utils/format';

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
