// 运行时配置：启动时从后端 GET /api/v1/runtime-config 拉取并缓存非敏感字段。
// 当前唯一消费者是 AI Markdown 渲染时的 COS 图片白名单。
//
// 设计要点：
// 1. 不阻塞 App 启动 —— 网络异常时返回硬编码后备值，等下次启动再尝试。
// 2. 暴露 Vue ref，配置异步到位后已挂载的 MarkdownMessage 能 watch 后自动 re-render。
// 3. 后端 docs/spec/03-接口文档.md §1.1 是唯一权威来源；这里硬编码的后备值仅用于断网/启动期。

import { ref, type Ref } from 'vue';
import { request } from '@/services/request';

interface RuntimeConfigResponse {
  image_public_base_url: string;
  image_prefix: string;
}

// 后备前缀：与生产环境部署文档保持一致，仅在 App 启动期或运行时配置接口不可达时兜底。
// 长期来说不应依赖该值，配置变化以后端响应为准。
const FALLBACK_ALLOWED_IMAGE_PREFIX =
  'https://my-picgo-1253680680.cos.ap-beijing.myqcloud.com/swe-project/images/';

const allowedImagePrefixRef = ref<string>(FALLBACK_ALLOWED_IMAGE_PREFIX);
const isLoadedRef = ref<boolean>(false);
let inflight: Promise<void> | null = null;

function combineImagePrefix(baseUrl: string, prefix: string): string {
  const trimmedBase = baseUrl.replace(/\/+$/, '');
  const trimmedPrefix = prefix.replace(/^\/+/, '');
  const tail = trimmedPrefix.endsWith('/') ? trimmedPrefix : `${trimmedPrefix}/`;
  return `${trimmedBase}/${tail}`;
}

/**
 * 拉取一次运行时配置，幂等。
 * 失败时静默 swallow 以避免阻塞启动，但下次调用会重试。
 */
export async function loadRuntimeConfig(): Promise<void> {
  if (isLoadedRef.value) return;
  if (inflight !== null) {
    await inflight;
    return;
  }
  inflight = (async (): Promise<void> => {
    try {
      const res = await request<RuntimeConfigResponse>({
        url: '/runtime-config',
        method: 'GET',
        authScope: 'none',
      });
      if (
        res.code === 200 &&
        res.data !== null &&
        typeof res.data.image_public_base_url === 'string' &&
        typeof res.data.image_prefix === 'string'
      ) {
        allowedImagePrefixRef.value = combineImagePrefix(
          res.data.image_public_base_url,
          res.data.image_prefix,
        );
        isLoadedRef.value = true;
      }
    } catch {
      // 静默：保持 isLoadedRef.value=false，后续调用会触发再次请求；
      // 调用方仍可从 useAllowedImagePrefixRef() 拿到 fallback。
    } finally {
      inflight = null;
    }
  })();
  await inflight;
}

/**
 * 暴露 AI Markdown 允许的图片 URL 前缀给响应式消费者。
 * 配置未拉取或拉取失败时为 FALLBACK_ALLOWED_IMAGE_PREFIX，配置就绪后自动更新。
 */
export function useAllowedImagePrefixRef(): Ref<string> {
  return allowedImagePrefixRef;
}

/** 同步快照，仅在不需要响应式追踪的位置使用（如纯函数）。 */
export function getAllowedImagePrefix(): string {
  return allowedImagePrefixRef.value;
}
