import { request } from '@/services/request';
import type { ApiResponse, PagedList } from '@/types/api';
import type { ItemId, MyReport, ReportSubmitted } from '@/types/models';

import type { MyReportResponse, ReportSubmittedResponse } from './types';
import { toMyReport, toReportSubmitted } from './converters';

export const reportApi = {
  async submitReport(
    itemId: ItemId,
    data: { reason: string; report_type?: string; evidence_image_ids?: number[] },
  ): Promise<ApiResponse<ReportSubmitted>> {
    const response = await request<ReportSubmittedResponse>({
      url: `/user/items/${String(itemId)}/report`,
      method: 'POST',
      data,
    });
    return { ...response, data: toReportSubmitted(response.data) };
  },
  async getMyReports(params?: {
    page?: number;
    page_size?: number;
  }): Promise<ApiResponse<PagedList<MyReport>>> {
    const response = await request<PagedList<MyReportResponse>>({
      url: '/user/my/reports',
      method: 'GET',
      data: params as Record<string, unknown>,
    });
    return {
      ...response,
      data: { ...response.data, list: response.data.list.map(toMyReport) },
    };
  },
};
