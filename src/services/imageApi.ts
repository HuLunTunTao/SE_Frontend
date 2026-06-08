import { APP_CONFIG } from '@/config/app';
import { useAppStore } from '@/store/app';
import type { ApiResponse } from '@/types/api';
import type { ImageId } from '@/types/models';

const IMAGE_UPLOAD_CONFIG = APP_CONFIG.imageUpload;

export type UploadedImage = {
  image_id: ImageId;
  url: string;
  mime: string;
  size: number;
};

export const uploadImage = async (localPath: string): Promise<ApiResponse<UploadedImage>> => {
  const preparedPath = await prepareImageForUpload(localPath);

  if (APP_CONFIG.useMockApi) {
    return {
      code: 200,
      message: '上传成功',
      request_id: `mock_upload_${Date.now().toString()}`,
      data: {
        image_id: Date.now() as ImageId,
        url: preparedPath,
        mime: 'image/mock',
        size: 0,
      },
    };
  }

  const token = useAppStore().token;
  return await new Promise<ApiResponse<UploadedImage>>((resolve, reject) => {
    uni.uploadFile({
      url: `${APP_CONFIG.apiBaseUrl}/image/upload`,
      filePath: preparedPath,
      name: 'file',
      header: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      success: (response) => {
        let body: Partial<ApiResponse<UploadedImage>>;
        try {
          body = JSON.parse(response.data) as Partial<ApiResponse<UploadedImage>>;
        } catch {
          showImageFailureModal('图片上传失败', '服务端返回异常，请稍后重试。');
          reject(new Error('network_error'));
          return;
        }
        if (response.statusCode < 200 || response.statusCode >= 300 || body.code !== 200) {
          showImageFailureModal('图片上传失败', resolveUploadErrorMessage(body.message));
          reject(new Error(typeof body.message === 'string' ? body.message : 'network_error'));
          return;
        }
        resolve(body as ApiResponse<UploadedImage>);
      },
      fail: () => {
        showImageFailureModal('图片上传失败', '网络异常，请检查网络后重试。');
        reject(new Error('network_error'));
      },
    });
  });
};

async function prepareImageForUpload(localPath: string): Promise<string> {
  const originalSize = await getLocalFileSize(localPath);
  if (originalSize <= IMAGE_UPLOAD_CONFIG.directUploadMaxBytes) {
    return localPath;
  }

  if (originalSize > IMAGE_UPLOAD_CONFIG.compressInputMaxBytes) {
    showImageFailureModal(
      '图片过大',
      `请选择不超过 ${formatBytes(IMAGE_UPLOAD_CONFIG.compressInputMaxBytes)} 的图片。`,
    );
    throw new Error('image_too_large');
  }

  const compressedPath = await compressToAllowedSize(localPath);
  const compressedSize = await getLocalFileSize(compressedPath);
  if (compressedSize > IMAGE_UPLOAD_CONFIG.backendMaxBytes) {
    showImageFailureModal(
      '图片仍然过大',
      `图片压缩后仍超过 ${formatBytes(IMAGE_UPLOAD_CONFIG.backendMaxBytes)}，请更换图片。`,
    );
    throw new Error('image_compressed_too_large');
  }
  return compressedPath;
}

async function compressToAllowedSize(localPath: string): Promise<string> {
  let lastCompressedPath = localPath;

  for (const quality of IMAGE_UPLOAD_CONFIG.compressQualities) {
    try {
      const compressedPath = await compressImage(localPath, quality);
      lastCompressedPath = compressedPath;
      const compressedSize = await getLocalFileSize(compressedPath);
      if (compressedSize <= IMAGE_UPLOAD_CONFIG.backendMaxBytes) {
        return compressedPath;
      }
    } catch {
      showImageFailureModal('图片压缩失败', '当前平台无法压缩该图片，请更换图片后重试。');
      throw new Error('image_compress_failed');
    }
  }

  return lastCompressedPath;
}

async function getLocalFileSize(filePath: string): Promise<number> {
  return await new Promise<number>((resolve, reject) => {
    uni.getFileInfo({
      filePath,
      success: (result) => {
        resolve(result.size);
      },
      fail: () => {
        showImageFailureModal('读取图片失败', '无法读取图片大小，请重新选择图片。');
        reject(new Error('image_file_info_failed'));
      },
    });
  });
}

async function compressImage(filePath: string, quality: number): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    uni.compressImage({
      src: filePath,
      quality,
      success: (result) => {
        resolve(result.tempFilePath);
      },
      fail: () => {
        reject(new Error('image_compress_failed'));
      },
    });
  });
}

function showImageFailureModal(title: string, content: string): void {
  uni.showModal({
    title,
    content,
    showCancel: false,
    confirmText: '知道了',
  });
}

function resolveUploadErrorMessage(message: unknown): string {
  if (message === 'invalid_params') {
    return `图片格式或大小不符合要求，请上传不超过 ${formatBytes(IMAGE_UPLOAD_CONFIG.backendMaxBytes)} 的 JPEG、PNG、WebP 或 GIF 图片。`;
  }
  if (message === 'unauthorized') {
    return '请先登录后再上传图片。';
  }
  if (message === 'forbidden') {
    return '当前账号暂不能上传图片。';
  }
  return '请稍后重试。';
}

function formatBytes(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(0)}MB`;
}
