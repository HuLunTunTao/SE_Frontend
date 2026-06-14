// AI 问AI 会话 API
import { request } from '@/services/request';
import type { PagedList } from '@/types/api';
import type {
  AiConversationSummary,
  AiMessageItem,
  AiSendResult,
} from '@/types/models';

function buildQuery(params: Record<string, number | undefined>): string {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

export const aiApi = {
  async createConversation() {
    return request<AiConversationSummary>({
      url: '/user/ai/conversations',
      method: 'POST',
      data: {},
    });
  },

  async listConversations(page?: number, pageSize?: number) {
    return request<PagedList<AiConversationSummary>>({
      url: `/user/ai/conversations${buildQuery({ page: page ?? 1, page_size: pageSize ?? 20 })}`,
      method: 'GET',
    });
  },

  async getConversation(id: number) {
    return request<AiConversationSummary>({
      url: `/user/ai/conversations/${id}`,
      method: 'GET',
    });
  },

  async listMessages(conversationId: number, page?: number, pageSize?: number) {
    return request<PagedList<AiMessageItem>>({
      url: `/user/ai/conversations/${conversationId}/messages${buildQuery({ page: page ?? 1, page_size: pageSize ?? 30 })}`,
      method: 'GET',
    });
  },

  async deleteConversation(id: number) {
    return request<null>({
      url: `/user/ai/conversations/${id}/delete`,
      method: 'POST',
    });
  },

  async sendMessage(conversationId: number, content: string, requestKey: string) {
    return request<AiSendResult>({
      url: `/user/ai/conversations/${conversationId}/messages`,
      method: 'POST',
      data: { content, request_key: requestKey },
    });
  },
};
