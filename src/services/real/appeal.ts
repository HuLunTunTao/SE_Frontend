import { request } from '@/services/request';
import { buildRequestId } from '@/utils/format';
import type { ApiResponse } from '@/types/api';
import type {
  AppealId,
  ImageId,
  VerificationAppeal,
  VerificationAppealSubmitted,
} from '@/types/models';

import type {
  EmailVerifyResponse,
  VerificationAppealResponse,
  VerificationAppealSubmittedResponse,
} from './types';
import { toAppeal, toSubmittedAppeal } from './converters';

export const appealApi = {
  async submitAppeal(payload: {
    email: string;
    description: string;
    evidence_image_ids: ImageId[];
  }): Promise<ApiResponse<VerificationAppealSubmitted>> {
    const response = await request<VerificationAppealSubmittedResponse>({
      url: '/user/appeals',
      method: 'POST',
      data: payload,
    });
    return { ...response, data: toSubmittedAppeal(response.data) };
  },
  async getAppealDetail(appealId: AppealId): Promise<ApiResponse<VerificationAppeal>> {
    const response = await request<VerificationAppealResponse>({
      url: `/user/appeals/${String(appealId)}`,
      method: 'GET',
    });
    return { ...response, data: toAppeal(response.data) };
  },
  async getLatestAppeal(): Promise<ApiResponse<VerificationAppeal | null>> {
    try {
      const response = await request<VerificationAppealResponse>({
        url: '/user/appeals/latest',
        method: 'GET',
      });
      return { ...response, data: toAppeal(response.data) };
    } catch (error) {
      if (error instanceof Error && error.message === 'not_found') {
        return {
          code: 200,
          message: 'ok',
          request_id: buildRequestId(),
          data: null,
        };
      }
      throw error;
    }
  },
  async claimAppeal(appealId: AppealId): Promise<ApiResponse<EmailVerifyResponse>> {
    return await request<EmailVerifyResponse>({
      url: `/user/appeals/${String(appealId)}/claim`,
      method: 'POST',
    });
  },
};
