import { http } from './http';
import type {
  EmailSendCodeResponse,
  EmailVerifyResponse,
  SellerStatistics,
  UserLoginResponse,
  UserProfile,
} from '@/types/models';

export const userApi = {
  login: (code: string): Promise<UserLoginResponse> =>
    http.post<UserLoginResponse>('/user/login', { code }),

  logout: (): Promise<void> => http.post<void>('/user/logout', {}, { auth: 'user' }),

  getProfile: (): Promise<UserProfile> =>
    http.get<UserProfile>('/user/profile', { auth: 'user' }),

  updateProfile: (payload: { nickname: string; avatar?: string; contact?: string }): Promise<UserProfile> =>
    http.post<UserProfile>('/user/profile/update', payload, { auth: 'user' }),

  sendEmailCode: (email: string): Promise<EmailSendCodeResponse> =>
    http.post<EmailSendCodeResponse>('/user/email/send-code', { email }, { auth: 'user' }),

  verifyEmail: (email: string, code: string): Promise<EmailVerifyResponse> =>
    http.post<EmailVerifyResponse>('/user/email/verify', { email, code }, { auth: 'user' }),

  getMyStatistics: (): Promise<SellerStatistics> =>
    http.get<SellerStatistics>('/user/my/statistics', { auth: 'user' }),
};
