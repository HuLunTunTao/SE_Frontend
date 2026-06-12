import { request } from '@/services/request';
import type { ConversationSummary, MessageItem } from '@/types/models';

import { buildQuery } from './converters';

export const conversationApi = {
  async listConversations(page?: number, pageSize?: number) {
    return request<{
      list: ConversationSummary[];
      pagination: import('@/types/api').Pagination;
    }>({
      url: `/user/conversations${buildQuery({ page: page ?? 1, page_size: pageSize ?? 20 })}`,
      method: 'GET',
    });
  },
  async getMessages(conversationId: number, page?: number, pageSize?: number) {
    return request<{ list: MessageItem[]; pagination: import('@/types/api').Pagination }>({
      url: `/user/conversations/${conversationId}/messages${buildQuery({ page: page ?? 1, page_size: pageSize ?? 50 })}`,
      method: 'GET',
    });
  },
  async sendMessage(
    conversationId: number,
    kind: 'text' | 'image',
    content?: string,
    imageId?: number,
  ) {
    const body: Record<string, unknown> = { kind };
    if (kind === 'text') body.content = content;
    if (kind === 'image') body.image_id = imageId;
    return request<MessageItem>({
      url: `/user/conversations/${conversationId}/messages`,
      method: 'POST',
      data: body,
    });
  },
  async startConversation(peerUserId: number, itemId?: number) {
    const body: Record<string, unknown> = { peer_user_id: peerUserId };
    if (itemId) body.item_id = itemId;
    return request<ConversationSummary>({
      url: '/user/conversations/start',
      method: 'POST',
      data: body,
    });
  },
  async markRead(conversationId: number) {
    return request<null>({
      url: `/user/conversations/${conversationId}/read`,
      method: 'POST',
    });
  },
};
