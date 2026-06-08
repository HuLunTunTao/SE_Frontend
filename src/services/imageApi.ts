import { APP_CONFIG } from '@/config/app';
import { useAppStore } from '@/store/app';
import type { ApiResponse } from '@/types/api';
import type { ImageId } from '@/types/models';

export type UploadedImage = {
  image_id: ImageId;
  url: string;
  mime: string;
  size: number;
};

export const uploadImage = async (localPath: string): Promise<ApiResponse<UploadedImage>> => {
  if (APP_CONFIG.useMockApi) {
    return {
      code: 200,
      message: '上传成功',
      request_id: `mock_upload_${Date.now().toString()}`,
      data: {
        image_id: Date.now() as ImageId,
        url: localPath,
        mime: 'image/mock',
        size: 0,
      },
    };
  }

  const token = useAppStore().token;
  return await new Promise<ApiResponse<UploadedImage>>((resolve, reject) => {
    uni.uploadFile({
      url: `${APP_CONFIG.apiBaseUrl}/image/upload`,
      filePath: localPath,
      name: 'file',
      header: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      success: (response) => {
        const body = JSON.parse(response.data) as Partial<ApiResponse<UploadedImage>>;
        if (response.statusCode < 200 || response.statusCode >= 300 || body.code !== 200) {
          reject(new Error(typeof body.message === 'string' ? body.message : 'network_error'));
          return;
        }
        resolve(body as ApiResponse<UploadedImage>);
      },
      fail: () => {
        reject(new Error('network_error'));
      },
    });
  });
};
