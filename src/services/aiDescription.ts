import type { ItemForm } from '@/types/models';
import { request } from './request';

export const generateItemDescription = async (form: ItemForm): Promise<string> => {
  const body: Record<string, unknown> = {
    category: form.category || undefined,
    name: form.name || undefined,
    condition: form.condition || undefined,
    price: form.price != null ? String(form.price) : undefined,
    description: form.description || undefined,
  };
  if (form.images && form.images.length > 0) {
    body.image_ids = form.images.map((img) => img.image_id);
  }
  const res = await request<{ suggestion: string }>({
    url: '/user/items/ai-suggest',
    method: 'POST',
    data: body,
  });
  return res.data.suggestion;
};
