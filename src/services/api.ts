import { uploadImage } from '@/services/imageApi';

export { authApi } from '@/services/real';
export { itemApi } from '@/services/real';
export { appealApi } from '@/services/real';
export { orderApi } from '@/services/real';
export { adminApi } from '@/services/real';
export { conversationApi } from '@/services/real';
export { reportApi } from '@/services/real';
export { favoriteApi } from '@/services/favoriteApi';

export const imageApi = {
  uploadImage,
};
