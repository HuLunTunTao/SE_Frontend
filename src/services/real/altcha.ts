import { request } from '@/services/request';
import type { ApiResponse } from '@/types/api';

export type AltchaSessionResponse = {
  session_id: string;
  webview_url: string;
  expires_in: number;
};

export type AltchaVerifyResponse = {
  verified: true;
  purpose: 'interactive_test';
  proof_token: string;
  proof_expires_in: number;
  client_solve_time_ms: number | null;
  server_verify_time_ms: number;
};

export const altchaApi = {
  async createInteractiveTestSession(): Promise<ApiResponse<AltchaSessionResponse>> {
    return await request<AltchaSessionResponse>({
      url: '/user/altcha/sessions',
      method: 'POST',
      data: { purpose: 'interactive_test' },
    });
  },

  async verifyInteractiveTest(
    sessionId: string,
    payload: string,
  ): Promise<ApiResponse<AltchaVerifyResponse>> {
    return await request<AltchaVerifyResponse>({
      url: '/user/altcha/verify',
      method: 'POST',
      data: { session_id: sessionId, payload },
    });
  },
};
