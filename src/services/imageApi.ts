import { APP_CONFIG } from '@/config/app';
import { request } from '@/services/request';
import type { ApiResponse } from '@/types/api';
import type { ImageId } from '@/types/models';

const IMAGE_UPLOAD_CONFIG = APP_CONFIG.imageUpload;

export type UploadedImage = {
  image_id: ImageId;
  url: string;
  mime: string;
  size: number;
};

export type ImageUploadDiagnostics = {
  originalPath: string;
  preparedPath: string;
  mime: string;
  originalSize: number;
  preparedSize: number;
  wasCompressed: boolean;
};

export type ImageUploadWithDiagnostics = {
  response: ApiResponse<UploadedImage>;
  diagnostics: ImageUploadDiagnostics;
};

export type ImageUploadPurpose = 'default' | 'profile_avatar' | 'appeal_evidence';

export type ImageUploadOptions = {
  purpose?: ImageUploadPurpose;
};

type UploadPolicy = {
  upload_url: string;
  method: 'POST';
  storage_key: string;
  form_fields: Record<string, string>;
  expires_at: string;
};

export const uploadImage = async (
  localPath: string,
  options: ImageUploadOptions = {},
): Promise<ApiResponse<UploadedImage>> => {
  return (await uploadImageWithDiagnostics(localPath, options)).response;
};

export const uploadImageWithDiagnostics = async (
  localPath: string,
  options: ImageUploadOptions = {},
): Promise<ImageUploadWithDiagnostics> => {
  const purpose = options.purpose ?? 'default';
  const prepared = await prepareImageForUpload(localPath);

  if (APP_CONFIG.useMockApi) {
    return {
      diagnostics: prepared,
      response: {
        code: 200,
        message: '上传成功',
        request_id: `mock_upload_${Date.now().toString()}`,
        data: {
          image_id: Date.now() as ImageId,
          url: prepared.preparedPath,
          mime: prepared.mime,
          size: prepared.preparedSize,
        },
      },
    };
  }

  const policy = await createUploadPolicy(prepared.mime, prepared.preparedSize, purpose);
  const etag = await uploadPreparedImageToCos(policy, prepared.preparedPath);
  const response = await confirmUploadedImage(policy.storage_key, etag, purpose);
  return { response, diagnostics: prepared };
};

export const getImageUploadStrategy = (): typeof IMAGE_UPLOAD_CONFIG => IMAGE_UPLOAD_CONFIG;

async function createUploadPolicy(
  mime: string,
  size: number,
  purpose: ImageUploadPurpose,
): Promise<UploadPolicy> {
  try {
    const response = await request<UploadPolicy>({
      url: '/image/upload-policy',
      method: 'POST',
      data: { mime, size, purpose },
    });
    return response.data;
  } catch (err) {
    showImageFailureModal('上传授权失败', resolveUploadErrorMessage((err as Error).message));
    throw err;
  }
}

async function uploadPreparedImageToCos(
  policy: UploadPolicy,
  filePath: string,
): Promise<string | null> {
  return await new Promise<string | null>((resolve, reject) => {
    uni.uploadFile({
      url: policy.upload_url,
      filePath,
      name: 'file',
      formData: policy.form_fields,
      success: (response) => {
        if (response.statusCode < 200 || response.statusCode >= 300) {
          showImageFailureModal('COS 上传失败', resolveCosUploadErrorMessage(response.statusCode));
          reject(new Error('cos_upload_failed'));
          return;
        }
        resolve(readResponseHeader(response.header, 'etag'));
      },
      fail: () => {
        showImageFailureModal('COS 上传失败', '网络异常或对象存储跨域配置不正确，请检查后重试。');
        reject(new Error('cos_upload_failed'));
      },
    });
  });
}

async function confirmUploadedImage(
  storageKey: string,
  etag: string | null,
  purpose: ImageUploadPurpose,
): Promise<ApiResponse<UploadedImage>> {
  try {
    return await request<UploadedImage>({
      url: '/image/confirm',
      method: 'POST',
      data: {
        storage_key: storageKey,
        ...(etag === null ? {} : { etag }),
        purpose,
      },
    });
  } catch (err) {
    showImageFailureModal('图片确认失败', resolveUploadErrorMessage((err as Error).message));
    throw err;
  }
}

async function prepareImageForUpload(localPath: string): Promise<ImageUploadDiagnostics> {
  const mime = await resolveImageMime(localPath);
  if (mime === null) {
    showImageFailureModal('图片格式不支持', '请上传 JPEG、PNG、WebP 或 GIF 图片。');
    throw new Error('unsupported_media_type');
  }
  const originalSize = await getLocalFileSize(localPath);
  if (originalSize <= IMAGE_UPLOAD_CONFIG.directUploadMaxBytes) {
    return {
      originalPath: localPath,
      preparedPath: localPath,
      mime,
      originalSize,
      preparedSize: originalSize,
      wasCompressed: false,
    };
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
  return {
    originalPath: localPath,
    preparedPath: compressedPath,
    mime,
    originalSize,
    preparedSize: compressedSize,
    wasCompressed: true,
  };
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

function resolveCosUploadErrorMessage(statusCode: number): string {
  if (statusCode === 403) {
    return '对象存储拒绝上传，可能是图片超过后端策略限制或签名已过期。';
  }
  return `对象存储返回 ${String(statusCode)}，请稍后重试。`;
}

function readResponseHeader(header: unknown, name: string): string | null {
  if (typeof header !== 'object' || header === null) {
    return null;
  }
  const headers = header as Record<string, unknown>;
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target && typeof value === 'string') {
      return value;
    }
  }
  return null;
}

function inferImageMime(localPath: string): string | null {
  const pathWithoutQuery = (localPath.split('?')[0] ?? '').split('#')[0] ?? '';
  const fileName = pathWithoutQuery.split('/').pop()?.toLowerCase() ?? '';
  const extension = fileName.includes('.') ? fileName.slice(fileName.lastIndexOf('.') + 1) : '';
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  if (extension === 'gif') return 'image/gif';
  return null;
}

async function resolveImageMime(localPath: string): Promise<string | null> {
  const pathMime = inferImageMime(localPath);
  if (pathMime !== null) return pathMime;

  return await new Promise<string | null>((resolve) => {
    uni.getImageInfo({
      src: localPath,
      success: (result) => {
        const type = result.type?.toLowerCase();
        if (type === 'jpg' || type === 'jpeg') resolve('image/jpeg');
        else if (type === 'png') resolve('image/png');
        else if (type === 'webp') resolve('image/webp');
        else if (type === 'gif') resolve('image/gif');
        else resolve(null);
      },
      fail: () => resolve(null),
    });
  });
}

function formatBytes(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(0)}MB`;
}
