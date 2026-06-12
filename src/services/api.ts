import { APP_CONFIG } from '@/config/app';
import * as mock from '@/services/mockApi';
import * as real from '@/services/realApi';
import { uploadImage } from '@/services/imageApi';
export { favoriteApi } from '@/services/favoriteApi';

export const authApi = {
  loginWithWechat: APP_CONFIG.useMockApi
    ? mock.authApi.loginWithWechat
    : real.authApi.loginWithWechat,
  loginWithDevIdentity: APP_CONFIG.useMockApi
    ? mock.authApi.loginWithDevIdentity
    : real.authApi.loginWithDevIdentity,
  loginWithPassword: APP_CONFIG.useMockApi
    ? mock.authApi.loginWithPassword
    : real.authApi.loginWithPassword,
  sendSmsCode: APP_CONFIG.useMockApi ? mock.authApi.sendSmsCode : real.authApi.sendSmsCode,
  loginWithSms: APP_CONFIG.useMockApi ? mock.authApi.loginWithSms : real.authApi.loginWithSms,
  sendEmailCode: APP_CONFIG.useMockApi ? mock.authApi.sendEmailCode : real.authApi.sendEmailCode,
  verifyEmailCode: APP_CONFIG.useMockApi
    ? mock.authApi.verifyEmailCode
    : real.authApi.verifyEmailCode,
  updateProfile: APP_CONFIG.useMockApi ? mock.authApi.updateProfile : real.authApi.updateProfile,
  logout: APP_CONFIG.useMockApi ? mock.authApi.logout : real.authApi.logout,
};
export const itemApi = APP_CONFIG.useMockApi ? mock.itemApi : real.itemApi;
export const appealApi = APP_CONFIG.useMockApi ? mock.appealApi : real.appealApi;
export const imageApi = {
  uploadImage,
};
export const orderApi = APP_CONFIG.useMockApi ? mock.orderApi : real.orderApi;
export const adminApi = APP_CONFIG.useMockApi ? mock.adminApi : real.adminApi;
export const conversationApi = APP_CONFIG.useMockApi ? mock.conversationApi : real.conversationApi;
export const reportApi = APP_CONFIG.useMockApi ? mock.reportApi : real.reportApi;
