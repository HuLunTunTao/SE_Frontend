import type { Result } from '@/types/api';

export type ImageSource = 'album' | 'camera';

type UniFailure = {
  errMsg?: string;
};

const isCancel = (error: UniFailure): boolean =>
  error.errMsg?.toLowerCase().includes('cancel') ?? false;

export const chooseImages = async (
  source: ImageSource | ImageSource[],
  count: number,
): Promise<Result<string[]>> => {
  const sources = Array.isArray(source) ? source : [source];
  return new Promise<Result<string[]>>((resolve) => {
    uni.chooseImage({
      count,
      sourceType: sources,
      success: (response) => {
        const paths = Array.isArray(response.tempFilePaths)
          ? response.tempFilePaths
          : [response.tempFilePaths];
        resolve([null, paths]);
      },
      fail: (error: UniFailure) => {
        const message = isCancel(error)
          ? '已取消选择图片'
          : !sources.includes('album')
            ? '无法打开相机，请检查相机权限'
            : !sources.includes('camera')
              ? '无法读取相册，请检查相册权限'
              : '无法选择图片，请检查相机或相册权限';
        resolve([new Error(message), null]);
      },
    });
  });
};
