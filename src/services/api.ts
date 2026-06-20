import { uploadImage } from '@/services/imageApi';

export { authApi } from '@/services/real';
export { itemApi } from '@/services/real';
export { appealApi } from '@/services/real';
export { orderApi } from '@/services/real';
export { conversationApi } from '@/services/real';
export { reportApi } from '@/services/real';
export { sellerApi } from '@/services/real';
export { favoriteApi } from '@/services/favoriteApi';
export { notificationApi } from '@/services/notificationApi';
export { altchaApi } from '@/services/real';

export const imageApi = {
  uploadImage,
};
