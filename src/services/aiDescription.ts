import type { ItemForm } from '@/types/models';

export const generateItemDescription = async (form: ItemForm): Promise<string> => {
  await new Promise((resolve) => {
    setTimeout(resolve, 180);
  });

  const condition = form.condition || '成色良好';
  const locationText = form.trade_locations.length > 0 ? '校内' : '校内可约地点';
  return `${form.name || '这件商品'}${condition}，图片实拍，适合校园内同学自用。${locationText}，欢迎咨询细节。`;
};
