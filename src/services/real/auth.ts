import { request } from '@/services/request';
import { useAppStore } from '@/store/app';
import { buildRequestId } from '@/utils/format';
import type { ApiResponse } from '@/types/api';
import type {
  AuthSession,
  SmsLoginPayload,
  UserProfile,
  UserProfileUpdatePayload,
} from '@/types/models';

import type {
  EmailSendCodeResponse,
  EmailVerifyResponse,
  LoginResponse,
  UserProfileResponse,
} from './types';
import { normalizeRole, toUserProfile } from './converters';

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
  async sendSmsCode(_phone: string): Promise<ApiResponse<{ expires_in: number }>> {
    void _phone;
    throw new Error('unsupported_login_method');
  },
  async loginWithSms(_payload: SmsLoginPayload): Promise<ApiResponse<AuthSession>> {
    void _payload;
    throw new Error('unsupported_login_method');
  },
  async sendEmailCode(email: string, proofToken?: string): Promise<ApiResponse<EmailSendCodeResponse>> {
    return await request<EmailSendCodeResponse>({
      url: '/user/email/send-code',
      method: 'POST',
      data: { email, proof_token: proofToken ?? '' },
    });
  },
  async verifyEmailCode(email: string, code: string): Promise<ApiResponse<EmailVerifyResponse>> {
    return await request<EmailVerifyResponse>({
      url: '/user/email/verify',
      method: 'POST',
      data: { email, code },
    });
  },
  async getProfile(): Promise<ApiResponse<UserProfile>> {
    const response = await request<UserProfileResponse>({
      url: '/user/profile',
      method: 'GET',
    });
    const role = useAppStore().user?.auth_role ?? 'guest';
    return {
      ...response,
      data: toUserProfile(response.data, role),
    };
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
