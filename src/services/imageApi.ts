import { http } from './http';
import type { ImageUploadResponse } from '@/types/models';

export const imageApi = {
  upload: (filePath: string): Promise<ImageUploadResponse> =>
    http.upload(filePath, { auth: 'user' }),
};
